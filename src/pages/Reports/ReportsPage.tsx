import { useState } from 'react';
import { Download, FileSpreadsheet, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import PageTitle from '@/components/PageTitle';
import SectionHead from '@/components/SectionHead';
import StatCard from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import { useData } from '@/context/data-context';
import { ANOMALY_KIND_META, CHART_COLORS } from '@/data/constants';
import type { AnomalyKind } from '@/data/types';
import { CURRENT_MONTH, hoursText, monthLabel, shiftMonth } from '@/lib/date';
import { downloadCsv, percentText } from '@/lib/export';
import { anomalyBreakdown, attendanceRate, deptStats, summarize, totalOtText } from '@/lib/report';

export default function ReportsPage() {
  const { state, resultsFor, anomaliesOf, scopedEmployees } = useData();
  const [month, setMonth] = useState(CURRENT_MONTH);

  const results = resultsFor(month);
  const anomalies = anomaliesOf(month);
  const summaries = summarize(scopedEmployees, results, anomalies);
  const depts = deptStats(state.departments, scopedEmployees, results, anomalies).filter((item) => item.headcount > 0);
  const kinds = anomalyBreakdown(anomalies).map((item, index) => ({
    name: ANOMALY_KIND_META[item.kind as AnomalyKind].label,
    count: item.count,
    color: CHART_COLORS[index % CHART_COLORS.length],
  }));
  const deptData = depts.map((item) => ({ name: item.name, rate: item.rate, ot: item.otHours }));
  const topOt = [...summaries].sort((a, b) => b.otHours - a.otHours).slice(0, 6);
  const absentTotal = summaries.reduce((sum, row) => sum + row.absentCount + row.missingCount, 0);
  const annualMonths = [shiftMonth(month, -2), shiftMonth(month, -1), month];

  const exportDept = () => {
    downloadCsv(
      `部门考勤汇总-${month}.csv`,
      ['部门', '在册人数', '出勤人日', '出勤率', '异常条数', '加班小时'],
      depts.map((item) => [
        item.name,
        item.headcount,
        item.workedDays,
        percentText(item.rate),
        item.anomalyCount,
        item.otHours,
      ]),
    );
  };

  const exportDetail = () => {
    downloadCsv(
      `员工考勤明细-${month}.csv`,
      ['工号', '姓名', '应到', '实到', '出勤率', '迟到', '早退', '缺卡', '旷工', '请假', '加班小时', '工时合计'],
      summaries.map((row) => {
        const employee = state.employees.find((item) => item.id === row.employeeId);
        return [
          employee ? employee.code : '—',
          employee ? employee.name : row.employeeId,
          row.days,
          row.workedDays,
          percentText(row.rate),
          row.lateCount,
          row.earlyCount,
          row.missingCount,
          row.absentCount,
          row.leaveDays,
          row.otHours,
          row.workedHours,
        ];
      }),
    );
  };

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title="考勤报表"
        tag="ANALYTICS"
        desc="从人、部门、时间三个维度交叉汇总，支持一键导出部门汇总与员工明细两张表，供薪酬核算、用工合规检查与管理层例会使用。"
        actions={
          <>
            <Button variant="outline" size="sm" className="rounded-[3px] text-[12.5px]" onClick={exportDept}>
              <Download className="mr-1 h-3.5 w-3.5" /> 部门汇总
            </Button>
            <Button size="sm" className="rounded-[3px] text-[12.5px]" onClick={exportDetail}>
              <FileSpreadsheet className="mr-1 h-3.5 w-3.5" /> 员工明细
            </Button>
          </>
        }
      />

      <div className="mt-4 flex flex-wrap items-center gap-1.5 border border-border bg-card px-3 py-2.5">
        {annualMonths.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setMonth(item)}
            className={`rounded-[3px] border px-2.5 py-[5px] font-mono text-[12px] ${month === item ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:bg-secondary'}`}
          >
            {monthLabel(item)}
          </button>
        ))}
        <span className="ml-auto inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground">
          <TrendingUp className="h-3 w-3" strokeWidth={1.6} /> 覆盖 {scopedEmployees.length} 人 · {results.length}{' '}
          条日结果
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="整体出勤率"
          value={attendanceRate(results).toFixed(1)}
          unit="%"
          hint={`实出勤 ${summaries.reduce((sum, row) => sum + row.workedDays, 0)} 人日`}
          accent
        />
        <StatCard label="加班合计" value={totalOtText(results)} unit="h" hint="按应到工时逐日累计" />
        <StatCard
          label="异常条数"
          value={anomalies.length}
          unit="条"
          hint={`待处置 ${anomalies.filter((item) => item.state === 'pending').length} 条`}
        />
        <StatCard
          label="缺卡旷工"
          value={absentTotal}
          unit="人次"
          hint={`请假 ${summaries.reduce((sum, row) => sum + row.leaveDays, 0)} 天`}
        />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div>
          <SectionHead
            eyebrow="DEPT"
            title="部门出勤率对比"
            right={<span className="font-mono text-[10.5px] text-muted-foreground">单位：%</span>}
          />
          <div className="border border-border bg-card px-2 py-3">
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
                  <CartesianGrid stroke="#dedbd0" strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tick={{ fontSize: 10.5, fill: '#6e7268' }}
                    axisLine={{ stroke: '#dedbd0' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={92}
                    tick={{ fontSize: 11, fill: '#3f4438' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 3, border: '1px solid #dedbd0' }} />
                  <Bar dataKey="rate" barSize={13} radius={[0, 2, 2, 0]}>
                    {deptData.map((item) => (
                      <Cell
                        key={item.name}
                        fill={item.rate >= 95 ? CHART_COLORS[0] : item.rate >= 88 ? CHART_COLORS[3] : CHART_COLORS[1]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div>
          <SectionHead
            eyebrow="KIND"
            title="异常构成"
            right={<span className="font-mono text-[10.5px] text-muted-foreground">单位：条</span>}
          />
          <div className="border border-border bg-card px-2 py-3">
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={kinds} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="#dedbd0" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#6e7268' }}
                    axisLine={{ stroke: '#dedbd0' }}
                    tickLine={false}
                    interval={0}
                  />
                  <YAxis tick={{ fontSize: 10.5, fill: '#6e7268' }} axisLine={false} tickLine={false} width={32} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 3, border: '1px solid #dedbd0' }} />
                  <Bar dataKey="count" barSize={18} radius={[2, 2, 0, 0]}>
                    {kinds.map((item) => (
                      <Cell key={item.name} fill={item.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div>
          <SectionHead eyebrow="SUMMARY" title="部门汇总明细" />
          <div className="w-full overflow-x-auto border border-border bg-card">
            <table className="w-full min-w-[620px] text-[12.5px]">
              <thead>
                <tr className="border-b border-border bg-muted/60 text-left text-[11px] tracking-wider text-muted-foreground">
                  <th className="whitespace-nowrap px-3 py-2 font-normal">部门</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">在册</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">出勤人日</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">出勤率</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">异常</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">加班 h</th>
                </tr>
              </thead>
              <tbody>
                {depts.map((item) => (
                  <tr key={item.deptId} className="border-b border-border last:border-b-0">
                    <td className="whitespace-nowrap px-3 py-1.5">{item.name}</td>
                    <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">
                      {item.headcount}
                    </td>
                    <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">
                      {item.workedDays}
                    </td>
                    <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">
                      {item.rate.toFixed(1)}%
                    </td>
                    <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">
                      {item.anomalyCount}
                    </td>
                    <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono tabular-nums">{item.otHours}</td>
                  </tr>
                ))}
                {depts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-[12px] text-muted-foreground">
                      当前视角无汇总数据
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <SectionHead
            eyebrow="TOP OT"
            title="加班时长排行"
            right={<span className="font-mono text-[10.5px] text-muted-foreground">前 6 名</span>}
          />
          <div className="border border-border bg-card px-3.5 py-3">
            {topOt.map((row, index) => {
              const employee = state.employees.find((item) => item.id === row.employeeId);
              const max = topOt[0] ? topOt[0].otHours : 1;
              const width = max === 0 ? 0 : Math.round((row.otHours / max) * 100);
              return (
                <div key={row.employeeId} className="mb-3 last:mb-0">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="font-mono text-[10.5px] text-muted-foreground">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {employee ? employee.name : row.employeeId}
                    </span>
                    <span className="font-mono tabular-nums">{hoursText(row.otHours * 60)} h</span>
                  </div>
                  <div className="mt-1 h-[3px] w-full bg-secondary">
                    <div
                      className="h-full"
                      style={{ width: `${width}%`, background: index === 0 ? CHART_COLORS[1] : CHART_COLORS[2] }}
                    />
                  </div>
                </div>
              );
            })}
            {topOt.length === 0 ? (
              <div className="py-4 text-center text-[12px] text-muted-foreground">无加班记录</div>
            ) : null}
          </div>

          <div className="mt-5">
            <SectionHead eyebrow="COMPLIANCE" title="用工合规提示" />
            <div className="border border-border bg-card px-3.5 py-3 text-[11.5px] leading-relaxed text-muted-foreground">
              <p>月度加班超过 36 小时的员工需在下月优先安排调休，系统已自动生成过劳预警。</p>
              <p className="mt-1.5">连续出勤满 10 天且未休假的记录进入疲劳清单，建议在排班表中插休。</p>
              <p className="mt-1.5">出勤率低于 88% 的部门将以橙色标注，可作为管理复盘的重点对象。</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
