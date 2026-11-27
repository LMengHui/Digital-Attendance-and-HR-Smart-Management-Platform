import { createContext, useContext } from 'react';
import type {
  IAnomaly,
  IDataState,
  IDept,
  IDayResult,
  IEmployee,
  IPunch,
  IRequest,
  ISettings,
  IShift,
  LeaveType,
  RequestKind,
  RoleKey,
} from '@/data/types';

export interface INewRequest {
  kind: RequestKind;
  employeeId: string;
  start: string;
  end: string;
  days: number;
  hours: number;
  leaveType: LeaveType | null;
  reason: string;
  patchDate: string;
  patchTime: string;
  patchWay: 'in' | 'out';
}

export type AnomalyAction = 'resolve' | 'appeal' | 'accept';

export interface ILeaveAmount {
  annual: number;
  comp: number;
  sick: number;
  annualUsed: number;
  compUsed: number;
  sickUsed: number;
}

export interface IDataApi {
  state: IDataState;
  role: RoleKey;
  setRole: (role: RoleKey) => void;
  persona: IEmployee | undefined;
  scopeIds: string[];
  scopedEmployees: IEmployee[];
  can: (cap: string) => boolean;
  isClosed: (month: string) => boolean;
  saveEmployee: (employee: IEmployee) => void;
  archiveEmployee: (id: string) => void;
  saveDept: (dept: IDept) => void;
  saveShift: (shift: IShift) => void;
  setCell: (employeeId: string, date: string, shiftId: string) => boolean;
  applyTemplate: (employeeIds: string[], month: string, weekdays: number[], shiftId: string) => number;
  addPunch: (punch: IPunch) => void;
  createRequest: (input: INewRequest) => string;
  actRequest: (id: string, decision: 'approve' | 'reject', comment: string) => void;
  cancelRequest: (id: string) => void;
  resolveAnomaly: (id: string, action: AnomalyAction, note: string) => void;
  closeMonth: (month: string) => void;
  saveSettings: (settings: ISettings) => void;
  resetAll: () => void;
  resultsFor: (month: string) => IDayResult[];
  anomaliesOf: (month: string) => IAnomaly[];
  rerunDetection: (month: string) => number;
  myRequests: () => IRequest[];
  leaveBalanceOf: (employeeId: string) => ILeaveAmount;
}

export const DataContext = createContext<IDataApi | null>(null);

export const useData = () => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('数据上下文未初始化');
  return ctx;
};
