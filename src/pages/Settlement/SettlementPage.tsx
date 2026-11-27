import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Download, Lock, RefreshCw } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import PageTitle from '@/components/PageTitle';
import SectionHead from '@/components/SectionHead';
import StatCard from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import { useData } from '@/context/data-context';
import { CHART_COLORS, MARK_META } from '@/data/constants';
import type { DayMark } from '@/data/types';
import { CURRENT_MONTH, dateLabel, monthLabel, shiftMonth } from '@/lib/date';
import { downloadCsv, percentText } from '@/lib/export';
import { attendanceRate, markComposition, summarize, totalOtText } from '@/lib/report';

export default function SettlementPage() {
  const { state, can, isClosed, closeMonth, resultsFor, anomaliesOf, scopedEmployees, rerunDetection } = useData();
  const [month, setMonth] = useState(CURRENT_MONTH);

  const results = resultsFor(month);
  const anomalies = anomaliesOf(month);
  const summaries = summarize(scopedEmployees, results, anomalies);
  const composition = markComposition(results);
  const scheduledDays = summaries.reduce((sum, row) => sum + row.days, 0);
  const workedDays = summaries.reduce((sum, row) => sum + row.workedDays, 0);
  const leaveDays = summaries.reduce((sum, row) => sum + row.leaveDays, 0);
  const missingRows = summaries.reduce((sum, row) => sum + row.missingCount, 0);
  const closed = isClosed(month);

  const pieData = composition.map((item, index) => ({
    name: MARK_META[item.mark as DayMark].label,
    value: item.count,
    color: CHART_COLORS[index % CHART_COLORS.length],
  }));

  const exportSheet = () => {
    downloadCsv(
      `考勤结算表-${month}.csv`,
      [
        '工号',
        '姓名',
        '部门',
        '应到天数',
        '实到天数',
        '出勤率',
        '迟到',
        '早退',
        '缺卡',
        '旷工',
        '请假',
        '加班小时',
        '异常条数',
      ],
      summaries.map((row) => {
        const employee = state.employees.find((item) => item.id === row.employeeId);
        return [
          employee ? employee.code : '—',
          employee ? employee.name : '—',
          employee ? (state.departments.find((dept) => dept.id === employee.deptId)?.name ?? '—') : '—',
          row.days,
          row.workedDays,
          percentText(row.rate),
          row.lateCount,
          row.earlyCount,
          row.missingCount,
          row.absentCount,
          row.leaveDays,
          row.otHours,
          row.anomalies,
        ];
      }),
    );
  };

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title="考勤结算"
        tag="SETTLEMENT"
        desc="按核算月生成结果：应到、实到、迟到早退、缺卡旷工、请假与加班逐人核算，核验无误后封账归档，封账月份的结果不再随排班变动。"
        actions={
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              className="h-8 rounded-[3px] px-2"
              onClick={() => setMonth(shiftMonth(month, -1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span
              className={`min-w-[96px] text-center font-mono text-[12.5px] tabular-nums ${closed ? 'text-[#2e6b4f]' : ''}`}
            >
              {monthLabel(month)}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-8 rounded-[3px] px-2"
              onClick={() => setMonth(shiftMonth(month, 1))}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        }
      />

      <div className="mt-4 flex flex-wrap items-center gap-2 border border-border bg-card px-3 py-2.5">
        <span className="text-[12px] text-muted-foreground">核算周期</span>
        <span className="font-mono text-[12.5px] tabular-nums">{month}</span>
        {closed ? (
          <span className="inline-flex items-center gap-1 rounded-[2px] border border-[#c6d8cc] bg-[#e8f0ea] px-1.5 py-[1px] text-[11px] text-[#2e6b4f]">
            <Lock className="h-3 w-3" strokeWidth={1.6} /> 已封账归档
          </span>
        ) : (
          <span className="rounded-[2px] border border-border bg-secondary px-1.5 py-[1px] text-[11px] text-muted-foreground">
            核算中 · 数据实时联动
          </span>
        )}
        <span className="ml-auto flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 rounded-[3px] text-[12px]"
            onClick={() => {
              rerunDetection(month);
            }}
            disabled={closed}
          >
            <RefreshCw className="mr-1 h-3.5 w-3.5" /> 重新检查异常
          </Button>
          <Button variant="outline" size="sm" className="h-8 rounded-[3px] text-[12px]" onClick={exportSheet}>
            <Download className="mr-1 h-3.5 w-3.5" /> 导出结算表
          </Button>
          {can('month.close') ? (
            <Button
              size="sm"
              className="h-8 rounded-[3px] text-[12px]"
              onClick={() => closeMonth(month)}
              disabled={closed}
            >
              <Lock className="mr-1 h-3.5 w-3.5" /> 封账归档
            </Button>
          ) : null}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="应出勤人日"
          value={scheduledDays}
          unit="人日"
          hint={`${scopedEmployees.length} 名员工参与核算`}
        />
        <StatCard
          label="实出勤人日"
          value={workedDays}
          unit="人日"
          hint={`整体出勤率 ${percentText(attendanceRate(results))}`}
          accent
        />
        <StatCard label="加班合计" value={totalOtText(results)} unit="h" hint="按班次应到工时逐日累计" />
        <StatCard
          label="缺卡与请假"
          value={`${missingRows}/${leaveDays}`}
          unit="条 / 天"
          hint={`缺卡 ${missingRows} 条 · 请假 ${leaveDays} 天`}
        />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1fr_320px]">
        <div>
          <SectionHead
            eyebrow="RESULT"
            title="逐人核算明细"
            right={
              <span className="font-mono text-[10.5px] text-muted-foreground">
                距封账日 {state.settings.closeDay} 号
              </span>
            }
          />
          <div className="max-h-[560px] w-full overflow-auto border border-border bg-card">
            <table className="w-full min-w-[960px] text-[12.5px]">
              <thead className="sticky top-0 bg-muted/85 backdrop-blur">
                <tr className="border-b border-border text-left text-[11px] tracking-wider text-muted-foreground">
                  <th className="whitespace-nowrap px-3 py-2 font-normal">员工</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">部门</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">应到</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">实到</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">出勤率</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">迟到</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">早退</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">缺卡</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">旷工</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">请假</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">加班</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">异常</th>
                </tr>
              </thead>
              <tbody>
                {summaries.map((row) => {
                  const employee = state.employees.find((item) => item.id === row.employeeId);
                  return (
                    <tr key={row.employeeId} className="border-b border-border last:border-b-0 hover:bg-secondary/40">
                      <td className="whitespace-nowrap px-3 py-1.5">
                        <Link
                          to={`/employees/${row.employeeId}`}
                          className="font-medium hover:text-primary hover:underline"
                        >
                          {employee ? employee.name : row.employeeId}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-[11.5px] text-muted-foreground">
                        {employee ? (state.departments.find((dept) => dept.id === employee.deptId)?.name ?? '—') : '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">{row.days}</td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">
                        {row.workedDays}
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">
                        <span className={row.rate >= 95 ? 'text-[#2e6b4f]' : row.rate >= 85 ? '' : 'text-[#b03a2e]'}>
                          {row.rate.toFixed(1)}%
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">
                        {row.lateCount}
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">
                        {row.earlyCount}
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">
                        {row.missingCount}
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">
                        {row.absentCount}
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">
                        {row.leaveDays}
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">{row.otHours}</td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">
                        <span className={row.anomalies > 0 ? 'text-[#b4531f]' : 'text-muted-foreground'}>
                          {row.anomalies}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {summaries.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="px-3 py-8 text-center text-[12px] text-muted-foreground">
                      当前视角下无核算对象
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <SectionHead
            eyebrow="MIX"
            title="考勤结果构成"
            right={
              <span className="font-mono text-[10.5px] text-muted-foreground">
                {dateLabel(`${month}-01`).replace(/日/, '')} 起
              </span>
            }
          />
          <div className="border border-border bg-card px-2 py-3">
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                    strokeWidth={1}
                    stroke="#f5f4ef"
                  >
                    {pieData.map((item) => (
                      <Cell key={item.name} fill={item.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 3, border: '1px solid #dedbd0' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-1 space-y-1 px-2">
              {pieData.map((item) => (
                <div key={item.name} className="flex items-center justify-between text-[11.5px]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="block h-2 w-2 rounded-full" style={{ background: item.color }} />
                    {item.name}
                  </span>
                  <span className="font-mono tabular-nums text-muted-foreground">{item.value} 人日</span>
                </div>
              ))}
              {pieData.length === 0 ? (
                <div className="text-center text-[12px] text-muted-foreground">暂无结果数据</div>
              ) : null}
            </div>
          </div>

          <div className="mt-5">
            <SectionHead eyebrow="NOTE" title="结算口径提示" />
            <div className="border border-border bg-card px-3.5 py-3 text-[11.5px] leading-relaxed text-muted-foreground">
              <p>1. 出勤率 = 实出勤人日 / 应出勤人日，未排班日期不计入分母。</p>
              <p className="mt-1.5">2. 请假已审批通过的日期按请假记录覆盖，不重复计为旷工。</p>
              <p className="mt-1.5">3. 补卡审批通过后会写入打卡流水，并重新检查当月异常。</p>
              <p className="mt-1.5">4. 封账后该月排班锁定；封账前请完成核对并导出需要留存的结果。</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
