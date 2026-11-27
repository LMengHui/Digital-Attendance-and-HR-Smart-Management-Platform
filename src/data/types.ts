export type RoleKey = 'admin' | 'hr' | 'manager' | 'employee';

export type EmployeeStatus = 'active' | 'probation' | 'resigned';

export interface IDept {
  id: string;
  name: string;
  parentId: string | null;
  leaderId: string;
  point: string;
  headcount: number;
}

export interface IEmployee {
  id: string;
  code: string;
  name: string;
  gender: '男' | '女';
  phone: string;
  idCard: string;
  email: string;
  deptId: string;
  position: string;
  level: number;
  hireDate: string;
  status: EmployeeStatus;
  contractEnd: string;
  birth: string;
  education: string;
  emergency: string;
  shiftId: string;
  hue: number;
}

export type ShiftKind = 'fixed' | 'multi' | 'cross' | 'flex';

export interface IShift {
  id: string;
  name: string;
  kind: ShiftKind;
  start: string;
  end: string;
  breakStart: string;
  breakEnd: string;
  lateGrace: number;
  earlyGrace: number;
  requiredMinutes: number;
  color: string;
}

export interface IHoliday {
  date: string;
  name: string;
  kind: 'holiday' | 'workday';
}

export type ScheduleSource = 'template' | 'manual' | 'swap';

export interface ISchedule {
  id: string;
  employeeId: string;
  date: string;
  shiftId: string;
  source: ScheduleSource;
}

export type PunchSource = 'app' | 'device' | 'wifi' | 'manual';

export interface IPunch {
  id: string;
  employeeId: string;
  date: string;
  time: string;
  source: PunchSource;
  device: string;
  address: string;
  distance: number;
}

export type DayMark =
  'normal' | 'late' | 'early' | 'late_early' | 'absent' | 'missing' | 'leave' | 'rest' | 'holiday' | 'overtime';

export interface IDayResult {
  employeeId: string;
  date: string;
  shiftId: string | null;
  inTime: string | null;
  outTime: string | null;
  workedMinutes: number;
  lateMinutes: number;
  earlyMinutes: number;
  absentMinutes: number;
  otMinutes: number;
  leaveMinutes: number;
  mark: DayMark;
}

export type AnomalyKind = 'missing' | 'late' | 'early' | 'absent' | 'fake' | 'overwork' | 'fatigue';

export type AnomalyLevel = 'low' | 'mid' | 'high';

export type AnomalyState = 'pending' | 'resolved' | 'appealed' | 'accepted';

export interface IAnomaly {
  id: string;
  employeeId: string;
  date: string;
  kind: AnomalyKind;
  score: number;
  level: AnomalyLevel;
  reason: string;
  suggestion: 'pass' | 'reject' | 'manual';
  state: AnomalyState;
  handlerId: string | null;
  handledAt: string | null;
  note: string;
}

export type RequestKind = 'leave' | 'overtime' | 'comp' | 'patch' | 'outing';

export type LeaveType = 'annual' | 'sick' | 'personal' | 'comp';

export type RequestState = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface IFlowStep {
  id: string;
  role: RoleKey;
  approverId: string;
  title: string;
  state: 'pending' | 'approved' | 'rejected';
  comment: string;
  at: string | null;
}

export interface IRequest {
  id: string;
  code: string;
  kind: RequestKind;
  employeeId: string;
  start: string;
  end: string;
  days: number;
  hours: number;
  leaveType: LeaveType | null;
  reason: string;
  state: RequestState;
  steps: IFlowStep[];
  current: number;
  createdAt: string;
  patchDate: string;
  patchTime: string;
  patchWay: 'in' | 'out';
}

export interface IBalance {
  employeeId: string;
  annual: number;
  annualUsed: number;
  sick: number;
  sickUsed: number;
  comp: number;
  compUsed: number;
}

export interface IAuditLog {
  id: string;
  at: string;
  actor: string;
  role: RoleKey;
  action: string;
  target: string;
}

export interface ISettings {
  closeDay: number;
  radius: number;
  aiThreshold: number;
  autoPass: boolean;
}

export interface IDataState {
  departments: IDept[];
  employees: IEmployee[];
  shifts: IShift[];
  holidays: IHoliday[];
  schedules: ISchedule[];
  punches: IPunch[];
  requests: IRequest[];
  balances: IBalance[];
  anomalies: IAnomaly[];
  logs: IAuditLog[];
  settings: ISettings;
  closedMonths: string[];
}

export interface IDeptStat {
  deptId: string;
  name: string;
  headcount: number;
  workedDays: number;
  rate: number;
  anomalyCount: number;
  otHours: number;
}

export interface ITrendPoint {
  date: string;
  onDuty: number;
  abnormal: number;
}

export interface IMonthlySummary {
  employeeId: string;
  days: number;
  workedDays: number;
  lateCount: number;
  earlyCount: number;
  missingCount: number;
  absentCount: number;
  leaveDays: number;
  otHours: number;
  workedHours: number;
  rate: number;
  anomalies: number;
}
