import type { IFlowStep, IRequest, LeaveType, RequestKind, RoleKey } from '@/data/types';
import { nextId } from '@/lib/store';

export interface IFlowInput {
  kind: RequestKind;
  days: number;
  hours: number;
  leaveType: LeaveType | null;
}

export interface IApproverSet {
  leaderId: string;
  hrId: string;
  adminId: string;
}

const stepOf = (role: RoleKey, approverId: string, title: string): IFlowStep => ({
  id: nextId('st'),
  role,
  approverId,
  title,
  state: 'pending',
  comment: '',
  at: null,
});

export const buildSteps = (input: IFlowInput, approvers: IApproverSet): IFlowStep[] => {
  const leader = stepOf('manager', approvers.leaderId, '直属主管审批');
  const hr = stepOf('hr', approvers.hrId, '人事复核');
  const admin = stepOf('admin', approvers.adminId, '平台核准');

  if (input.kind === 'leave') {
    if (input.days <= 1) return [leader];
    if (input.days <= 3) return [leader, hr];
    return [leader, hr, admin];
  }
  if (input.kind === 'overtime') {
    if (input.hours <= 2) return [leader];
    return [leader, hr];
  }
  if (input.kind === 'comp') return [leader, hr];
  if (input.kind === 'patch') return [leader];
  if (input.hours <= 4) return [leader];
  return [leader, hr];
};

export const requestCode = (kind: RequestKind, seed: number) => {
  const map: Record<RequestKind, string> = { leave: 'LV', overtime: 'OT', comp: 'CP', patch: 'PT', outing: 'OUT' };
  return `${map[kind]}-${String(seed).padStart(4, '0')}`;
};

export const currentStep = (request: IRequest): IFlowStep | null => request.steps[request.current] ?? null;

export const stepProgress = (request: IRequest) => {
  const done = request.steps.filter((item) => item.state === 'approved').length;
  return Math.round((done / request.steps.length) * 100);
};

export const pendingForRole = (requests: IRequest[], role: RoleKey, personaId: string, employeeIds: string[]) =>
  requests.filter((item) => {
    if (item.state !== 'pending') return false;
    if (!employeeIds.includes(item.employeeId)) return false;
    const step = currentStep(item);
    if (!step) return false;
    if (role === 'admin') return true;
    return step.role === role && step.approverId === personaId;
  });

export const balanceKeyOf = (leaveType: LeaveType | null) => {
  if (leaveType === 'annual') return 'annual';
  if (leaveType === 'comp') return 'comp';
  return 'sick';
};
