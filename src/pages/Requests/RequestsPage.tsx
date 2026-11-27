import { useState } from 'react';
import { Plus, Undo2 } from 'lucide-react';
import PageTitle from '@/components/PageTitle';
import SectionHead from '@/components/SectionHead';
import StatusTag from '@/components/StatusTag';
import EmptyBox from '@/components/EmptyBox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useData } from '@/context/data-context';
import { LEAVE_META, REQUEST_KIND_META, REQUEST_STATE_META } from '@/data/constants';
import type { LeaveType, RequestKind } from '@/data/types';
import { diffDays, stampText, TODAY } from '@/lib/date';
import { stepProgress } from '@/lib/workflow';

export default function RequestsPage() {
  const { state, can, persona, createRequest, cancelRequest, myRequests, leaveBalanceOf } = useData();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<RequestKind>('leave');
  const [leaveType, setLeaveType] = useState<LeaveType>('annual');
  const [start, setStart] = useState(TODAY);
  const [end, setEnd] = useState(TODAY);
  const [hours, setHours] = useState(2);
  const [reason, setReason] = useState('');
  const [patchDate, setPatchDate] = useState(TODAY);
  const [patchTime, setPatchTime] = useState('09:00');
  const [patchWay, setPatchWay] = useState<'in' | 'out'>('in');

  const requests = myRequests();
  const balance = persona
    ? leaveBalanceOf(persona.id)
    : { annual: 0, comp: 0, sick: 0, annualUsed: 0, compUsed: 0, sickUsed: 0 };
  const days = Math.max(1, diffDays(start, end) + 1);
  const ready = can('request.create') && reason.trim() !== '' && end >= start;

  const submit = () => {
    if (!persona || !ready) return;
    createRequest({
      kind,
      employeeId: persona.id,
      start,
      end: kind === 'leave' ? end : start,
      days: kind === 'leave' ? days : 0,
      hours: kind === 'leave' ? 0 : hours,
      leaveType: kind === 'leave' ? leaveType : null,
      reason: reason.trim(),
      patchDate: kind === 'patch' ? patchDate : '',
      patchTime: kind === 'patch' ? patchTime : '',
      patchWay,
    });
    setOpen(false);
    setReason('');
  };

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title="我的申请"
        tag="WORKFLOW"
        desc="请假、加班、调休、补卡与外出全部线上提交，系统按单据类型与数量自动生成审批链；通过后自动落账到假期余额、打卡流水或调休额度。"
        actions={
          can('request.create') ? (
            <Button size="sm" className="rounded-[3px] text-[12.5px]" onClick={() => setOpen(true)}>
              <Plus className="mr-1 h-3.5 w-3.5" /> 发起申请
            </Button>
          ) : null
        }
      />

      <div className="mt-4 grid gap-3 border border-border bg-card px-4 py-3.5 sm:grid-cols-3">
        {[
          {
            label: '年假余额',
            left: balance.annual - balance.annualUsed,
            total: balance.annual,
            used: balance.annualUsed,
          },
          { label: '病假余额', left: balance.sick - balance.sickUsed, total: balance.sick, used: balance.sickUsed },
          { label: '调休余额', left: balance.comp - balance.compUsed, total: balance.comp, used: balance.compUsed },
        ].map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between sm:border-r sm:border-border sm:pr-4 sm:last:border-r-0"
          >
            <div>
              <div className="text-[11px] text-muted-foreground">{row.label}</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums">{row.left.toFixed(1)}</div>
            </div>
            <div className="text-right text-[10.5px] text-muted-foreground">
              共 {row.total} · 已用 {row.used}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <SectionHead
          eyebrow="MY"
          title="申请记录与审批进度"
          right={<span className="font-mono text-[10.5px] text-muted-foreground">{requests.length} 单</span>}
        />
        {requests.length === 0 ? (
          <EmptyBox
            title="还没有提交过申请"
            desc="可先发起一次请假或补卡，系统会自动指派直属主管与人事复核，并在下方展示每一级进度。"
          />
        ) : (
          <div className="space-y-3">
            {requests.map((item) => (
              <div key={item.id} className="border border-border bg-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <StatusTag label={REQUEST_KIND_META[item.kind].label} tone={REQUEST_KIND_META[item.kind].tone} />
                    <span className="font-mono text-[11.5px] text-muted-foreground">{item.code}</span>
                    <span className="truncate text-[12.5px]">
                      {item.kind === 'patch'
                        ? `${item.patchDate} ${item.patchTime} 补${item.patchWay === 'in' ? '上班' : '下班'}卡`
                        : `${item.start} ~ ${item.end} · ${item.kind === 'leave' ? `${item.days} 天` : `${item.hours} 小时`}`}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-[10.5px] text-muted-foreground">{item.createdAt}</span>
                    <StatusTag
                      label={REQUEST_STATE_META[item.state].label}
                      tone={REQUEST_STATE_META[item.state].tone}
                    />
                    {item.state === 'pending' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-6 rounded-[3px] px-2 text-[11px]"
                        onClick={() => cancelRequest(item.id)}
                      >
                        <Undo2 className="mr-1 h-3 w-3" /> 撤销
                      </Button>
                    ) : null}
                  </div>
                </div>
                <div className="px-3.5 py-2.5">
                  <div className="text-[11.5px] text-muted-foreground">事由：{item.reason}</div>
                  <div className="mt-2 h-[3px] w-full bg-secondary">
                    <div className="h-full bg-primary" style={{ width: `${stepProgress(item)}%` }} />
                  </div>
                  <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                    {item.steps.map((step, index) => {
                      const live = index === item.current && item.state === 'pending';
                      const tone =
                        step.state === 'approved'
                          ? 'border-[#c6d8cc] bg-[#e8f0ea]'
                          : step.state === 'rejected'
                            ? 'border-[#efc9c5] bg-[#fbeceb]'
                            : live
                              ? 'border-[#eed3bf] bg-[#fbf0e8]'
                              : 'border-border bg-secondary/40';
                      return (
                        <div key={step.id} className={`border px-2.5 py-2 ${tone}`}>
                          <div className="flex items-center justify-between text-[11.5px]">
                            <span className="font-medium">{step.title}</span>
                            <span className="font-mono text-[10.5px] text-muted-foreground">
                              {step.state === 'approved'
                                ? '已通过'
                                : step.state === 'rejected'
                                  ? '已驳回'
                                  : live
                                    ? '审批中'
                                    : '待流转'}
                            </span>
                          </div>
                          <div className="mt-1 text-[10.5px] text-muted-foreground">
                            {state.employees.find((emp) => emp.id === step.approverId)?.name ?? step.approverId}
                            {step.at ? ` · ${stampText(step.at)}` : ''}
                          </div>
                          {step.comment ? (
                            <div className="mt-1 text-[10.5px] text-muted-foreground">意见：{step.comment}</div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[500px] rounded-[4px]">
          <DialogHeader>
            <DialogTitle className="text-[15px]">发起申请</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 py-1">
            <div>
              <Label className="text-[12px]">单据类型</Label>
              <Select value={kind} onValueChange={(value) => setKind(value as RequestKind)}>
                <SelectTrigger className="mt-1 h-8 rounded-[3px] text-[12.5px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(REQUEST_KIND_META) as RequestKind[]).map((key) => (
                    <SelectItem key={key} value={key} className="text-[12.5px]">
                      {REQUEST_KIND_META[key].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {kind === 'leave' ? (
              <div>
                <Label className="text-[12px]">假期类型</Label>
                <Select value={leaveType} onValueChange={(value) => setLeaveType(value as LeaveType)}>
                  <SelectTrigger className="mt-1 h-8 rounded-[3px] text-[12.5px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(LEAVE_META) as LeaveType[]).map((key) => (
                      <SelectItem key={key} value={key} className="text-[12.5px]">
                        {LEAVE_META[key].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div>
                <Label className="text-[12px]">时长（小时）</Label>
                <Input
                  type="number"
                  value={hours}
                  onChange={(event) => setHours(Number(event.target.value))}
                  className="mt-1 h-8 rounded-[3px] font-mono text-[12.5px]"
                />
              </div>
            )}

            {kind === 'patch' ? (
              <>
                <div>
                  <Label className="text-[12px]">补卡日期</Label>
                  <Input
                    type="date"
                    value={patchDate}
                    onChange={(event) => setPatchDate(event.target.value)}
                    className="mt-1 h-8 rounded-[3px] font-mono text-[12px]"
                  />
                </div>
                <div>
                  <Label className="text-[12px]">补卡时间</Label>
                  <Input
                    type="time"
                    value={patchTime}
                    onChange={(event) => setPatchTime(event.target.value)}
                    className="mt-1 h-8 rounded-[3px] font-mono text-[12px]"
                  />
                </div>
                <div className="col-span-2">
                  <Label className="text-[12px]">补卡方向</Label>
                  <div className="mt-1 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPatchWay('in')}
                      className={`h-8 flex-1 rounded-[3px] border text-[12px] ${patchWay === 'in' ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card'}`}
                    >
                      补上班卡
                    </button>
                    <button
                      type="button"
                      onClick={() => setPatchWay('out')}
                      className={`h-8 flex-1 rounded-[3px] border text-[12px] ${patchWay === 'out' ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card'}`}
                    >
                      补下班卡
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <Label className="text-[12px]">{kind === 'leave' ? '开始日期' : '发生日期'}</Label>
                  <Input
                    type="date"
                    value={start}
                    onChange={(event) => setStart(event.target.value)}
                    className="mt-1 h-8 rounded-[3px] font-mono text-[12px]"
                  />
                </div>
                {kind === 'leave' ? (
                  <div>
                    <Label className="text-[12px]">结束日期</Label>
                    <Input
                      type="date"
                      value={end}
                      onChange={(event) => setEnd(event.target.value)}
                      className="mt-1 h-8 rounded-[3px] font-mono text-[12px]"
                    />
                  </div>
                ) : null}
              </>
            )}

            {kind === 'leave' ? (
              <div className="col-span-2 text-[11px] leading-relaxed text-muted-foreground">
                本次请假合计 {days} 天。审批链按天数分级：1 天以内主管终审，3 天以内加人事复核，超过 3 天加平台核准。
              </div>
            ) : null}

            <div className="col-span-2">
              <Label className="text-[12px]">申请事由</Label>
              <Textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="请说明具体原因，审批人将据此判断"
                className="mt-1 min-h-[64px] rounded-[3px] text-[12.5px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" className="rounded-[3px] text-[12.5px]" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button size="sm" className="rounded-[3px] text-[12.5px]" onClick={submit} disabled={!ready}>
              提交审批
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
