import type { DayMark, IDayResult, IEmployee, IPunch, IRequest, ISchedule, IShift, IDataState } from '@/data/types';
import { addDays, monthDays, timeToMinutes, TODAY } from '@/lib/date';

export interface ILeaveCoverage {
  minutes: number;
  label: string;
}

export const getShift = (shifts: IShift[], id: string | null | undefined): IShift | null => {
  if (!id) return null;
  return shifts.find((item) => item.id === id) ?? null;
};

export const getSchedule = (schedules: ISchedule[], employeeId: string, date: string) =>
  schedules.find((row) => row.employeeId === employeeId && row.date === date) ?? null;

export const holidayOn = (holidays: IDataState['holidays'], date: string) =>
  holidays.find((row) => row.date === date) ?? null;

export const shiftStartMinutes = (shift: IShift) => timeToMinutes(shift.start);

export const shiftEndMinutes = (shift: IShift) => {
  const start = timeToMinutes(shift.start);
  const end = timeToMinutes(shift.end);
  return end <= start ? end + 1440 : end;
};

export const breakMinutes = (shift: IShift, inMin: number | null, outMin: number | null) => {
  if (inMin === null || outMin === null) return 0;
  if (!shift.breakStart || !shift.breakEnd) return 0;
  const start = shiftStartMinutes(shift);
  const crossesMidnight = timeToMinutes(shift.end) <= start;
  let bs = timeToMinutes(shift.breakStart);
  let be = timeToMinutes(shift.breakEnd);
  if (crossesMidnight && bs < start) bs += 1440;
  if (crossesMidnight && be < start) be += 1440;
  return Math.max(0, Math.min(outMin, be) - Math.max(inMin, bs));
};

export const fmtMinute = (value: number | null) => {
  if (value === null) return null;
  const norm = ((value % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60)
    .toString()
    .padStart(2, '0');
  const m = (norm % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
};

export const leaveCoverage = (requests: IRequest[], employeeId: string, date: string): ILeaveCoverage => {
  const rows = requests.filter(
    (item) =>
      item.kind === 'leave' &&
      item.employeeId === employeeId &&
      item.state === 'approved' &&
      date >= item.start &&
      date <= item.end,
  );
  if (rows.length === 0) return { minutes: 0, label: '' };
  const minutes = rows.reduce((sum, item) => sum + (item.days >= 1 ? 1440 : item.hours * 60), 0);
  return { minutes, label: rows.map((item) => item.reason).join('、') };
};

export const buildDayResult = (
  employee: IEmployee,
  date: string,
  schedule: ISchedule | null,
  shift: IShift | null,
  punches: IPunch[],
  leave: ILeaveCoverage,
): IDayResult => {
  const base: IDayResult = {
    employeeId: employee.id,
    date,
    shiftId: shift ? shift.id : null,
    inTime: null,
    outTime: null,
    workedMinutes: 0,
    lateMinutes: 0,
    earlyMinutes: 0,
    absentMinutes: 0,
    otMinutes: 0,
    leaveMinutes: leave.minutes,
    mark: 'rest',
  };

  if (!schedule || !shift) return base;

  const startMin = shiftStartMinutes(shift);
  const endMin = shiftEndMinutes(shift);
  const rawEnd = timeToMinutes(shift.end);
  const required = shift.requiredMinutes;
  const cross = rawEnd <= startMin;
  const nextDate = addDays(date, 1);
  const normalized = punches
    .filter((row) => {
      if (row.employeeId !== employee.id) return false;
      if (!cross) return row.date === date;
      const raw = timeToMinutes(row.time);
      return (row.date === date && raw >= startMin) || (row.date === nextDate && raw <= rawEnd);
    })
    .map((row) => {
      const raw = timeToMinutes(row.time);
      return cross && row.date === nextDate ? raw + 1440 : raw;
    })
    .sort((a, b) => a - b);

  let inMin: number | null = null;
  let outMin: number | null = null;

  if (normalized.length >= 2) {
    inMin = normalized[0];
    outMin = normalized[normalized.length - 1];
  } else if (normalized.length === 1) {
    const only = normalized[0];
    if (only <= startMin + 240) inMin = only;
    else outMin = only;
  }

  if (leave.minutes >= required && leave.minutes > 0) {
    return { ...base, mark: 'leave', inTime: fmtMinute(inMin), outTime: fmtMinute(outMin), workedMinutes: 0 };
  }

  if (inMin === null && outMin === null) {
    return {
      ...base,
      mark: leave.minutes > 0 ? 'leave' : 'absent',
      absentMinutes: Math.max(0, required - leave.minutes),
    };
  }

  const lateRaw = inMin === null ? 0 : Math.max(0, inMin - startMin - shift.lateGrace);
  const earlyRaw = outMin === null ? 0 : Math.max(0, endMin - outMin - shift.earlyGrace);
  const deduct = breakMinutes(shift, inMin, outMin);
  const worked = inMin !== null && outMin !== null ? Math.max(0, outMin - inMin - deduct) : 0;
  const absent = Math.max(0, required - worked - Math.min(leave.minutes, required));
  const ot = Math.max(0, worked - required);

  let mark: DayMark = 'normal';
  if (inMin === null || outMin === null) mark = 'missing';
  else if (lateRaw > 0 && earlyRaw > 0) mark = 'late_early';
  else if (lateRaw > 0) mark = 'late';
  else if (earlyRaw > 0) mark = 'early';
  else if (ot >= 60) mark = 'overtime';

  return {
    employeeId: employee.id,
    date,
    shiftId: shift.id,
    inTime: fmtMinute(inMin),
    outTime: fmtMinute(outMin),
    workedMinutes: Math.round(worked),
    lateMinutes: Math.round(lateRaw),
    earlyMinutes: Math.round(earlyRaw),
    absentMinutes: Math.round(absent),
    otMinutes: Math.round(ot),
    leaveMinutes: leave.minutes,
    mark,
  };
};

export const buildMonthResults = (state: IDataState, month: string, employeeIds?: string[]): IDayResult[] => {
  const ids = employeeIds ?? state.employees.map((item) => item.id);
  const days = monthDays(month);
  const out: IDayResult[] = [];

  ids.forEach((employeeId) => {
    const employee = state.employees.find((item) => item.id === employeeId);
    if (!employee) return;
    days.forEach((date) => {
      if (date > TODAY) return;
      const schedule = getSchedule(state.schedules, employeeId, date);
      const shift = schedule ? getShift(state.shifts, schedule.shiftId) : null;
      const holiday = holidayOn(state.holidays, date);

      if (!schedule) {
        out.push({
          employeeId,
          date,
          shiftId: null,
          inTime: null,
          outTime: null,
          workedMinutes: 0,
          lateMinutes: 0,
          earlyMinutes: 0,
          absentMinutes: 0,
          otMinutes: 0,
          leaveMinutes: 0,
          mark: holiday && holiday.kind === 'holiday' ? 'holiday' : 'rest',
        });
        return;
      }

      out.push(
        buildDayResult(employee, date, schedule, shift, state.punches, leaveCoverage(state.requests, employeeId, date)),
      );
    });
  });
  return out;
};
