import type { AnomalyKind, AnomalyLevel, IAnomaly, IDataState, IDayResult } from '@/data/types';
import { buildMonthResults, holidayOn } from '@/lib/attendance';
import { hoursText, minutesToText } from '@/lib/date';

const BASE_SCORE: Record<AnomalyKind, number> = {
  missing: 46,
  absent: 72,
  late: 26,
  early: 24,
  fake: 78,
  overwork: 58,
  fatigue: 52,
};

const levelOf = (score: number, highThreshold: number): AnomalyLevel => {
  const threshold = Number.isFinite(highThreshold) ? Math.min(100, Math.max(1, highThreshold)) : 70;
  if (score >= threshold) return 'high';
  if (score >= 45) return 'mid';
  return 'low';
};

const suggestionOf = (level: AnomalyLevel, autoPass: boolean): IAnomaly['suggestion'] => {
  if (level === 'high') return 'manual';
  if (level === 'mid') return 'reject';
  return autoPass ? 'pass' : 'reject';
};

const anomalyId = (employeeId: string, date: string, kind: AnomalyKind) => `an-${employeeId}-${date}-${kind}`;

export const detectAnomalies = (state: IDataState, month: string, employeeIds?: string[]): IAnomaly[] => {
  const results = buildMonthResults(state, month, employeeIds);
  const pattern = new Map<string, number>();
  results.forEach((row) => {
    const key = `${row.employeeId}|${row.mark}`;
    pattern.set(key, (pattern.get(key) ?? 0) + 1);
  });

  const deviceGroups = new Map<string, typeof state.punches>();
  state.punches.forEach((punch) => {
    const key = `${punch.date}|${punch.device}`;
    const rows = deviceGroups.get(key) ?? [];
    rows.push(punch);
    deviceGroups.set(key, rows);
  });

  const out: IAnomaly[] = [];

  const push = (row: IDayResult, kind: AnomalyKind, reason: string, boost: number) => {
    const repeat = pattern.get(`${row.employeeId}|${row.mark}`) ?? 0;
    const extra = repeat >= 5 ? 14 : repeat >= 3 ? 8 : 0;
    const score = Math.min(100, Math.max(0, BASE_SCORE[kind] + extra + boost));
    const level = levelOf(score, state.settings.aiThreshold);
    out.push({
      id: anomalyId(row.employeeId, row.date, kind),
      employeeId: row.employeeId,
      date: row.date,
      kind,
      score,
      level,
      reason,
      suggestion: suggestionOf(level, state.settings.autoPass),
      state: 'pending',
      handlerId: null,
      handledAt: null,
      note: '',
    });
  };

  results.forEach((row) => {
    const holiday = holidayOn(state.holidays, row.date);
    if (holiday && holiday.kind === 'holiday' && !row.shiftId) return;
    if (row.mark === 'absent') {
      push(
        row,
        'absent',
        `排班班次 ${row.shiftId ?? '—'} 当日无任何打卡记录，缺勤 ${minutesToText(row.absentMinutes)}`,
        0,
      );
    }
    if (row.mark === 'missing') {
      const lack = row.inTime === null ? '上班卡缺失' : '下班卡缺失';
      push(
        row,
        'missing',
        `${lack}，已核算工时 ${minutesToText(row.workedMinutes)}`,
        row.inTime === null && row.outTime === null ? 10 : 0,
      );
    }
    if (row.mark === 'late' || row.mark === 'late_early') {
      const boost = row.lateMinutes >= 30 ? 10 : row.lateMinutes >= 15 ? 4 : 0;
      push(row, 'late', `打卡时间 ${row.inTime} 晚于班次起点 ${row.lateMinutes} 分钟`, boost);
    }
    if (row.mark === 'early' || row.mark === 'late_early') {
      push(
        row,
        'early',
        `签退时间 ${row.outTime} 早于班次终点 ${row.earlyMinutes} 分钟`,
        row.earlyMinutes >= 30 ? 8 : 0,
      );
    }
  });

  state.punches.forEach((punch) => {
    const group = deviceGroups.get(`${punch.date}|${punch.device}`) ?? [];
    const nearby = group.filter((other) => {
      if (other.employeeId === punch.employeeId) return false;
      const minutes = (time: string) => {
        const [hour, minute] = time.split(':').map(Number);
        return hour * 60 + minute;
      };
      return Math.abs(minutes(other.time) - minutes(punch.time)) <= 3;
    });
    if (nearby.length > 0) {
      const employee = state.employees.find((item) => item.id === punch.employeeId);
      if (!employee) return;
      const others = [...new Set(nearby.map((item) => item.employeeId))];
      const otherNames = others.map((id) => state.employees.find((item) => item.id === id)?.name ?? id).join('、');
      const score = Math.min(100, BASE_SCORE.fake + 12);
      const level = levelOf(score, state.settings.aiThreshold);
      out.push({
        id: anomalyId(punch.employeeId, punch.date, 'fake'),
        employeeId: punch.employeeId,
        date: punch.date,
        kind: 'fake',
        score,
        level,
        reason: `${employee.name} 与 ${otherNames} 在 3 分钟内使用同一设备 ${punch.device} 打卡，建议核对原始记录`,
        suggestion: level === 'high' ? 'manual' : 'reject',
        state: 'pending',
        handlerId: null,
        handledAt: null,
        note: '',
      });
      return;
    }
    if (punch.distance > state.settings.radius) {
      const score = punch.distance > state.settings.radius * 2 ? 88 : 74;
      const level = levelOf(score, state.settings.aiThreshold);
      out.push({
        id: anomalyId(punch.employeeId, punch.date, 'fake'),
        employeeId: punch.employeeId,
        date: punch.date,
        kind: 'fake',
        score,
        level,
        reason: `打卡点距离岗位 ${punch.distance} 米，超出允许半径 ${state.settings.radius} 米，定位与地址不一致`,
        suggestion: suggestionOf(level, state.settings.autoPass),
        state: 'pending',
        handlerId: null,
        handledAt: null,
        note: '',
      });
    }
  });

  const byEmployee = new Map<string, IDayResult[]>();
  results.forEach((row) => {
    const list = byEmployee.get(row.employeeId) ?? [];
    list.push(row);
    byEmployee.set(row.employeeId, list);
  });

  byEmployee.forEach((rows, employeeId) => {
    const totalOt = rows.reduce((sum, row) => sum + row.otMinutes, 0);
    if (totalOt > 2160) {
      const score = totalOt > 3600 ? 82 : 62;
      const level = levelOf(score, state.settings.aiThreshold);
      out.push({
        id: anomalyId(employeeId, month, 'overwork'),
        employeeId,
        date: `${month}-01`,
        kind: 'overwork',
        score,
        level,
        reason: `${month} 月累计加班 ${hoursText(totalOt)} 小时，超过 36 小时法定上限`,
        suggestion: suggestionOf(level, state.settings.autoPass),
        state: 'pending',
        handlerId: null,
        handledAt: null,
        note: '',
      });
    }

    let streak = 0;
    let maxStreak = 0;
    rows
      .slice()
      .sort((a, b) => (a.date < b.date ? -1 : 1))
      .forEach((row) => {
        const workedDay = row.mark !== 'rest' && row.mark !== 'holiday' && row.mark !== 'leave';
        streak = workedDay ? streak + 1 : 0;
        maxStreak = Math.max(maxStreak, streak);
      });
    if (maxStreak >= 10) {
      const anchor = rows[rows.length - 1];
      const score = maxStreak >= 14 ? 66 : 54;
      const level = levelOf(score, state.settings.aiThreshold);
      out.push({
        id: anomalyId(employeeId, month, 'fatigue'),
        employeeId,
        date: anchor ? anchor.date : `${month}-01`,
        kind: 'fatigue',
        score,
        level,
        reason: `连续出勤 ${maxStreak} 天未安排休息，存在过劳与合规风险`,
        suggestion: suggestionOf(level, state.settings.autoPass),
        state: 'pending',
        handlerId: null,
        handledAt: null,
        note: '',
      });
    }
  });

  return out;
};

export const mergeAnomalies = (existing: IAnomaly[], fresh: IAnomaly[]): IAnomaly[] => {
  const map = new Map<string, IAnomaly>();
  fresh.forEach((item) => map.set(item.id, item));
  existing.forEach((item) => {
    if (map.has(item.id)) map.set(item.id, item);
  });
  return [...map.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
};

export const anomalySummary = (rows: IAnomaly[]) => ({
  pending: rows.filter((row) => row.state === 'pending').length,
  high: rows.filter((row) => row.level === 'high' && row.state === 'pending').length,
  resolved: rows.filter((row) => row.state === 'resolved').length,
  appealed: rows.filter((row) => row.state === 'appealed').length,
});
