import { useState } from 'react';
import { Check, Info, X } from 'lucide-react';
import PageTitle from '@/components/PageTitle';
import SectionHead from '@/components/SectionHead';
import StatusTag from '@/components/StatusTag';
import EmptyBox from '@/components/EmptyBox';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useData } from '@/context/data-context';
import { REQUEST_KIND_META, REQUEST_STATE_META, LEAVE_META } from '@/data/constants';
import type { IRequest } from '@/data/types';
import { CURRENT_MONTH, monthLabel, stampText } from '@/lib/date';
import { approvalTip } from '@/lib/permission';
import { pendingForRole } from '@/lib/workflow';

export default function ApprovalsPage() {
  const { state, role, persona, can, scopeIds, actRequest, leaveBalanceOf } = useData();
  const pending = pendingForRole(state.requests, role, persona ? persona.id : '', scopeIds);
  const handled = state.requests.filter((item) =>
    item.steps.some((step) => step.approverId === (persona ? persona.id : '') && step.at !== null),
  );
  const [target, setTarget] = useState<IRequest | null>(null);
  const [decision, setDecision] = useState<'approve' | 'reject'>('approve');
  const [comment, setComment] = useState('');
  const employeeOf = (id: string) => state.employees.find((item) => item.id === id);

  const openDialog = (request: IRequest, value: 'approve' | 'reject') => {
    setTarget(request);
    setDecision(value);
    setComment('');
  };

  const confirm = () => {
    if (!target) return;
    actRequest(target.id, decision, comment);
    setTarget(null);
    setComment('');
  };

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title="审批中心"
        tag="APPROVAL"
        desc={`${monthLabel(CURRENT_MONTH)} 周期内，请假、加班、调休、补卡与外出单据按风险与金额分级流转；审批通过后系统自动落账，驳回则整单终止并留痕。`}
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-border bg-card px-3 py-[7px] text-[11.5px] text-muted-foreground">
            <Info className="h-3.5 w-3.5" strokeWidth={1.6} /> {approvalTip(role)}
          </span>
        }
      />

      {!can('request.approve') ? (
        <div className="mt-5">
          <EmptyBox
            title="当前视角没有审批权限"
            desc="普通员工仅可提交与查看本人申请；如需处理单据，可在左侧边栏切换到部门主管、人事专员或系统管理员视角。"
          />
        </div>
      ) : (
        <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_360px]">
          <div>
            <SectionHead
              eyebrow="审批队列"
              title="待我审批"
              right={<span className="font-mono text-[10.5px] text-muted-foreground">{pending.length} 单</span>}
            />
            {pending.length === 0 ? (
              <EmptyBox
                title="没有待审批单据"
                desc="本部门当前提交的申请均已完成流转，可在右侧查看已处理的历史单据与审批意见。"
              />
            ) : (
              <div className="space-y-3">
                {pending.map((item) => {
                  const employee = employeeOf(item.employeeId);
                  const dept = employee ? state.departments.find((row) => row.id === employee.deptId) : undefined;
                  const balance = employee ? leaveBalanceOf(employee.id) : null;
                  return (
                    <div key={item.id} className="border border-border bg-card">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
                        <div className="flex min-w-0 items-center gap-2">
                          <StatusTag
                            label={REQUEST_KIND_META[item.kind].label}
                            tone={REQUEST_KIND_META[item.kind].tone}
                          />
                          <span className="text-[12.5px] font-medium">
                            {employee ? employee.name : item.employeeId}
                          </span>
                          <span className="font-mono text-[10.5px] text-muted-foreground">
                            {item.code} · {dept ? dept.name : '—'}
                          </span>
                        </div>
                        <span className="font-mono text-[10.5px] text-muted-foreground">{item.createdAt}</span>
                      </div>
                      <div className="grid gap-1.5 px-3.5 py-2.5 text-[11.5px]">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">期间</span>
                          <span>
                            {item.start} ~ {item.end}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">数量</span>
                          <span>
                            {item.kind === 'leave'
                              ? `${item.days} 天 · ${item.leaveType ? LEAVE_META[item.leaveType].label : ''}`
                              : `${item.hours} 小时`}
                          </span>
                        </div>
                        {item.kind === 'patch' ? (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">补卡</span>
                            <span>
                              {item.patchDate} {item.patchTime} · {item.patchWay === 'in' ? '上班卡' : '下班卡'}
                            </span>
                          </div>
                        ) : null}
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">剩余额度</span>
                          <span className="font-mono">
                            {balance
                              ? `年假 ${(balance.annual - balance.annualUsed).toFixed(1)} / 调休 ${(balance.comp - balance.compUsed).toFixed(1)}`
                              : '—'}
                          </span>
                        </div>
                        <div className="text-muted-foreground">事由：{item.reason}</div>
                        <div className="text-muted-foreground">
                          当前环节：{item.steps[item.current] ? item.steps[item.current].title : '已完成'}（第{' '}
                          {item.current + 1}/{item.steps.length} 级）
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2 border-t border-border px-3.5 py-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 rounded-[3px] text-[11.5px]"
                          onClick={() => openDialog(item, 'reject')}
                        >
                          <X className="mr-1 h-3 w-3" /> 驳回
                        </Button>
                        <Button
                          size="sm"
                          className="h-7 rounded-[3px] text-[11.5px]"
                          onClick={() => openDialog(item, 'approve')}
                        >
                          <Check className="mr-1 h-3 w-3" /> 通过本环节
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <SectionHead
              eyebrow="HISTORY"
              title="我处理过的单据"
              right={<span className="font-mono text-[10.5px] text-muted-foreground">{handled.length} 单</span>}
            />
            <div className="border border-border bg-card">
              {handled.slice(0, 8).map((item) => {
                const mine = item.steps.find(
                  (step) => step.approverId === (persona ? persona.id : '') && step.at !== null,
                );
                return (
                  <div key={item.id} className="border-b border-border px-3.5 py-2.5 last:border-b-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex min-w-0 items-center gap-2">
                        <StatusTag
                          label={REQUEST_KIND_META[item.kind].label}
                          tone={REQUEST_KIND_META[item.kind].tone}
                        />
                        <span className="truncate text-[12.5px]">
                          {employeeOf(item.employeeId)?.name ?? item.employeeId}
                        </span>
                      </span>
                      <StatusTag
                        label={REQUEST_STATE_META[item.state].label}
                        tone={REQUEST_STATE_META[item.state].tone}
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10.5px] text-muted-foreground">
                      <span className="truncate">
                        {mine
                          ? `${mine.title} · ${mine.state === 'approved' ? '通过' : '驳回'}${mine.comment ? ` · ${mine.comment}` : ''}`
                          : ''}
                      </span>
                      <span className="shrink-0 font-mono">{mine && mine.at ? stampText(mine.at) : ''}</span>
                    </div>
                  </div>
                );
              })}
              {handled.length === 0 ? (
                <div className="px-3.5 py-6 text-center text-[12px] text-muted-foreground">还没有处理记录</div>
              ) : null}
            </div>

            <div className="mt-5">
              <SectionHead eyebrow="RULE" title="分级规则" />
              <div className="border border-border bg-card px-3.5 py-3 text-[11.5px] leading-relaxed text-muted-foreground">
                <p>请假 ≤1 天：直属主管终审；≤3 天：主管 + 人事复核；&gt;3 天：再加平台核准。</p>
                <p className="mt-1.5">加班 ≤2 小时：主管终审；超出则追加人事复核。</p>
                <p className="mt-1.5">调休固定两级；补卡仅主管一级；外出 ≤4 小时主管终审。</p>
                <p className="mt-1.5">系统管理员可代审任意环节，便于单据卡点时兜底流转。</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <Dialog
        open={target !== null}
        onOpenChange={(value) => {
          if (!value) setTarget(null);
        }}
      >
        <DialogContent className="max-w-[440px] rounded-[4px]">
          <DialogHeader>
            <DialogTitle className="text-[15px]">{decision === 'approve' ? '通过当前环节' : '驳回该申请'}</DialogTitle>
          </DialogHeader>
          <div className="py-1">
            <div className="border border-border bg-secondary/60 px-3 py-2 text-[11.5px] leading-relaxed">
              {target
                ? `${employeeOf(target.employeeId)?.name ?? target.employeeId} · ${target.code} · ${target.reason}`
                : ''}
            </div>
            <Textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder={
                decision === 'approve'
                  ? '可填写审批意见，如已核对排班与打卡记录'
                  : '请说明驳回原因，员工可在“我的申请”中查看'
              }
              className="mt-2 min-h-[70px] rounded-[3px] text-[12.5px]"
            />
            {target && decision === 'approve' && target.current + 1 >= target.steps.length ? (
              <div className="mt-1.5 text-[10.5px] text-muted-foreground">
                这是最后一级审批，通过后单据生效并自动落账。
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" className="rounded-[3px] text-[12.5px]" onClick={() => setTarget(null)}>
              取消
            </Button>
            <Button size="sm" className="rounded-[3px] text-[12.5px]" onClick={confirm}>
              {decision === 'approve' ? '确认通过' : '确认驳回'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
