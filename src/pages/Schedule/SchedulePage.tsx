import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Layers, RotateCcw } from 'lucide-react';
import PageTitle from '@/components/PageTitle';
import SectionHead from '@/components/SectionHead';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useData } from '@/context/data-context';
import type { ISchedule } from '@/data/types';
import { CURRENT_MONTH, isWeekend, monthDays, monthLabel, shiftMonth, dayNum } from '@/lib/date';

const WEEK_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

interface ICellTarget {
  employeeId: string;
  date: string;
}

export default function SchedulePage() {
  const { state, can, setCell, applyTemplate, isClosed } = useData();
  const [month, setMonth] = useState(CURRENT_MONTH);
  const [deptId, setDeptId] = useState(state.departments[0]?.id ?? '');
  const [weekdays, setWeekdays] = useState<number[]>([0, 1, 2, 3, 4]);
  const [shiftId, setShiftId] = useState(state.shifts[0]?.id ?? '');
  const [cell, setCellTarget] = useState<ICellTarget | null>(null);
  const [applied, setApplied] = useState(0);

  const days = monthDays(month);
  const editable = can('schedule.edit');
  const closed = isClosed(month);
  const members = state.employees.filter(
    (item) => item.status !== 'resigned' && (deptId === 'all' || item.deptId === deptId),
  );
  const scheduleMap = new Map(state.schedules.map((item) => [`${item.employeeId}|${item.date}`, item]));
  const shiftMap = new Map(state.shifts.map((item) => [item.id, item]));

  const toggleWeekday = (value: number) => {
    setWeekdays((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]));
  };

  const apply = () => {
    const count = applyTemplate(
      members.map((item) => item.id),
      month,
      weekdays,
      shiftId,
    );
    setApplied(count);
  };

  const currentSchedule = cell ? (scheduleMap.get(`${cell.employeeId}|${cell.date}`) ?? null) : null;
  const cellEmployee = cell ? state.employees.find((item) => item.id === cell.employeeId) : undefined;

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title="排班管理"
        tag="SCHEDULE"
        desc="以月为单位为员工指派班次，支持按部门套用周模板后逐格微调。排班是考勤核算的输入，已封账月份的排班锁定，不可再修改。"
        actions={
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              className="h-8 rounded-[3px] px-2 text-[12px]"
              onClick={() => {
                setMonth(shiftMonth(month, -1));
                setApplied(0);
              }}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="min-w-[92px] text-center font-mono text-[12.5px] tabular-nums">{monthLabel(month)}</span>
            <Button
              variant="outline"
              size="sm"
              className="h-8 rounded-[3px] px-2 text-[12px]"
              onClick={() => {
                setMonth(shiftMonth(month, 1));
                setApplied(0);
              }}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        }
      />

      <div className="mt-4 flex flex-wrap items-center gap-2 border border-border bg-card px-3 py-2.5">
        <Layers className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.6} />
        <span className="text-[12px] text-muted-foreground">套用模板</span>
        <Select value={deptId} onValueChange={setDeptId}>
          <SelectTrigger className="h-8 w-[150px] rounded-[3px] text-[12.5px]">
            <SelectValue placeholder="选择部门" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-[12.5px]">
              全部在册人员
            </SelectItem>
            {state.departments.map((item) => (
              <SelectItem key={item.id} value={item.id} className="text-[12.5px]">
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={shiftId} onValueChange={setShiftId}>
          <SelectTrigger className="h-8 w-[140px] rounded-[3px] text-[12.5px]">
            <SelectValue placeholder="选择班次" />
          </SelectTrigger>
          <SelectContent>
            {state.shifts.map((item) => (
              <SelectItem key={item.id} value={item.id} className="text-[12.5px]">
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-1">
          {WEEK_LABELS.map((label, index) => (
            <button
              key={label}
              type="button"
              onClick={() => toggleWeekday(index)}
              className={`h-7 w-7 rounded-[3px] border text-[11.5px] ${weekdays.includes(index) ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <Button
          size="sm"
          className="h-8 rounded-[3px] text-[12px]"
          onClick={apply}
          disabled={!editable || closed || weekdays.length === 0}
        >
          <CalendarDays className="mr-1 h-3.5 w-3.5" /> 应用
        </Button>
        {applied > 0 ? <span className="font-mono text-[11px] text-primary">已写入 {applied} 条排班</span> : null}
        {closed ? <span className="font-mono text-[11px] text-[#b03a2e]">该月已封账，排班锁定</span> : null}
        {!editable ? <span className="font-mono text-[11px] text-muted-foreground">当前视角无排班权限</span> : null}
        <div className="ml-auto flex items-center gap-3 text-[10.5px] text-muted-foreground">
          {state.shifts.map((item) => (
            <span key={item.id} className="inline-flex items-center gap-1">
              <span className="block h-2 w-2 rounded-full" style={{ background: item.color }} />
              {item.name}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <SectionHead
          eyebrow="GRID"
          title={`${monthLabel(month)} 排班表`}
          right={
            <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground">
              <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
              点击单元格调整
            </span>
          }
        />
        <div className="w-full overflow-x-auto border border-border bg-card">
          <table className="min-w-[1180px] border-collapse text-[11.5px]">
            <thead>
              <tr className="bg-muted/70">
                <th className="sticky left-0 z-10 w-[132px] border-b border-r border-border bg-muted/90 px-2 py-1.5 text-left font-normal text-muted-foreground">
                  员工
                </th>
                {days.map((date) => (
                  <th
                    key={date}
                    className={`w-[30px] border-b border-border py-1 text-center font-mono font-normal ${isWeekend(date) ? 'bg-[#f0eee7] text-[#b4531f]' : 'text-muted-foreground'}`}
                  >
                    {dayNum(date)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {members.map((employee) => (
                <tr key={employee.id} className="border-b border-border last:border-b-0">
                  <td className="sticky left-0 z-10 border-r border-border bg-card px-2 py-[3px]">
                    <span className="block truncate text-[11.5px] font-medium">{employee.name}</span>
                    <span className="block truncate font-mono text-[10px] text-muted-foreground">
                      {state.shifts.find((s) => s.id === employee.shiftId)?.name ?? '未配置'}
                    </span>
                  </td>
                  {days.map((date) => {
                    const row: ISchedule | undefined = scheduleMap.get(`${employee.id}|${date}`);
                    const shift = row ? shiftMap.get(row.shiftId) : undefined;
                    return (
                      <td
                        key={date}
                        className={`border-l border-border p-[1px] text-center ${isWeekend(date) ? 'bg-[#faf9f4]' : ''}`}
                      >
                        <button
                          type="button"
                          disabled={!editable || closed}
                          onClick={() => setCellTarget({ employeeId: employee.id, date })}
                          className="grid h-6 w-full place-items-center text-[10.5px]"
                          style={shift ? { background: `${shift.color}1f`, color: shift.color } : undefined}
                        >
                          {shift ? shift.name.slice(0, 1) : ''}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog
        open={cell !== null}
        onOpenChange={(value) => {
          if (!value) setCellTarget(null);
        }}
      >
        <DialogContent className="max-w-[400px] rounded-[4px]">
          <DialogHeader>
            <DialogTitle className="text-[15px]">
              {cellEmployee ? cellEmployee.name : ''} · {cell ? cell.date : ''}
            </DialogTitle>
          </DialogHeader>
          <div className="py-1">
            <div className="mb-2 text-[11.5px] text-muted-foreground">
              当前：{currentSchedule ? (shiftMap.get(currentSchedule.shiftId)?.name ?? '—') : '未排班'}
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {state.shifts.map((shift) => (
                <button
                  key={shift.id}
                  type="button"
                  onClick={() => {
                    if (cell) setCell(cell.employeeId, cell.date, shift.id);
                    setCellTarget(null);
                  }}
                  className="flex items-center justify-between rounded-[3px] border border-border px-2.5 py-1.5 text-left text-[12.5px] hover:bg-secondary"
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ background: shift.color }} />
                    {shift.name}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {shift.start}-{shift.end}
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  if (cell) setCell(cell.employeeId, cell.date, '');
                  setCellTarget(null);
                }}
                className="rounded-[3px] border border-dashed border-border px-2.5 py-1.5 text-[12px] text-muted-foreground hover:bg-secondary"
              >
                清空该日排班（记为休息）
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
