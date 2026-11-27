import { useState } from 'react';
import { Database, Lock, RotateCcw, Save, SlidersHorizontal } from 'lucide-react';
import PageTitle from '@/components/PageTitle';
import SectionHead from '@/components/SectionHead';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useData } from '@/context/data-context';
import type { ISettings } from '@/data/types';
import { monthLabel } from '@/lib/date';

export default function SettingsPage() {
  const { state, can, saveSettings, resetAll } = useData();
  const [draft, setDraft] = useState<ISettings>(state.settings);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const editable = can('settings.edit');

  const set = (patch: Partial<ISettings>) => setDraft((prev) => ({ ...prev, ...patch }));

  const counters = [
    { label: '组织单元', value: state.departments.length },
    { label: '员工档案', value: state.employees.length },
    { label: '班次规则', value: state.shifts.length },
    { label: '排班记录', value: state.schedules.length },
    { label: '打卡流水', value: state.punches.length },
    { label: '审批单据', value: state.requests.length },
    { label: '异常记录', value: state.anomalies.length },
    { label: '审计日志', value: state.logs.length },
  ];

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title="系统设置"
        tag="CONFIG"
        desc="设置封账日、打卡距离阈值和异常高风险分数。系统按当前规则计算考勤并生成复核建议，处理结果应结合实际记录确认。"
        actions={
          editable ? (
            <Button size="sm" className="rounded-[3px] text-[12.5px]" onClick={() => saveSettings(draft)}>
              <Save className="mr-1 h-3.5 w-3.5" /> 保存参数
            </Button>
          ) : null
        }
      />

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_360px]">
        <div>
          <SectionHead
            eyebrow="PARAM"
            title="核算与识别参数"
            right={
              <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground">
                <SlidersHorizontal className="h-3 w-3" strokeWidth={1.6} />
                {editable ? '可编辑' : '只读'}
              </span>
            }
          />
          <div className="border border-border bg-card px-4 py-3.5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label className="text-[12px]">月度封账日</Label>
                <Input
                  type="number"
                  value={draft.closeDay}
                  disabled={!editable}
                  onChange={(event) => set({ closeDay: Number(event.target.value) })}
                  className="mt-1 h-8 rounded-[3px] font-mono text-[12.5px]"
                />
                <div className="mt-1 text-[10.5px] text-muted-foreground">每月此日前可回溯修正上月数据</div>
              </div>
              <div>
                <Label className="text-[12px]">打卡允许半径（米）</Label>
                <Input
                  type="number"
                  value={draft.radius}
                  disabled={!editable}
                  onChange={(event) => set({ radius: Number(event.target.value) })}
                  className="mt-1 h-8 rounded-[3px] font-mono text-[12.5px]"
                />
                <div className="mt-1 text-[10.5px] text-muted-foreground">超出半径记为定位异常</div>
              </div>
              <div>
                <Label className="text-[12px]">高风险阈值（分）</Label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={draft.aiThreshold}
                  disabled={!editable}
                  onChange={(event) => set({ aiThreshold: Number(event.target.value) })}
                  className="mt-1 h-8 rounded-[3px] font-mono text-[12.5px]"
                />
                <div className="mt-1 text-[10.5px] text-muted-foreground">1 至 100 分，达到后列为高风险</div>
              </div>
            </div>

            <div className="mt-4 space-y-3 border-t border-border pt-3.5">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium">低风险异常建议通过</div>
                  <div className="mt-0.5 text-[10.5px] leading-relaxed text-muted-foreground">
                    开启后，低分记录会收到“通过”建议；该设置不会自动修改处置状态。
                  </div>
                </div>
                <Switch
                  checked={draft.autoPass}
                  disabled={!editable}
                  onCheckedChange={(value) => set({ autoPass: value })}
                />
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-border pt-3.5">
              <Button
                variant="outline"
                size="sm"
                className="h-7 rounded-[3px] text-[11.5px]"
                onClick={() => setDraft(state.settings)}
              >
                还原为当前生效值
              </Button>
              <span className="text-[10.5px] text-muted-foreground">保存后立即对新的识别与核算生效</span>
            </div>
          </div>

          <div className="mt-5">
            <SectionHead
              eyebrow="CLOSE"
              title="封账周期"
              right={
                <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground">
                  <Lock className="h-3 w-3" strokeWidth={1.6} />
                  {state.closedMonths.length} 个周期
                </span>
              }
            />
            <div className="flex flex-wrap items-center gap-2 border border-border bg-card px-4 py-3">
              {state.closedMonths.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1 rounded-[2px] border border-[#c6d8cc] bg-[#e8f0ea] px-2 py-[2px] text-[11.5px] text-[#2e6b4f]"
                >
                  <Lock className="h-3 w-3" strokeWidth={1.6} /> {monthLabel(item)} 已封账
                </span>
              ))}
              {state.closedMonths.length === 0 ? (
                <span className="text-[11.5px] text-muted-foreground">暂无封账周期，可在考勤结算页执行封账</span>
              ) : null}
            </div>
          </div>
        </div>

        <div>
          <SectionHead
            eyebrow="DATA"
            title="数据规模"
            right={
              <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground">
                <Database className="h-3 w-3" strokeWidth={1.6} />
                本地持久化
              </span>
            }
          />
          <div className="border border-border bg-card">
            {counters.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between border-b border-border px-3.5 py-2 text-[12px] last:border-b-0"
              >
                <span className="text-muted-foreground">{row.label}</span>
                <span className="font-mono tabular-nums">{row.value}</span>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <SectionHead eyebrow="RESET" title="演示数据维护" />
            <div className="border border-border bg-card px-3.5 py-3">
              <div className="text-[11.5px] leading-relaxed text-muted-foreground">
                当前数据保存在浏览器本地存储中，可随时恢复为初始演示数据。恢复会覆盖已有的建档、排班、打卡、审批、异常与日志记录。
              </div>
              <Button
                variant="outline"
                size="sm"
                className="mt-3 h-8 w-full rounded-[3px] text-[12px]"
                onClick={() => setConfirmOpen(true)}
                disabled={!can('role.edit')}
              >
                <RotateCcw className="mr-1 h-3.5 w-3.5" /> 恢复初始演示数据
              </Button>
              {!can('role.edit') ? (
                <div className="mt-1.5 text-[10.5px] text-muted-foreground">仅系统管理员可执行数据恢复</div>
              ) : null}
            </div>
          </div>

          <div className="mt-5">
            <SectionHead eyebrow="ABOUT" title="平台信息" />
            <div className="space-y-1.5 border border-border bg-card px-3.5 py-3 text-[11.5px] text-muted-foreground">
              <div className="flex justify-between">
                <span>软件名称</span>
                <span className="text-foreground">恒盛信安数字化考勤人事智能管理平台</span>
              </div>
              <div className="flex justify-between">
                <span>版本</span>
                <span className="font-mono">V1.0.0</span>
              </div>
              <div className="flex justify-between">
                <span>运行形态</span>
                <span>Web 应用 · 响应式适配</span>
              </div>
              <div className="flex justify-between">
                <span>核算口径</span>
                <span>班次驱动 + 打卡切段</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-[400px] rounded-[4px]">
          <DialogHeader>
            <DialogTitle className="text-[15px]">确认恢复初始数据？</DialogTitle>
            <DialogDescription className="text-[12px] leading-relaxed">
              将清空当前所有业务记录并重建演示数据，包括组织架构、员工档案、排班、打卡流水、审批单据、异常记录与操作日志，此操作不可撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              className="rounded-[3px] text-[12.5px]"
              onClick={() => setConfirmOpen(false)}
            >
              取消
            </Button>
            <Button
              size="sm"
              className="rounded-[3px] text-[12.5px]"
              onClick={() => {
                resetAll();
                setConfirmOpen(false);
              }}
            >
              确认恢复
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
