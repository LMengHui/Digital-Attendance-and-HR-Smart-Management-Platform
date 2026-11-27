import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, CalendarDays, LogOut, Mail, MapPin, Phone, ShieldAlert } from 'lucide-react';
import PageTitle from '@/components/PageTitle';
import SectionHead from '@/components/SectionHead';
import StatCard from '@/components/StatCard';
import StatusTag from '@/components/StatusTag';
import EmptyBox from '@/components/EmptyBox';
import { Button } from '@/components/ui/button';
import { useData } from '@/context/data-context';
import { MARK_META, REQUEST_KIND_META, REQUEST_STATE_META, STATUS_META, LEAVE_META } from '@/data/constants';
import { CURRENT_MONTH, dateLabel, weekdayName, hoursText, monthLabel } from '@/lib/date';
import { summarizeEmployee } from '@/lib/report';

export default function EmployeeDetailPage() {
  const { id } = useParams();
  const { state, can, archiveEmployee, resultsFor, anomaliesOf, leaveBalanceOf } = useData();
  const employee = state.employees.find((item) => item.id === id);

  if (!employee) {
    return (
      <div className="px-4 py-5 lg:px-6 lg:py-6">
        <EmptyBox title="档案不存在或已被归档" desc="该员工可能已从当前视角的数据范围中移除，请返回花名册重新选择。" />
        <div className="mt-3">
          <Link to="/employees" className="text-[12.5px] text-primary hover:underline">
            返回员工档案
          </Link>
        </div>
      </div>
    );
  }

  const dept = state.departments.find((item) => item.id === employee.deptId);
  const leader = dept ? state.employees.find((item) => item.id === dept.leaderId) : undefined;
  const shift = state.shifts.find((item) => item.id === employee.shiftId);
  const rows = resultsFor(CURRENT_MONTH).filter((row) => row.employeeId === employee.id);
  const anomalies = anomaliesOf(CURRENT_MONTH).filter((row) => row.employeeId === employee.id);
  const summary = summarizeEmployee(employee, rows, anomalies);
  const balance = leaveBalanceOf(employee.id);
  const requests = state.requests.filter((item) => item.employeeId === employee.id).slice(0, 6);
  const leaveRows: Array<{ label: string; total: number; used: number }> = [
    { label: LEAVE_META.annual.label, total: balance.annual, used: balance.annualUsed },
    { label: LEAVE_META.sick.label, total: balance.sick, used: balance.sickUsed },
    { label: LEAVE_META.comp.label, total: balance.comp, used: balance.compUsed },
  ];

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title={`${employee.name} · 员工档案`}
        tag={employee.code}
        desc="档案详情串联身份信息、任职关系、假期额度与本月考勤结果，可作为调岗、续签与绩效沟通的依据。"
        actions={
          <>
            <Link
              to="/employees"
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-border bg-card px-3 py-[7px] text-[12.5px] hover:bg-secondary"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} /> 返回花名册
            </Link>
            {can('request.create') ? (
              <Link
                to="/requests"
                className="inline-flex items-center gap-1.5 rounded-[3px] bg-primary px-3 py-[7px] text-[12.5px] text-primary-foreground hover:opacity-90"
              >
                <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.6} /> 发起申请
              </Link>
            ) : null}
          </>
        }
      />

      <div className="mt-5 grid gap-4 border border-border bg-card p-4 lg:grid-cols-[1fr_auto]">
        <div className="flex flex-wrap items-center gap-4">
          <div
            className="grid h-14 w-14 shrink-0 place-items-center rounded-full font-serif text-[20px] text-white"
            style={{ background: `hsl(${employee.hue} 26% 38%)` }}
          >
            {employee.name.slice(0, 1)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-serif text-[19px] font-semibold tracking-wide">{employee.name}</span>
              <StatusTag label={STATUS_META[employee.status].label} tone={STATUS_META[employee.status].tone} />
              <span className="rounded-[2px] border border-border bg-secondary px-1.5 py-[1px] font-mono text-[10.5px] text-muted-foreground">
                {employee.position}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11.5px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" strokeWidth={1.6} />
                {dept ? `${dept.name} · ${dept.point}` : '未分配组织单元'}
              </span>
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3 w-3" strokeWidth={1.6} />
                {employee.phone}
              </span>
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3 w-3" strokeWidth={1.6} />
                {employee.email}
              </span>
            </div>
          </div>
        </div>
        {can('employee.edit') && employee.status !== 'resigned' ? (
          <Button
            variant="outline"
            size="sm"
            className="rounded-[3px] text-[12.5px]"
            onClick={() => archiveEmployee(employee.id)}
          >
            <LogOut className="mr-1 h-3.5 w-3.5" /> 办理离职归档
          </Button>
        ) : null}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="本月出勤"
          value={summary.workedDays}
          unit="天"
          hint={`应到 ${summary.days} 天 · 出勤率 ${summary.rate}%`}
          accent
        />
        <StatCard
          label="迟到早退"
          value={summary.lateCount + summary.earlyCount}
          unit="次"
          hint={`迟到 ${summary.lateCount} · 早退 ${summary.earlyCount} · 缺卡 ${summary.missingCount}`}
        />
        <StatCard label="本月加班" value={summary.otHours} unit="h" hint={`累计工时 ${summary.workedHours} 小时`} />
        <StatCard
          label="异常记录"
          value={summary.anomalies}
          unit="条"
          hint={`请假 ${summary.leaveDays} 天 · 旷工 ${summary.absentCount} 天`}
        />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1fr_1fr]">
        <div>
          <SectionHead eyebrow="PROFILE" title="身份与任职信息" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 border border-border bg-card px-4 py-3.5 text-[12.5px]">
            <div>
              <span className="text-muted-foreground">工号：</span>
              <span className="font-mono">{employee.code}</span>
            </div>
            <div>
              <span className="text-muted-foreground">性别：</span>
              {employee.gender}
            </div>
            <div>
              <span className="text-muted-foreground">出生日期：</span>
              <span className="font-mono">{employee.birth}</span>
            </div>
            <div>
              <span className="text-muted-foreground">学历：</span>
              {employee.education}
            </div>
            <div className="col-span-2">
              <span className="text-muted-foreground">身份证号：</span>
              <span className="font-mono">{employee.idCard}</span>
            </div>
            <div>
              <span className="text-muted-foreground">入职日期：</span>
              <span className="font-mono">{employee.hireDate}</span>
            </div>
            <div>
              <span className="text-muted-foreground">合同到期：</span>
              <span className="font-mono">{employee.contractEnd}</span>
            </div>
            <div>
              <span className="text-muted-foreground">职级：</span>
              <span className="font-mono">L{employee.level}</span>
            </div>
            <div>
              <span className="text-muted-foreground">默认班次：</span>
              {shift ? shift.name : '—'}
            </div>
            <div>
              <span className="text-muted-foreground">直属主管：</span>
              {leader ? leader.name : '—'}
            </div>
            <div>
              <span className="text-muted-foreground">紧急联系人：</span>
              {employee.emergency || '未登记'}
            </div>
          </div>

          <div className="mt-5">
            <SectionHead
              eyebrow="LEAVE"
              title="假期额度使用"
              right={<span className="font-mono text-[10.5px] text-muted-foreground">天</span>}
            />
            <div className="border border-border bg-card px-4 py-3.5">
              {leaveRows.map((row) => {
                const left = Math.max(0, row.total - row.used);
                const percent = row.total === 0 ? 0 : Math.min(100, Math.round((row.used / row.total) * 100));
                return (
                  <div key={row.label} className="mb-3 last:mb-0">
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span>{row.label}</span>
                      <span className="font-mono tabular-nums text-[11.5px]">
                        已用 {row.used} / 共 {row.total} · 剩余 {left}
                      </span>
                    </div>
                    <div className="mt-1.5 h-[4px] w-full bg-secondary">
                      <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <SectionHead
            eyebrow="REQUESTS"
            title="最近申请记录"
            right={
              <Link to="/requests" className="text-[11.5px] text-primary hover:underline">
                全部
              </Link>
            }
          />
          <div className="border border-border bg-card">
            {requests.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 border-b border-border px-3.5 py-2.5 last:border-b-0"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <StatusTag label={REQUEST_KIND_META[item.kind].label} tone={REQUEST_KIND_META[item.kind].tone} />
                  <span className="truncate text-[12.5px]">
                    {item.start} ~ {item.end}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-[10.5px] text-muted-foreground">{item.code}</span>
                  <StatusTag label={REQUEST_STATE_META[item.state].label} tone={REQUEST_STATE_META[item.state].tone} />
                </div>
              </div>
            ))}
            {requests.length === 0 ? (
              <div className="px-3.5 py-6 text-center text-[12px] text-muted-foreground">
                暂无请假、加班、调休或补卡记录
              </div>
            ) : null}
          </div>

          <div className="mt-5">
            <SectionHead
              eyebrow="ANOMALY"
              title="本月异常处置"
              right={
                <span className="font-mono text-[10.5px] text-muted-foreground">
                  {anomalies.filter((row) => row.state === 'pending').length} 条待处置
                </span>
              }
            />
            <div className="border border-border bg-card">
              {anomalies.slice(0, 5).map((item) => (
                <div key={item.id} className="border-b border-border px-3.5 py-2.5 last:border-b-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12.5px]">
                      <ShieldAlert className="h-3.5 w-3.5 text-[#b4531f]" strokeWidth={1.6} />
                      {dateLabel(item.date)} · 风险分 {item.score}
                    </span>
                    <StatusTag
                      label={
                        item.state === 'pending'
                          ? '待处置'
                          : item.state === 'resolved'
                            ? '已处置'
                            : item.state === 'appealed'
                              ? '申诉中'
                              : '已确认'
                      }
                      tone={item.state === 'pending' ? 'warn' : item.state === 'resolved' ? 'ok' : 'mute'}
                    />
                  </div>
                  <div className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{item.reason}</div>
                </div>
              ))}
              {anomalies.length === 0 ? (
                <div className="px-3.5 py-6 text-center text-[12px] text-muted-foreground">本月未识别到异常考勤</div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <SectionHead
          eyebrow="DAILY"
          title={`${monthLabel(CURRENT_MONTH)} 考勤明细`}
          right={
            <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground">
              <CalendarDays className="h-3 w-3" strokeWidth={1.6} />
              {rows.length} 天记录
            </span>
          }
        />
        <div className="max-h-[420px] w-full overflow-auto border border-border bg-card">
          <table className="w-full min-w-[660px] text-[12.5px]">
            <thead className="sticky top-0 bg-muted/80 backdrop-blur">
              <tr className="border-b border-border text-left text-[11px] tracking-wider text-muted-foreground">
                <th className="whitespace-nowrap px-3 py-2 font-normal">日期</th>
                <th className="whitespace-nowrap px-3 py-2 font-normal">星期</th>
                <th className="whitespace-nowrap px-3 py-2 font-normal">上班</th>
                <th className="whitespace-nowrap px-3 py-2 font-normal">下班</th>
                <th className="whitespace-nowrap px-3 py-2 font-normal">工时</th>
                <th className="whitespace-nowrap px-3 py-2 font-normal">加班</th>
                <th className="whitespace-nowrap px-3 py-2 font-normal">判定</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.date} className="border-b border-border last:border-b-0">
                  <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11.5px] tabular-nums">
                    {row.date.slice(5)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-1.5 text-[11.5px] text-muted-foreground">
                    {weekdayName(row.date)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11.5px]">{row.inTime ?? '—'}</td>
                  <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11.5px]">{row.outTime ?? '—'}</td>
                  <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11.5px] tabular-nums">
                    {hoursText(row.workedMinutes)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11.5px] tabular-nums">
                    {row.otMinutes > 0 ? hoursText(row.otMinutes) : '—'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-1.5">
                    <StatusTag label={MARK_META[row.mark].label} tone={MARK_META[row.mark].tone} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
