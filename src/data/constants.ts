import {
  LayoutDashboard,
  Network,
  Users,
  Clock3,
  CalendarDays,
  ScanLine,
  Calculator,
  TriangleAlert,
  FileText,
  ShieldCheck,
  History,
  Settings2,
  ClipboardCheck,
} from 'lucide-react';
import type {
  AnomalyKind,
  AnomalyLevel,
  DayMark,
  EmployeeStatus,
  LeaveType,
  PunchSource,
  RequestKind,
  RequestState,
  RoleKey,
  ShiftKind,
} from '@/data/types';

export type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'mute';

export const TONE_CLASS: Record<Tone, string> = {
  ok: 'text-[#2e6b4f] bg-[#e8f0ea] border-[#c6d8cc]',
  warn: 'text-[#b4531f] bg-[#fbf0e8] border-[#eed3bf]',
  bad: 'text-[#b03a2e] bg-[#fbeceb] border-[#efc9c5]',
  info: 'text-[#3e6e8e] bg-[#eaf0f5] border-[#c9d8e3]',
  mute: 'text-[#6e7268] bg-[#f0eee7] border-[#dedbd0]',
};

export const ROLE_META: Record<RoleKey, { label: string; scope: string; desc: string }> = {
  admin: { label: '系统管理员', scope: '全公司数据', desc: '组织、权限、封账与全局配置' },
  hr: { label: '人事专员', scope: '全公司数据', desc: '档案、规则、核算与报表' },
  manager: { label: '部门主管', scope: '本部门及下级', desc: '排班、审批与异常处置' },
  employee: { label: '普通员工', scope: '仅本人数据', desc: '打卡、申请与个人考勤' },
};

export interface INavItem {
  path: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

export interface INavGroup {
  title: string;
  items: INavItem[];
}

export const NAV_GROUPS: INavGroup[] = [
  { title: '概览', items: [{ path: '/', label: '工作台', icon: LayoutDashboard, end: true }] },
  {
    title: '组织人事',
    items: [
      { path: '/org', label: '组织架构', icon: Network },
      { path: '/employees', label: '员工档案', icon: Users },
    ],
  },
  {
    title: '考勤规则',
    items: [
      { path: '/shifts', label: '班次与规则', icon: Clock3 },
      { path: '/schedule', label: '排班管理', icon: CalendarDays },
    ],
  },
  {
    title: '考勤执行',
    items: [
      { path: '/punches', label: '打卡流水', icon: ScanLine },
      { path: '/settlement', label: '考勤结算', icon: Calculator },
      { path: '/anomalies', label: '异常工作台', icon: TriangleAlert },
    ],
  },
  {
    title: '流程审批',
    items: [
      { path: '/requests', label: '我的申请', icon: FileText },
      { path: '/approvals', label: '审批中心', icon: ClipboardCheck },
    ],
  },
  { title: '数据分析', items: [{ path: '/reports', label: '考勤报表', icon: History }] },
  {
    title: '系统管理',
    items: [
      { path: '/roles', label: '角色权限', icon: ShieldCheck },
      { path: '/audit', label: '操作日志', icon: History },
      { path: '/settings', label: '系统设置', icon: Settings2 },
    ],
  },
];

export const PERSONAS: Record<RoleKey, string> = {
  admin: 'e1',
  hr: 'e2',
  manager: 'e5',
  employee: 'e9',
};

export const CAPABILITIES: Record<RoleKey, string[]> = {
  admin: [
    'org.edit',
    'employee.edit',
    'shift.edit',
    'schedule.edit',
    'punch.create',
    'request.create',
    'request.approve',
    'anomaly.handle',
    'month.close',
    'role.edit',
    'settings.edit',
  ],
  hr: [
    'org.edit',
    'employee.edit',
    'shift.edit',
    'schedule.edit',
    'punch.create',
    'request.create',
    'request.approve',
    'anomaly.handle',
    'month.close',
    'settings.edit',
  ],
  manager: ['schedule.edit', 'punch.create', 'request.create', 'request.approve', 'anomaly.handle'],
  employee: ['request.create'],
};

export const MARK_META: Record<DayMark, { label: string; tone: Tone }> = {
  normal: { label: '正常', tone: 'ok' },
  late: { label: '迟到', tone: 'warn' },
  early: { label: '早退', tone: 'warn' },
  late_early: { label: '迟到早退', tone: 'warn' },
  absent: { label: '旷工', tone: 'bad' },
  missing: { label: '缺卡', tone: 'bad' },
  leave: { label: '请假', tone: 'info' },
  rest: { label: '休息', tone: 'mute' },
  holiday: { label: '节假日', tone: 'mute' },
  overtime: { label: '加班', tone: 'info' },
};

export const SHIFT_KIND_META: Record<ShiftKind, { label: string; note: string }> = {
  fixed: { label: '固定班', note: '每日起止时间一致' },
  multi: { label: '多段班', note: '含分段休息时间' },
  cross: { label: '跨天班', note: '下班时间落在次日' },
  flex: { label: '弹性班', note: '按总工时核算' },
};

export const ANOMALY_KIND_META: Record<AnomalyKind, { label: string; tone: Tone }> = {
  missing: { label: '缺卡', tone: 'bad' },
  late: { label: '迟到', tone: 'warn' },
  early: { label: '早退', tone: 'warn' },
  absent: { label: '旷工', tone: 'bad' },
  fake: { label: '疑似代打卡', tone: 'bad' },
  overwork: { label: '加班超限', tone: 'warn' },
  fatigue: { label: '连续出勤', tone: 'warn' },
};

export const LEVEL_META: Record<AnomalyLevel, { label: string; tone: Tone; ring: string }> = {
  low: { label: '低风险', tone: 'mute', ring: '#7e8c7a' },
  mid: { label: '中风险', tone: 'warn', ring: '#b4531f' },
  high: { label: '高风险', tone: 'bad', ring: '#b03a2e' },
};

export const REQUEST_KIND_META: Record<RequestKind, { label: string; tone: Tone }> = {
  leave: { label: '请假', tone: 'info' },
  overtime: { label: '加班', tone: 'warn' },
  comp: { label: '调休', tone: 'ok' },
  patch: { label: '补卡', tone: 'mute' },
  outing: { label: '外出', tone: 'info' },
};

export const REQUEST_STATE_META: Record<RequestState, { label: string; tone: Tone }> = {
  pending: { label: '审批中', tone: 'warn' },
  approved: { label: '已通过', tone: 'ok' },
  rejected: { label: '已驳回', tone: 'bad' },
  cancelled: { label: '已撤销', tone: 'mute' },
};

export const LEAVE_META: Record<LeaveType, { label: string; balanceKey: 'annual' | 'sick' | 'comp' }> = {
  annual: { label: '年假', balanceKey: 'annual' },
  sick: { label: '病假', balanceKey: 'sick' },
  personal: { label: '事假', balanceKey: 'sick' },
  comp: { label: '调休', balanceKey: 'comp' },
};

export const SOURCE_META: Record<PunchSource, { label: string; tone: Tone }> = {
  app: { label: '移动打卡', tone: 'ok' },
  device: { label: '考勤机', tone: 'info' },
  wifi: { label: '围栏打卡', tone: 'info' },
  manual: { label: '人工补录', tone: 'warn' },
};

export const STATUS_META: Record<EmployeeStatus, { label: string; tone: Tone }> = {
  active: { label: '在职', tone: 'ok' },
  probation: { label: '试用期', tone: 'warn' },
  resigned: { label: '已离职', tone: 'mute' },
};

export const CHART_COLORS = ['#1f5f52', '#b4531f', '#7e8c7a', '#c8b79b', '#3e6e8e'];

export const SUGGESTION_META: Record<'pass' | 'reject' | 'manual', { label: string; tone: Tone }> = {
  pass: { label: '建议自动通过', tone: 'ok' },
  reject: { label: '建议转人工核验', tone: 'warn' },
  manual: { label: '建议人工介入', tone: 'bad' },
};
