import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardCheck, ScanLine, TriangleAlert, Users } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import PageTitle from '@/components/PageTitle';
import SectionHead from '@/components/SectionHead';
import StatCard from '@/components/StatCard';
import StatusTag from '@/components/StatusTag';
import { useData } from '@/context/data-context';
import { CHART_COLORS, ANOMALY_KIND_META, LEVEL_META, REQUEST_KIND_META } from '@/data/constants';
import { dateLabel, TODAY, CURRENT_MONTH, monthLabel } from '@/lib/date';
import { attendanceRate, deptStats, trendSeven } from '@/lib/report';
import { pendingForRole } from '@/lib/workflow';
import { anomalySummary } from '@/lib/anomaly';

export default function DashboardPage() {
  const { state, role, persona, scopeIds, scopedEmployees, resultsFor, anomaliesOf } = useData();
  const month = CURRENT_MONTH;
  const results = resultsFor(month);
  const anomalies = anomaliesOf(month);
  const active = scopedEmployees.filter((item) => item.status !== 'resigned');
  const todayRows = results.filter((row) => row.date === TODAY);
  const onDuty = todayRows.filter(
    (row) =>
      row.mark === 'normal' ||
      row.mark === 'late' ||
      row.mark === 'early' ||
      row.mark === 'late_early' ||
      row.mark === 'overtime',
  ).length;
  const todayRate = attendanceRate(todayRows);
  const summary = anomalySummary(anomalies);
  const approvals = pendingForRole(state.requests, role, persona ? persona.id : '', scopeIds);
  const trend = trendSeven(state, scopeIds);
  const depts = deptStats(state.departments, active, results, anomalies).filter((item) => item.headcount > 0);
  const unpunched = todayRows.filter(
    (row) => row.shiftId !== null && (row.mark === 'absent' || row.mark === 'missing'),
  );

  const trendData = trend.map((point) => ({
    day: dateLabel(point.date).replace('月', '/').replace('日', ''),
    出勤: point.onDuty,
    异常: point.abnormal,
  }));

  const highRisk = anomalies.filter((item) => item.state === 'pending' && item.level === 'high').slice(0, 4);
  const employeeName = (id: string) => state.employees.find((item) => item.id === id)?.name ?? id;

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title="工作台"
        tag={`${monthLabel(month)} 核算期`}
        desc={`${persona ? persona.name : ''} 你好，当前以${role === 'admin' ? '系统管理员' : role === 'hr' ? '人事专员' : role === 'manager' ? '部门主管' : '员工'}身份登录，数据范围覆盖 ${active.length} 名在册员工。下列数字均由排班、打卡与审批单据实时核算。`}
        actions={
          <>
            <Link
              to="/settlement"
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-border bg-card px-3 py-[7px] text-[12.5px] hover:bg-secondary"
            >
              <ScanLine className="h-3.5 w-3.5" strokeWidth={1.6} /> 进入结算
            </Link>
            <Link
              to="/anomalies"
              className="inline-flex items-center gap-1.5 rounded-[3px] bg-primary px-3 py-[7px] text-[12.5px] text-primary-foreground hover:opacity-90"
            >
              <TriangleAlert className="h-3.5 w-3.5" strokeWidth={1.6} /> 处置异常
            </Link>
          </>
        }
      />

      <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="在册人数"
          value={active.length}
          unit="人"
          hint={`试用期 ${active.filter((item) => item.status === 'probation').length} 人 · 涵盖 ${depts.length} 个组织单元`}
        />
        <StatCard
          label="今日出勤率"
          value={todayRate.toFixed(1)}
          unit="%"
          hint={`应到 ${todayRows.filter((row) => row.shiftId !== null).length} 人 · 实到 ${onDuty} 人`}
          accent
        />
        <StatCard
          label="待处置异常"
          value={summary.pending}
          unit="条"
          hint={`其中高风险 ${summary.high} 条 · 已按考勤规则生成处置建议`}
        />
        <StatCard
          label="待我审批"
          value={approvals.length}
          unit="单"
          hint={`请假 / 加班 / 调休 / 补卡 全流程线上流转`}
        />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <div>
          <SectionHead
            eyebrow="TREND 07"
            title="近 7 日出勤与异常走势"
            right={<span className="font-mono text-[10.5px] text-muted-foreground">单位：人次</span>}
          />
          <div className="border border-border bg-card px-2 pb-2 pt-3">
            <div className="h-[214px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="#dedbd0" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 11, fill: '#6e7268' }}
                    axisLine={{ stroke: '#dedbd0' }}
                    tickLine={false}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#6e7268' }} axisLine={false} tickLine={false} width={34} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 3, border: '1px solid #dedbd0' }} />
                  <Line
                    type="monotone"
                    dataKey="出勤"
                    stroke={CHART_COLORS[0]}
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: CHART_COLORS[0] }}
                  />
                  <Line
                    type="monotone"
                    dataKey="异常"
                    stroke={CHART_COLORS[1]}
                    strokeWidth={1.6}
                    strokeDasharray="4 3"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-1 flex items-center gap-4 px-2 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[2px] w-4" style={{ background: CHART_COLORS[0] }} />
                出勤人次
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[2px] w-4" style={{ background: CHART_COLORS[1] }} />
                异常人次
              </span>
            </div>
          </div>
        </div>

        <div>
          <SectionHead
            eyebrow="DEPT"
            title="各组织单元出勤率"
            right={<span className="font-mono text-[10.5px] text-muted-foreground">本月</span>}
          />
          <div className="border border-border bg-card">
            {depts.map((item) => (
              <div key={item.deptId} className="border-b border-border px-3.5 py-2.5 last:border-b-0">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="truncate">{item.name}</span>
                  <span className="font-mono tabular-nums text-[12px]">{item.rate.toFixed(1)}%</span>
                </div>
                <div className="mt-1.5 h-[3px] w-full bg-secondary">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.min(100, item.rate)}%`,
                      background:
                        item.rate >= 95 ? CHART_COLORS[0] : item.rate >= 88 ? CHART_COLORS[3] : CHART_COLORS[1],
                    }}
                  />
                </div>
                <div className="mt-1.5 flex items-center gap-3 text-[10.5px] text-muted-foreground">
                  <span>{item.headcount} 人</span>
                  <span>出勤 {item.workedDays} 人日</span>
                  <span>加班 {item.otHours} h</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1fr_1fr]">
        <div>
          <SectionHead
            eyebrow="今日待办"
            title="待办：审批与高风险异常"
            right={
              <Link
                to="/approvals"
                className="inline-flex items-center gap-1 text-[11.5px] text-primary hover:underline"
              >
                全部待办 <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          <div className="border border-border bg-card">
            {approvals.slice(0, 4).map((item) => (
              <Link
                to="/approvals"
                key={item.id}
                className="flex items-center justify-between gap-3 border-b border-border px-3.5 py-2.5 last:border-b-0 hover:bg-secondary/50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusTag label={REQUEST_KIND_META[item.kind].label} tone={REQUEST_KIND_META[item.kind].tone} />
                    <span className="truncate text-[12.5px]">
                      {employeeName(item.employeeId)} · {item.code}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-[11px] text-muted-foreground">
                    {item.reason} · {item.start} 起
                  </div>
                </div>
                <ClipboardCheck className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
              </Link>
            ))}
            {highRisk.map((item) => (
              <Link
                to="/anomalies"
                key={item.id}
                className="flex items-center justify-between gap-3 border-b border-border px-3.5 py-2.5 last:border-b-0 hover:bg-secondary/50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusTag label={ANOMALY_KIND_META[item.kind].label} tone={ANOMALY_KIND_META[item.kind].tone} />
                    <span className="truncate text-[12.5px]">
                      {employeeName(item.employeeId)} · {dateLabel(item.date)}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-[11px] text-muted-foreground">
                    风险分 {item.score} · {LEVEL_META[item.level].label}
                  </div>
                </div>
                <TriangleAlert className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
              </Link>
            ))}
            {approvals.length === 0 && highRisk.length === 0 ? (
              <div className="px-3.5 py-6 text-center text-[12px] text-muted-foreground">当前视角下没有待处理事项</div>
            ) : null}
          </div>
        </div>

        <div>
          <SectionHead
            eyebrow="RISK"
            title="今日未打卡提醒"
            right={
              <Link to="/punches" className="inline-flex items-center gap-1 text-[11.5px] text-primary hover:underline">
                打卡流水 <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          <div className="border border-border bg-card">
            {unpunched.slice(0, 6).map((row) => (
              <div
                key={`${row.employeeId}-${row.date}`}
                className="flex items-center justify-between gap-3 border-b border-border px-3.5 py-2.5 last:border-b-0"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                  <span className="truncate text-[12.5px]">{employeeName(row.employeeId)}</span>
                  <span className="font-mono text-[10.5px] text-muted-foreground">
                    {
                      state.departments.find(
                        (d) => d.id === state.employees.find((e) => e.id === row.employeeId)?.deptId,
                      )?.name
                    }
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {row.shiftId ? state.shifts.find((s) => s.id === row.shiftId)?.name : ''}
                  </span>
                  <StatusTag label={row.mark === 'absent' ? '未打卡' : '缺卡'} tone="bad" />
                </div>
              </div>
            ))}
            {unpunched.length === 0 ? (
              <div className="px-3.5 py-6 text-center text-[12px] text-muted-foreground">今日排班人员均已完成打卡</div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
