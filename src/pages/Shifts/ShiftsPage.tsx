import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock3, Plus, Settings2, Sun } from 'lucide-react';
import PageTitle from '@/components/PageTitle';
import SectionHead from '@/components/SectionHead';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useData } from '@/context/data-context';
import { SHIFT_KIND_META } from '@/data/constants';
import type { IShift, ShiftKind } from '@/data/types';
import { hoursText, weekdayName } from '@/lib/date';
import { nextId } from '@/lib/store';

const blankShift = (): IShift => ({
  id: '',
  name: '',
  kind: 'fixed',
  start: '09:00',
  end: '18:00',
  breakStart: '12:00',
  breakEnd: '13:00',
  lateGrace: 5,
  earlyGrace: 5,
  requiredMinutes: 480,
  color: '#1f5f52',
});

export default function ShiftsPage() {
  const { state, can, saveShift } = useData();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<IShift>(blankShift);
  const [formKey, setFormKey] = useState(0);

  const openEditor = (shift: IShift | null) => {
    setDraft(shift ?? blankShift());
    setFormKey((prev) => prev + 1);
    setOpen(true);
  };

  const submit = () => {
    if (draft.name.trim() === '') return;
    saveShift({
      ...draft,
      id: draft.id || nextId('s'),
      name: draft.name.trim(),
      requiredMinutes: Number(draft.requiredMinutes) || 0,
      lateGrace: Number(draft.lateGrace) || 0,
      earlyGrace: Number(draft.earlyGrace) || 0,
    });
    setOpen(false);
  };

  const shiftUsers = (shiftId: string) =>
    state.employees.filter((item) => item.shiftId === shiftId && item.status !== 'resigned').length;

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title="班次与规则"
        tag="SHIFT RULE"
        desc="班次是考勤计算的基准：起止时间、分段休息、迟到早退宽限与应到工时共同决定每一天的判定结果。跨天班的下班时间落在次日，系统按 24 小时制自动折算。"
        actions={
          can('shift.edit') ? (
            <Button size="sm" className="rounded-[3px] text-[12.5px]" onClick={() => openEditor(null)}>
              <Plus className="mr-1 h-3.5 w-3.5" /> 新增班次
            </Button>
          ) : null
        }
      />

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {state.shifts.map((shift) => (
          <div key={shift.id} className="border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: shift.color }} />
                <span className="truncate text-[13px] font-medium">{shift.name}</span>
              </div>
              <span className="shrink-0 rounded-[2px] border border-border bg-secondary px-1.5 py-[1px] text-[10.5px] text-muted-foreground">
                {SHIFT_KIND_META[shift.kind].label}
              </span>
            </div>
            <div className="px-3.5 py-3">
              <div className="flex items-baseline gap-1.5 font-mono text-[19px] font-semibold tabular-nums">
                {shift.start}
                <span className="text-[12px] font-normal text-muted-foreground">→</span>
                {shift.end}
                {shift.kind === 'cross' ? (
                  <span className="ml-1 rounded-[2px] bg-[#fbf0e8] px-1 py-[1px] text-[10px] font-normal text-[#b4531f]">
                    次日
                  </span>
                ) : null}
              </div>
              <div className="mt-2 space-y-1 text-[11.5px] text-muted-foreground">
                <div className="flex justify-between">
                  <span>休息时段</span>
                  <span className="font-mono">
                    {shift.breakStart} - {shift.breakEnd}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>应到工时</span>
                  <span className="font-mono">{hoursText(shift.requiredMinutes)} h</span>
                </div>
                <div className="flex justify-between">
                  <span>迟到 / 早退宽限</span>
                  <span className="font-mono">
                    {shift.lateGrace} / {shift.earlyGrace} 分
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>默认配置人数</span>
                  <span className="font-mono">{shiftUsers(shift.id)} 人</span>
                </div>
              </div>
              <div className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground">
                {SHIFT_KIND_META[shift.kind].note}
              </div>
            </div>
            {can('shift.edit') ? (
              <div className="border-t border-border px-3.5 py-2">
                <button
                  type="button"
                  onClick={() => openEditor(shift)}
                  className="inline-flex items-center gap-1 text-[11.5px] text-primary hover:underline"
                >
                  <Clock3 className="h-3 w-3" strokeWidth={1.6} /> 调整规则
                </button>
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <div>
          <SectionHead
            eyebrow="HOLIDAY"
            title="节假日与补班日历"
            right={
              <Link
                to="/settings"
                className="inline-flex items-center gap-1 text-[11.5px] text-primary hover:underline"
              >
                <Settings2 className="h-3 w-3" /> 系统参数
              </Link>
            }
          />
          <div className="w-full overflow-x-auto border border-border bg-card">
            <table className="w-full min-w-[420px] text-[12.5px]">
              <thead>
                <tr className="border-b border-border bg-muted/60 text-left text-[11px] tracking-wider text-muted-foreground">
                  <th className="whitespace-nowrap px-3 py-2 font-normal">日期</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">星期</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">名称</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">性质</th>
                </tr>
              </thead>
              <tbody>
                {state.holidays.map((item) => (
                  <tr key={item.date} className="border-b border-border last:border-b-0">
                    <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11.5px] tabular-nums">{item.date}</td>
                    <td className="whitespace-nowrap px-3 py-1.5 text-[11.5px] text-muted-foreground">
                      {weekdayName(item.date)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-1.5">{item.name}</td>
                    <td className="whitespace-nowrap px-3 py-1.5">
                      <span
                        className={`rounded-[2px] border px-1.5 py-[1px] text-[11px] ${item.kind === 'holiday' ? 'border-[#c6d8cc] bg-[#e8f0ea] text-[#2e6b4f]' : 'border-[#eed3bf] bg-[#fbf0e8] text-[#b4531f]'}`}
                      >
                        {item.kind === 'holiday' ? '法定休假' : '调休补班'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <SectionHead eyebrow="RULE" title="计算口径说明" />
          <div className="border border-border bg-card px-4 py-3.5">
            {[
              {
                title: '打卡切段',
                text: '同一自然日内的多次打卡按最早一次记上班、最晚一次记下班，中间间歇自动计入休息。',
              },
              { title: '跨天折算', text: '下班时间早于上班时间时视为次日，夜班工时与本日应到工时比较后判定加班。' },
              { title: '宽限与判定', text: '迟到与早退在宽限分钟内不计数；宽限外按分钟累计，双向超限记为迟到早退。' },
              { title: '休息扣减', text: '上下班时点跨越休息窗口时，按班次配置的完整休息时长扣减，不重复扣减。' },
              {
                title: '节假日优先',
                text: '法定休假日未排班记节假日，法定补班日按正常工作日核算，均不影响出勤率分母。',
              },
            ].map((row) => (
              <div key={row.title} className="mb-3 last:mb-0">
                <div className="flex items-center gap-1.5 text-[12.5px] font-medium">
                  <Sun className="h-3.5 w-3.5 text-[#b4531f]" strokeWidth={1.6} />
                  {row.title}
                </div>
                <div className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{row.text}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Dialog key={formKey} open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[520px] rounded-[4px]">
          <DialogHeader>
            <DialogTitle className="text-[15px]">{draft.id ? '调整班次规则' : '新增班次'}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 py-1">
            <div className="col-span-2">
              <Label className="text-[12px]">班次名称</Label>
              <Input
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                placeholder="如：门岗夜班"
                className="mt-1 h-8 rounded-[3px] text-[12.5px]"
              />
            </div>
            <div>
              <Label className="text-[12px]">班次形态</Label>
              <Select value={draft.kind} onValueChange={(value) => setDraft({ ...draft, kind: value as ShiftKind })}>
                <SelectTrigger className="mt-1 h-8 rounded-[3px] text-[12.5px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(SHIFT_KIND_META) as ShiftKind[]).map((key) => (
                    <SelectItem key={key} value={key} className="text-[12.5px]">
                      {SHIFT_KIND_META[key].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[12px]">标识色</Label>
              <Input
                type="color"
                value={draft.color}
                onChange={(event) => setDraft({ ...draft, color: event.target.value })}
                className="mt-1 h-8 rounded-[3px] p-1"
              />
            </div>
            <div>
              <Label className="text-[12px]">上班时间</Label>
              <Input
                type="time"
                value={draft.start}
                onChange={(event) => setDraft({ ...draft, start: event.target.value })}
                className="mt-1 h-8 rounded-[3px] font-mono text-[12px]"
              />
            </div>
            <div>
              <Label className="text-[12px]">下班时间</Label>
              <Input
                type="time"
                value={draft.end}
                onChange={(event) => setDraft({ ...draft, end: event.target.value })}
                className="mt-1 h-8 rounded-[3px] font-mono text-[12px]"
              />
            </div>
            <div>
              <Label className="text-[12px]">休息开始</Label>
              <Input
                type="time"
                value={draft.breakStart}
                onChange={(event) => setDraft({ ...draft, breakStart: event.target.value })}
                className="mt-1 h-8 rounded-[3px] font-mono text-[12px]"
              />
            </div>
            <div>
              <Label className="text-[12px]">休息结束</Label>
              <Input
                type="time"
                value={draft.breakEnd}
                onChange={(event) => setDraft({ ...draft, breakEnd: event.target.value })}
                className="mt-1 h-8 rounded-[3px] font-mono text-[12px]"
              />
            </div>
            <div>
              <Label className="text-[12px]">迟到宽限（分）</Label>
              <Input
                type="number"
                value={draft.lateGrace}
                onChange={(event) => setDraft({ ...draft, lateGrace: Number(event.target.value) })}
                className="mt-1 h-8 rounded-[3px] font-mono text-[12.5px]"
              />
            </div>
            <div>
              <Label className="text-[12px]">早退宽限（分）</Label>
              <Input
                type="number"
                value={draft.earlyGrace}
                onChange={(event) => setDraft({ ...draft, earlyGrace: Number(event.target.value) })}
                className="mt-1 h-8 rounded-[3px] font-mono text-[12.5px]"
              />
            </div>
            <div className="col-span-2">
              <Label className="text-[12px]">应到工时（分钟）</Label>
              <Input
                type="number"
                value={draft.requiredMinutes}
                onChange={(event) => setDraft({ ...draft, requiredMinutes: Number(event.target.value) })}
                className="mt-1 h-8 rounded-[3px] font-mono text-[12.5px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" className="rounded-[3px] text-[12.5px]" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button
              size="sm"
              className="rounded-[3px] text-[12.5px]"
              onClick={submit}
              disabled={draft.name.trim() === ''}
            >
              保存班次
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
