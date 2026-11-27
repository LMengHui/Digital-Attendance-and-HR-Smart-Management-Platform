import type {
  IAnomaly,
  IDataState,
  IDayResult,
  IDept,
  IDeptStat,
  IEmployee,
  IMonthlySummary,
  ITrendPoint,
} from '@/data/types';
import { buildMonthResults } from '@/lib/attendance';
import { hoursText, lastDays } from '@/lib/date';

export const summarizeEmployee = (employee: IEmployee, rows: IDayResult[], anomalies: IAnomaly[]): IMonthlySummary => {
  const scheduled = rows.filter((row) => row.shiftId !== null).length;
  const workedDays = rows.filter(
    (row) =>
      row.mark === 'normal' ||
      row.mark === 'late' ||
      row.mark === 'early' ||
      row.mark === 'late_early' ||
      row.mark === 'overtime',
  ).length;
  const leaveDays = rows.filter((row) => row.mark === 'leave').length;
  const otMinutes = rows.reduce((sum, row) => sum + row.otMinutes, 0);
  const workedMinutes = rows.reduce((sum, row) => sum + row.workedMinutes, 0);
  const lateCount = rows.filter((row) => row.mark === 'late' || row.mark === 'late_early').length;
  const earlyCount = rows.filter((row) => row.mark === 'early' || row.mark === 'late_early').length;
  const missingCount = rows.filter((row) => row.mark === 'missing').length;
  const absentCount = rows.filter((row) => row.mark === 'absent').length;
  const anomalyCount = anomalies.filter((row) => row.employeeId === employee.id).length;

  return {
    employeeId: employee.id,
    days: scheduled,
    workedDays,
    lateCount,
    earlyCount,
    missingCount,
    absentCount,
    leaveDays,
    otHours: Math.round((otMinutes / 60) * 10) / 10,
    workedHours: Math.round((workedMinutes / 60) * 10) / 10,
    rate: scheduled === 0 ? 0 : Math.round((workedDays / scheduled) * 1000) / 10,
    anomalies: anomalyCount,
  };
};

export const summarize = (employees: IEmployee[], results: IDayResult[], anomalies: IAnomaly[]): IMonthlySummary[] =>
  employees.map((employee) =>
    summarizeEmployee(
      employee,
      results.filter((row) => row.employeeId === employee.id),
      anomalies,
    ),
  );

export const deptStats = (
  departments: IDept[],
  employees: IEmployee[],
  results: IDayResult[],
  anomalies: IAnomaly[],
): IDeptStat[] =>
  departments.map((dept) => {
    const members = employees.filter((item) => item.deptId === dept.id);
    const ids = members.map((item) => item.id);
    const rows = results.filter((row) => ids.includes(row.employeeId));
    const scheduled = rows.filter((row) => row.shiftId !== null).length;
    const worked = rows.filter(
      (row) =>
        row.mark === 'normal' ||
        row.mark === 'late' ||
        row.mark === 'early' ||
        row.mark === 'late_early' ||
        row.mark === 'overtime',
    ).length;
    const otMinutes = rows.reduce((sum, row) => sum + row.otMinutes, 0);
    return {
      deptId: dept.id,
      name: dept.name,
      headcount: members.length,
      workedDays: worked,
      rate: scheduled === 0 ? 0 : Math.round((worked / scheduled) * 1000) / 10,
      anomalyCount: anomalies.filter((row) => ids.includes(row.employeeId)).length,
      otHours: Math.round((otMinutes / 60) * 10) / 10,
    };
  });

export const trendSeven = (state: IDataState, employeeIds?: string[]): ITrendPoint[] => {
  const recent = lastDays(14);
  const months = [...new Set(recent.map((date) => date.slice(0, 7)))];
  const results = months.flatMap((month) => buildMonthResults(state, month, employeeIds));
  const points: ITrendPoint[] = [];
  recent
    .slice()
    .reverse()
    .forEach((date) => {
      if (points.length >= 7) return;
      const rows = results.filter((row) => row.date === date);
      if (!rows.some((row) => row.shiftId !== null)) return;
      const onDuty = rows.filter(
        (row) =>
          row.mark === 'normal' ||
          row.mark === 'late' ||
          row.mark === 'early' ||
          row.mark === 'late_early' ||
          row.mark === 'overtime',
      ).length;
      const abnormal = rows.filter(
        (row) =>
          row.mark === 'absent' ||
          row.mark === 'missing' ||
          row.mark === 'late' ||
          row.mark === 'early' ||
          row.mark === 'late_early',
      ).length;
      points.unshift({ date, onDuty, abnormal });
    });
  return points;
};

export const anomalyBreakdown = (rows: IAnomaly[]) => {
  const map = new Map<string, number>();
  rows.forEach((row) => map.set(row.kind, (map.get(row.kind) ?? 0) + 1));
  return [...map.entries()].map(([kind, count]) => ({ kind, count }));
};

export const markComposition = (rows: IDayResult[]) => {
  const map = new Map<string, number>();
  rows.forEach((row) => {
    if (row.shiftId === null) return;
    map.set(row.mark, (map.get(row.mark) ?? 0) + 1);
  });
  return [...map.entries()].map(([mark, count]) => ({ mark, count }));
};

export const totalOtText = (rows: IDayResult[]) => hoursText(rows.reduce((sum, row) => sum + row.otMinutes, 0));

export const attendanceRate = (rows: IDayResult[]) => {
  const scheduled = rows.filter((row) => row.shiftId !== null).length;
  if (scheduled === 0) return 0;
  const worked = rows.filter(
    (row) =>
      row.mark === 'normal' ||
      row.mark === 'late' ||
      row.mark === 'early' ||
      row.mark === 'late_early' ||
      row.mark === 'overtime',
  ).length;
  return Math.round((worked / scheduled) * 1000) / 10;
};
