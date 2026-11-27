import type {
  IBalance,
  IDataState,
  IDept,
  IEmployee,
  IFlowStep,
  IHoliday,
  IRequest,
  ISchedule,
  IShift,
  IPunch,
  IAuditLog,
} from '@/data/types';
import { CURRENT_MONTH, isWeekend, monthDays, shiftMonth, TODAY, dayNum } from '@/lib/date';
import { detectAnomalies, mergeAnomalies } from '@/lib/anomaly';
import { fmtMinute } from '@/lib/attendance';

const mulberry = (seed: number) => {
  let state = seed;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const rand = mulberry(20261126);

const pick = <T>(list: T[]): T => list[Math.floor(rand() * list.length)];

const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

export const DEPARTMENTS: IDept[] = [
  { id: 'd1', name: '总经办', parentId: null, leaderId: 'e1', point: '总部 · 恒盛大厦 18 层', headcount: 3 },
  { id: 'd2', name: '人事行政部', parentId: 'd1', leaderId: 'e2', point: '总部 · 恒盛大厦 16 层', headcount: 6 },
  { id: 'd3', name: '安保项目部', parentId: 'd1', leaderId: 'e5', point: '华东驻地 · 恒盛大厦', headcount: 20 },
  { id: 'd4', name: '技术运维部', parentId: 'd1', leaderId: 'e12', point: '总部 · 恒盛大厦 17 层', headcount: 5 },
  { id: 'd5', name: '财务部', parentId: 'd1', leaderId: 'e15', point: '总部 · 恒盛大厦 15 层', headcount: 4 },
  { id: 'd6', name: '华东驻场组', parentId: 'd3', leaderId: 'e6', point: '恒盛大厦 · 南门岗', headcount: 9 },
  { id: 'd7', name: '华南驻场组', parentId: 'd3', leaderId: 'e8', point: '南城园区 · 东门岗', headcount: 9 },
];

export const SHIFTS: IShift[] = [
  {
    id: 's1',
    name: '标准白班',
    kind: 'multi',
    start: '09:00',
    end: '18:00',
    breakStart: '12:00',
    breakEnd: '13:00',
    lateGrace: 5,
    earlyGrace: 5,
    requiredMinutes: 480,
    color: '#1f5f52',
  },
  {
    id: 's2',
    name: '早班',
    kind: 'multi',
    start: '08:00',
    end: '17:00',
    breakStart: '12:00',
    breakEnd: '13:00',
    lateGrace: 5,
    earlyGrace: 5,
    requiredMinutes: 480,
    color: '#3e6e8e',
  },
  {
    id: 's3',
    name: '夜班',
    kind: 'cross',
    start: '22:00',
    end: '06:00',
    breakStart: '02:00',
    breakEnd: '03:00',
    lateGrace: 5,
    earlyGrace: 5,
    requiredMinutes: 480,
    color: '#7e8c7a',
  },
  {
    id: 's4',
    name: '弹性班',
    kind: 'flex',
    start: '09:00',
    end: '18:00',
    breakStart: '12:00',
    breakEnd: '13:00',
    lateGrace: 30,
    earlyGrace: 30,
    requiredMinutes: 480,
    color: '#c8b79b',
  },
  {
    id: 's5',
    name: '长白班',
    kind: 'multi',
    start: '08:00',
    end: '20:00',
    breakStart: '12:00',
    breakEnd: '13:30',
    lateGrace: 5,
    earlyGrace: 5,
    requiredMinutes: 630,
    color: '#b4531f',
  },
];

export const HOLIDAYS: IHoliday[] = [
  { date: '2026-09-27', name: '国庆调休补班', kind: 'workday' },
  { date: '2026-10-01', name: '国庆节', kind: 'holiday' },
  { date: '2026-10-02', name: '国庆节', kind: 'holiday' },
  { date: '2026-10-03', name: '国庆节', kind: 'holiday' },
  { date: '2026-10-04', name: '国庆节', kind: 'holiday' },
  { date: '2026-10-05', name: '国庆节', kind: 'holiday' },
  { date: '2026-10-06', name: '国庆节', kind: 'holiday' },
  { date: '2026-10-07', name: '国庆节', kind: 'holiday' },
  { date: '2026-10-11', name: '国庆调休补班', kind: 'workday' },
];

const RAW_EMPLOYEES: Array<[string, string, '男' | '女', string, string, string, number, string]> = [
  ['e1', '陈嘉临', '男', 'd1', '总经理', '2015-03-01', 3, 's1'],
  ['e2', '韩静', '女', 'd2', '人事经理', '2017-06-12', 2, 's1'],
  ['e3', '周雨桐', '女', 'd2', '人事专员', '2019-09-02', 1, 's1'],
  ['e4', '吴敏', '女', 'd2', '招聘专员', '2021-04-19', 1, 's1'],
  ['e5', '罗建平', '男', 'd3', '安保项目经理', '2016-08-15', 2, 's5'],
  ['e6', '赵庆', '男', 'd6', '班组长', '2018-05-08', 1, 's2'],
  ['e7', '何志强', '男', 'd6', '保安员', '2020-11-03', 0, 's3'],
  ['e8', '苏明', '男', 'd7', '班组长', '2019-02-25', 1, 's2'],
  ['e9', '王海涛', '男', 'd7', '保安员', '2022-07-11', 0, 's3'],
  ['e10', '刘倩', '女', 'd6', '保安员', '2023-03-06', 0, 's2'],
  ['e11', '马晓峰', '男', 'd7', '保安员', '2021-12-13', 0, 's3'],
  ['e12', '冯磊', '男', 'd4', '运维经理', '2018-10-09', 2, 's1'],
  ['e13', '邓伟', '男', 'd4', '运维工程师', '2020-06-01', 1, 's4'],
  ['e14', '唐雪', '女', 'd4', '运维工程师', '2022-02-14', 1, 's4'],
  ['e15', '蒋文', '女', 'd5', '财务主管', '2017-01-05', 2, 's1'],
  ['e16', '沈立', '男', 'd5', '会计', '2019-07-22', 1, 's1'],
  ['e17', '顾晨', '男', 'd5', '出纳', '2023-08-01', 0, 's1'],
  ['e18', '邵晴', '女', 'd2', '行政专员', '2024-01-15', 0, 's1'],
];

const EDUCATION = ['本科', '大专', '硕士', '高中'];

const buildEmployees = (): IEmployee[] =>
  RAW_EMPLOYEES.map((row, index) => {
    const [id, name, gender, deptId, position, hireDate, level, shiftId] = row;
    const birthYear = 1982 + ((index * 3) % 18);
    const birthMonth = ((index * 5) % 12) + 1;
    const birthDay = ((index * 7) % 26) + 1;
    const status = hireDate >= '2023-06-01' ? 'probation' : 'active';
    return {
      id,
      code: `HS${String(index + 1).padStart(4, '0')}`,
      name,
      gender,
      phone: `13${String(500000000 + index * 137).slice(0, 9)}`,
      idCard: `3502${String(19900000 + index * 311).slice(0, 8)}${String(1000 + index).slice(0, 4)}`,
      email: `user${index + 1}@hengsheng-sec.com`,
      deptId,
      position,
      level,
      hireDate,
      status,
      contractEnd: `${2027 + (index % 3)}-${String(((index * 2) % 12) + 1).padStart(2, '0')}-28`,
      birth: `${birthYear}-${String(birthMonth).padStart(2, '0')}-${String(birthDay).padStart(2, '0')}`,
      education: EDUCATION[index % EDUCATION.length],
      emergency: `${name.slice(0, 1)}女士 139${String(600000000 + index * 219).slice(0, 9)}`,
      shiftId,
      hue: (index * 41) % 360,
    };
  });

const shiftForDay = (employee: IEmployee, date: string) => {
  const isPost = employee.deptId === 'd6' || employee.deptId === 'd7';
  if (!isPost) return employee.shiftId;
  if (employee.position === '班组长') return 's2';
  return dayNum(date) % 2 === 0 ? 's2' : 's3';
};

const buildSchedules = (employees: IEmployee[]): ISchedule[] => {
  const months = [shiftMonth(CURRENT_MONTH, -1), CURRENT_MONTH, shiftMonth(CURRENT_MONTH, 1)];
  const dates = months.flatMap((month) => monthDays(month));
  const out: ISchedule[] = [];
  const workdayMap = new Map(HOLIDAYS.map((item) => [item.date, item.kind]));

  employees.forEach((employee) => {
    dates.forEach((date) => {
      const kind = workdayMap.get(date);
      const restDay = isWeekend(date) && kind !== 'workday';
      if (restDay || kind === 'holiday') return;
      if (rand() < 0.04) return;
      out.push({
        id: `sch-${employee.id}-${date}`,
        employeeId: employee.id,
        date,
        shiftId: shiftForDay(employee, date),
        source: rand() < 0.15 ? 'manual' : 'template',
      });
    });
  });
  return out;
};

const POINT_ADDRESS: Record<string, string> = {
  d1: '恒盛大厦 18 层大堂',
  d2: '恒盛大厦 16 层前台',
  d3: '恒盛大厦东广场',
  d4: '恒盛大厦 17 层机房',
  d5: '恒盛大厦 15 层财务室',
  d6: '恒盛大厦南门岗',
  d7: '南城园区东门岗',
};

const buildPunches = (employees: IEmployee[], schedules: ISchedule[], shifts: IShift[]): IPunch[] => {
  const out: IPunch[] = [];
  const sharedDates = new Set(['2026-11-05', '2026-11-12', '2026-11-19']);
  const sources: IPunch['source'][] = ['app', 'device', 'wifi', 'app', 'device'];

  schedules.forEach((schedule, index) => {
    if (schedule.date > TODAY) return;
    const employee = employees.find((item) => item.id === schedule.employeeId);
    const shift = shifts.find((item) => item.id === schedule.shiftId);
    if (!employee || !shift) return;

    const late = rand();
    const early = rand();
    const absent = rand();
    if (absent < 0.035) return;

    const startMin = Number(shift.start.slice(0, 2)) * 60 + Number(shift.start.slice(3, 5));
    let endMin = Number(shift.end.slice(0, 2)) * 60 + Number(shift.end.slice(3, 5));
    if (endMin <= startMin) endMin += 1440;

    const lateDelta = late < 0.13 ? int(8, 42) : int(-14, 4);
    const earlyDelta = early < 0.09 ? -int(12, 55) : int(-4, 26);
    const inMin = startMin + lateDelta;
    const outMin = endMin + earlyDelta;

    const shared = (employee.id === 'e7' || employee.id === 'e9') && sharedDates.has(schedule.date);
    const device = shared ? 'DEV-SHARED-01' : `DEV-${employee.id.toUpperCase()}`;
    const dist = (index + dayNum(schedule.date)) % 29 === 0 ? int(240, 520) : int(9, 68);
    const address = POINT_ADDRESS[employee.deptId] ?? '恒盛大厦';
    const source = pick(sources);

    out.push({
      id: `pun-${employee.id}-${schedule.date}-in`,
      employeeId: employee.id,
      date: schedule.date,
      time: fmtMinute(inMin) ?? shift.start,
      source,
      device,
      address,
      distance: dist,
    });

    if (rand() < 0.055) return;

    out.push({
      id: `pun-${employee.id}-${schedule.date}-out`,
      employeeId: employee.id,
      date: schedule.date,
      time: fmtMinute(outMin) ?? shift.end,
      source,
      device,
      address,
      distance: int(9, 68),
    });
  });
  return out;
};

const step = (
  id: string,
  role: IFlowStep['role'],
  approverId: string,
  title: string,
  state: IFlowStep['state'],
  at: string | null,
  comment: string,
): IFlowStep => ({
  id,
  role,
  approverId,
  title,
  state,
  comment,
  at,
});

const buildRequests = (): IRequest[] => [
  {
    id: 'rq1',
    code: 'LV-0001',
    kind: 'leave',
    employeeId: 'e3',
    start: '2026-11-18',
    end: '2026-11-19',
    days: 2,
    hours: 0,
    leaveType: 'annual',
    reason: '回原籍探亲',
    state: 'approved',
    steps: [
      step('rq1s1', 'manager', 'e2', '直属主管审批', 'approved', '2026-11-10 09:22', '同意，注意工作交接'),
      step('rq1s2', 'hr', 'e2', '人事复核', 'approved', '2026-11-10 10:05', '年假余额充足'),
    ],
    current: 2,
    createdAt: '2026-11-10 08:40',
    patchDate: '',
    patchTime: '',
    patchWay: 'in',
  },
  {
    id: 'rq2',
    code: 'LV-0002',
    kind: 'leave',
    employeeId: 'e9',
    start: '2026-11-24',
    end: '2026-11-24',
    days: 1,
    hours: 0,
    leaveType: 'sick',
    reason: '急性肠胃炎就诊',
    state: 'approved',
    steps: [step('rq2s1', 'manager', 'e8', '直属主管审批', 'approved', '2026-11-24 08:10', '已安排替班')],
    current: 1,
    createdAt: '2026-11-24 07:55',
    patchDate: '',
    patchTime: '',
    patchWay: 'in',
  },
  {
    id: 'rq3',
    code: 'OT-0003',
    kind: 'overtime',
    employeeId: 'e7',
    start: '2026-11-20',
    end: '2026-11-20',
    days: 0,
    hours: 4,
    leaveType: null,
    reason: '园区临时封控值守',
    state: 'pending',
    steps: [step('rq3s1', 'manager', 'e6', '直属主管审批', 'pending', null, '')],
    current: 0,
    createdAt: '2026-11-20 21:10',
    patchDate: '',
    patchTime: '',
    patchWay: 'in',
  },
  {
    id: 'rq4',
    code: 'CP-0004',
    kind: 'comp',
    employeeId: 'e10',
    start: '2026-11-25',
    end: '2026-11-25',
    days: 0,
    hours: 4,
    leaveType: null,
    reason: '上月考勤加班调休',
    state: 'pending',
    steps: [
      step('rq4s1', 'manager', 'e6', '直属主管审批', 'approved', '2026-11-21 14:30', '同意调休半天'),
      step('rq4s2', 'hr', 'e2', '人事复核', 'pending', null, ''),
    ],
    current: 1,
    createdAt: '2026-11-21 13:40',
    patchDate: '',
    patchTime: '',
    patchWay: 'in',
  },
  {
    id: 'rq5',
    code: 'PT-0005',
    kind: 'patch',
    employeeId: 'e9',
    start: '2026-11-19',
    end: '2026-11-19',
    days: 0,
    hours: 0,
    leaveType: null,
    reason: '当日闸机故障未读取下班卡',
    state: 'pending',
    steps: [step('rq5s1', 'manager', 'e8', '直属主管审批', 'pending', null, '')],
    current: 0,
    createdAt: '2026-11-19 19:05',
    patchDate: '2026-11-19',
    patchTime: '08:03',
    patchWay: 'in',
  },
  {
    id: 'rq6',
    code: 'LV-0006',
    kind: 'leave',
    employeeId: 'e13',
    start: '2026-11-12',
    end: '2026-11-13',
    days: 2,
    hours: 0,
    leaveType: 'personal',
    reason: '家中老人住院陪护',
    state: 'approved',
    steps: [
      step('rq6s1', 'manager', 'e12', '直属主管审批', 'approved', '2026-11-11 09:12', '已安排远程值守'),
      step('rq6s2', 'hr', 'e2', '人事复核', 'approved', '2026-11-11 11:40', '按事假登记'),
    ],
    current: 2,
    createdAt: '2026-11-11 08:30',
    patchDate: '',
    patchTime: '',
    patchWay: 'in',
  },
  {
    id: 'rq7',
    code: 'OT-0007',
    kind: 'overtime',
    employeeId: 'e16',
    start: '2026-11-16',
    end: '2026-11-16',
    days: 0,
    hours: 3,
    leaveType: null,
    reason: '月度关账加班',
    state: 'approved',
    steps: [
      step('rq7s1', 'manager', 'e15', '直属主管审批', 'approved', '2026-11-17 09:05', '属实'),
      step('rq7s2', 'hr', 'e2', '人事复核', 'approved', '2026-11-17 10:20', '转为调休额度 3 小时'),
    ],
    current: 2,
    createdAt: '2026-11-17 08:50',
    patchDate: '',
    patchTime: '',
    patchWay: 'in',
  },
  {
    id: 'rq8',
    code: 'OUT-0008',
    kind: 'outing',
    employeeId: 'e14',
    start: '2026-11-20',
    end: '2026-11-20',
    days: 0,
    hours: 2,
    leaveType: null,
    reason: '机房现场巡检',
    state: 'approved',
    steps: [step('rq8s1', 'manager', 'e12', '直属主管审批', 'approved', '2026-11-20 10:10', '同意外出')],
    current: 1,
    createdAt: '2026-11-20 09:40',
    patchDate: '',
    patchTime: '',
    patchWay: 'in',
  },
  {
    id: 'rq9',
    code: 'LV-0009',
    kind: 'leave',
    employeeId: 'e18',
    start: '2026-11-09',
    end: '2026-11-09',
    days: 1,
    hours: 0,
    leaveType: 'annual',
    reason: '个人事务',
    state: 'cancelled',
    steps: [step('rq9s1', 'manager', 'e2', '直属主管审批', 'pending', null, '')],
    current: 0,
    createdAt: '2026-11-06 15:20',
    patchDate: '',
    patchTime: '',
    patchWay: 'in',
  },
  {
    id: 'rq10',
    code: 'PT-0010',
    kind: 'patch',
    employeeId: 'e6',
    start: '2026-10-22',
    end: '2026-10-22',
    days: 0,
    hours: 0,
    leaveType: null,
    reason: '手机故障未打卡',
    state: 'approved',
    steps: [step('rq10s1', 'manager', 'e5', '直属主管审批', 'approved', '2026-10-23 08:45', '已核实')],
    current: 1,
    createdAt: '2026-10-23 08:20',
    patchDate: '2026-10-22',
    patchTime: '08:05',
    patchWay: 'in',
  },
];

const buildBalances = (employees: IEmployee[]): IBalance[] =>
  employees.map((employee) => {
    const annualTotal = employee.level >= 2 ? 12 : employee.status === 'probation' ? 5 : 10;
    return {
      employeeId: employee.id,
      annual: annualTotal,
      annualUsed: employee.id === 'e3' ? 2 : 0,
      sick: 6,
      sickUsed: employee.id === 'e9' ? 1 : employee.id === 'e13' ? 2 : 0,
      comp: employee.id === 'e16' ? 3 : 0,
      compUsed: 0,
    };
  });

const buildLogs = (): IAuditLog[] => [
  { id: 'lg1', at: '2026-11-01 09:12', actor: '陈嘉临', role: 'admin', action: '封账', target: '2026-10 月度考勤' },
  { id: 'lg2', at: '2026-11-10 10:05', actor: '韩静', role: 'hr', action: '审批通过', target: 'LV-0001 请假单' },
  { id: 'lg3', at: '2026-11-17 10:20', actor: '韩静', role: 'hr', action: '审批通过', target: 'OT-0007 加班单' },
  {
    id: 'lg4',
    at: '2026-11-18 16:30',
    actor: '罗建平',
    role: 'manager',
    action: '调整排班',
    target: '华东驻场组 2026-11-20',
  },
  { id: 'lg5', at: '2026-11-21 14:30', actor: '赵庆', role: 'manager', action: '审批通过', target: 'CP-0004 调休单' },
];

export const createSeedState = (): IDataState => {
  const employees = buildEmployees();
  const schedules = buildSchedules(employees);
  const punches = buildPunches(employees, schedules, SHIFTS);
  const requests = buildRequests();
  const base: IDataState = {
    departments: DEPARTMENTS,
    employees,
    shifts: SHIFTS,
    holidays: HOLIDAYS,
    schedules,
    punches,
    requests,
    balances: buildBalances(employees),
    anomalies: [],
    logs: buildLogs(),
    settings: { closeDay: 3, radius: 200, aiThreshold: 70, autoPass: true },
    closedMonths: ['2026-10'],
  };
  const previous = shiftMonth(CURRENT_MONTH, -1);
  const detected = mergeAnomalies([], [...detectAnomalies(base, previous), ...detectAnomalies(base, CURRENT_MONTH)]);
  return { ...base, anomalies: detected };
};
