import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { DataContext } from '@/context/data-context';
import type { AnomalyAction, IDataApi, ILeaveAmount, INewRequest } from '@/context/data-context';
import { createSeedState } from '@/data/seed';
import { PERSONAS } from '@/data/constants';
import type {
  IAuditLog,
  IBalance,
  IDataState,
  IDept,
  IEmployee,
  IPunch,
  IRequest,
  ISettings,
  IShift,
  RoleKey,
} from '@/data/types';
import { buildMonthResults } from '@/lib/attendance';
import { detectAnomalies, mergeAnomalies } from '@/lib/anomaly';
import { buildSteps, requestCode, currentStep, balanceKeyOf } from '@/lib/workflow';
import { hasCap, scopeEmployeeIds } from '@/lib/permission';
import { store, nextId } from '@/lib/store';
import { monthDays, monthOf, toTime, toISO, weekdayOf } from '@/lib/date';

const STATE_KEY = 'state-v3';
const ROLE_KEY = 'role';

const stamp = () => {
  const d = new Date();
  return `${toISO(d)} ${toTime(d)}`;
};

interface IDataProviderProps {
  children: ReactNode;
}

export default function DataProvider({ children }: IDataProviderProps) {
  const [state, setState] = useState<IDataState>(
    () => store.get<IDataState | null>(STATE_KEY, null) ?? createSeedState(),
  );
  const [role, setRoleState] = useState<RoleKey>(() => store.get<RoleKey>(ROLE_KEY, 'admin'));

  useEffect(() => {
    store.set(STATE_KEY, state);
  }, [state]);

  const persona = state.employees.find((item) => item.id === PERSONAS[role]);
  const scopeIds = scopeEmployeeIds(state.employees, state.departments, role);
  const scopedEmployees = state.employees.filter((item) => scopeIds.includes(item.id));

  const can = (cap: string) => hasCap(role, cap);
  const isClosed = (month: string) => state.closedMonths.includes(month);

  const setRole = (next: RoleKey) => {
    setRoleState(next);
    store.set(ROLE_KEY, next);
    toast.info(
      `已切换到 ${next === 'admin' ? '系统管理员' : next === 'hr' ? '人事专员' : next === 'manager' ? '部门主管' : '普通员工'} 视角`,
    );
  };

  const makeLog = (action: string, target: string): IAuditLog => ({
    id: nextId('lg'),
    at: stamp(),
    actor: persona ? persona.name : '系统',
    role,
    action,
    target,
  });

  const saveEmployee = (employee: IEmployee) => {
    const exists = state.employees.some((item) => item.id === employee.id);
    const entry = makeLog(exists ? '更新员工档案' : '新增员工档案', `${employee.name} / ${employee.code}`);
    setState((prev) => ({
      ...prev,
      employees: exists
        ? prev.employees.map((item) => (item.id === employee.id ? employee : item))
        : [employee, ...prev.employees],
      logs: [entry, ...prev.logs],
    }));
    toast.success(exists ? '档案已保存' : '已为员工建档');
  };

  const archiveEmployee = (id: string) => {
    const target = state.employees.find((item) => item.id === id);
    if (!target) return;
    const entry = makeLog('办理离职归档', `${target.name} / ${target.code}`);
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((item) => (item.id === id ? { ...item, status: 'resigned' } : item)),
      logs: [entry, ...prev.logs],
    }));
    toast.success(`${target.name} 已办理离职归档`);
  };

  const saveDept = (dept: IDept) => {
    const exists = state.departments.some((item) => item.id === dept.id);
    const entry = makeLog(exists ? '调整组织单元' : '新增组织单元', dept.name);
    setState((prev) => ({
      ...prev,
      departments: exists
        ? prev.departments.map((item) => (item.id === dept.id ? dept : item))
        : [...prev.departments, dept],
      logs: [entry, ...prev.logs],
    }));
    toast.success(exists ? '组织信息已更新' : '组织单元已创建');
  };

  const saveShift = (shift: IShift) => {
    const exists = state.shifts.some((item) => item.id === shift.id);
    const entry = makeLog(exists ? '修改班次规则' : '新增班次规则', shift.name);
    setState((prev) => ({
      ...prev,
      shifts: exists ? prev.shifts.map((item) => (item.id === shift.id ? shift : item)) : [...prev.shifts, shift],
      logs: [entry, ...prev.logs],
    }));
    toast.success(exists ? '班次规则已更新' : '班次已创建');
  };

  const setCell = (employeeId: string, date: string, shiftId: string) => {
    if (isClosed(monthOf(date))) {
      toast.error('该月考勤已封账，排班不可再调整');
      return false;
    }
    const entry = makeLog(shiftId ? '调整排班' : '取消排班', `${employeeId} / ${date}`);
    setState((prev) => {
      const rest = prev.schedules.filter((item) => !(item.employeeId === employeeId && item.date === date));
      const nextSchedules = shiftId
        ? [...rest, { id: `sch-${employeeId}-${date}`, employeeId, date, shiftId, source: 'manual' as const }]
        : rest;
      return { ...prev, schedules: nextSchedules, logs: [entry, ...prev.logs] };
    });
    return true;
  };

  const applyTemplate = (employeeIds: string[], month: string, weekdays: number[], shiftId: string) => {
    if (isClosed(month)) {
      toast.error('该月考勤已封账，无法套用排班模板');
      return 0;
    }
    const holidayMap = new Map(state.holidays.map((item) => [item.date, item.kind]));
    const dates = monthDays(month).filter(
      (date) => weekdays.includes(weekdayOf(date)) && holidayMap.get(date) !== 'holiday',
    );
    if (dates.length === 0 || employeeIds.length === 0) return 0;
    const entry = makeLog('套用排班模板', `${month} · ${employeeIds.length} 人 · ${shiftId}`);
    setState((prev) => {
      const map = new Map(prev.schedules.map((item) => [`${item.employeeId}|${item.date}`, item]));
      employeeIds.forEach((employeeId) => {
        dates.forEach((date) => {
          map.set(`${employeeId}|${date}`, {
            id: `sch-${employeeId}-${date}`,
            employeeId,
            date,
            shiftId,
            source: 'template',
          });
        });
      });
      return { ...prev, schedules: [...map.values()], logs: [entry, ...prev.logs] };
    });
    return employeeIds.length * dates.length;
  };

  const addPunch = (punch: IPunch) => {
    const entry = makeLog('补录打卡记录', `${punch.employeeId} / ${punch.date} ${punch.time}`);
    setState((prev) => {
      const next = { ...prev, punches: [...prev.punches, punch], logs: [entry, ...prev.logs] };
      const fresh = detectAnomalies(next, monthOf(punch.date));
      return { ...next, anomalies: mergeAnomalies(next.anomalies, fresh) };
    });
    toast.success('打卡记录已补录，考勤结果已重算');
  };

  const resolveApprovers = (employeeId: string) => {
    const employee = state.employees.find((item) => item.id === employeeId);
    const dept = state.departments.find((item) => item.id === employee?.deptId);
    let leaderId = dept ? dept.leaderId : PERSONAS.admin;
    if (leaderId === employeeId) {
      const parent = state.departments.find((item) => item.id === dept?.parentId);
      leaderId = parent ? parent.leaderId : PERSONAS.admin;
    }
    return { leaderId, hrId: PERSONAS.hr, adminId: PERSONAS.admin };
  };

  const createRequest = (input: INewRequest) => {
    const code = requestCode(input.kind, state.requests.length + 1);
    const steps = buildSteps(
      { kind: input.kind, days: input.days, hours: input.hours, leaveType: input.leaveType },
      resolveApprovers(input.employeeId),
    );
    const request: IRequest = {
      id: nextId('rq'),
      code,
      kind: input.kind,
      employeeId: input.employeeId,
      start: input.start,
      end: input.end,
      days: input.days,
      hours: input.hours,
      leaveType: input.leaveType,
      reason: input.reason,
      state: 'pending',
      steps,
      current: 0,
      createdAt: stamp(),
      patchDate: input.patchDate,
      patchTime: input.patchTime,
      patchWay: input.patchWay,
    };
    const entry = makeLog('提交申请', `${code} ${input.reason}`);
    setState((prev) => ({ ...prev, requests: [request, ...prev.requests], logs: [entry, ...prev.logs] }));
    toast.success(`申请 ${code} 已提交，共 ${steps.length} 级审批`);
    return code;
  };

  const actRequest = (id: string, decision: 'approve' | 'reject', comment: string) => {
    const target = state.requests.find((item) => item.id === id);
    if (!target) return;
    const step = currentStep(target);
    if (!step) return;
    const now = stamp();
    const entry = makeLog(decision === 'approve' ? '审批通过' : '审批驳回', `${target.code} / ${step.title}`);

    setState((prev) => {
      const requests = prev.requests.map((item) => {
        if (item.id !== id) return item;
        const steps = item.steps.map((row, index) =>
          index === item.current
            ? {
                ...row,
                role,
                approverId: persona ? persona.id : row.approverId,
                state: decision === 'approve' ? ('approved' as const) : ('rejected' as const),
                comment,
                at: now,
              }
            : row,
        );
        if (decision === 'reject') return { ...item, steps, state: 'rejected' as const };
        if (item.current + 1 >= steps.length)
          return { ...item, steps, state: 'approved' as const, current: steps.length };
        return { ...item, steps, current: item.current + 1 };
      });

      const changed = requests.find((item) => item.id === id);
      let balances = prev.balances;
      let punches = prev.punches;

      if (changed && changed.state === 'approved') {
        if (changed.kind === 'leave') {
          const key = `${balanceKeyOf(changed.leaveType)}Used` as 'annualUsed' | 'sickUsed' | 'compUsed';
          const amount = key === 'compUsed' ? changed.hours : changed.days;
          balances = balances.map((row) =>
            row.employeeId === changed.employeeId ? adjustBalance(row, key, amount) : row,
          );
        }
        if (changed.kind === 'comp') {
          balances = balances.map((row) =>
            row.employeeId === changed.employeeId ? adjustBalance(row, 'compUsed', changed.hours) : row,
          );
        }
        if (changed.kind === 'overtime') {
          balances = balances.map((row) =>
            row.employeeId === changed.employeeId ? adjustBalance(row, 'comp', changed.hours) : row,
          );
        }
        if (changed.kind === 'patch' && changed.patchDate) {
          punches = [
            ...punches,
            {
              id: `pun-${changed.employeeId}-${changed.patchDate}-patch-${changed.patchTime.replace(':', '')}`,
              employeeId: changed.employeeId,
              date: changed.patchDate,
              time: changed.patchTime,
              source: 'manual',
              device: 'PATCH-REVIEW',
              address: '审批补录',
              distance: 0,
            },
          ];
        }
      }

      const next = { ...prev, requests, balances, punches, logs: [entry, ...prev.logs] };
      if (punches !== prev.punches && changed) {
        const fresh = detectAnomalies(next, monthOf(changed.patchDate || changed.start));
        return { ...next, anomalies: mergeAnomalies(next.anomalies, fresh) };
      }
      return next;
    });

    toast.success(decision === 'approve' ? '已通过当前环节' : '已驳回该申请');
  };

  const cancelRequest = (id: string) => {
    const at = stamp();
    const entry = makeLog('撤销申请', id);
    setState((prev) => ({
      ...prev,
      requests: prev.requests.map((item) =>
        item.id === id && item.state === 'pending'
          ? {
              ...item,
              state: 'cancelled' as const,
              steps: item.steps.map((row, i) => (i === item.current ? { ...row, at } : row)),
            }
          : item,
      ),
      logs: [entry, ...prev.logs],
    }));
    toast.info('申请已撤销');
  };

  const resolveAnomaly = (id: string, action: AnomalyAction, note: string) => {
    const map: Record<AnomalyAction, 'resolved' | 'appealed' | 'accepted'> = {
      resolve: 'resolved',
      appeal: 'appealed',
      accept: 'accepted',
    };
    const labels: Record<AnomalyAction, string> = { resolve: '处置异常', appeal: '转员工申诉', accept: '确认异常成立' };
    const entry = makeLog(labels[action], `${id} / ${note || '无备注'}`);
    const at = stamp();
    setState((prev) => ({
      ...prev,
      anomalies: prev.anomalies.map((item) =>
        item.id === id
          ? { ...item, state: map[action], handlerId: persona ? persona.id : null, handledAt: at, note }
          : item,
      ),
      logs: [entry, ...prev.logs],
    }));
    toast.success(`${labels[action]}已记录`);
  };

  const closeMonth = (month: string) => {
    if (isClosed(month)) {
      toast.error(`${month} 已封账`);
      return;
    }
    const entry = makeLog('月度考勤封账', month);
    setState((prev) => ({ ...prev, closedMonths: [...prev.closedMonths, month], logs: [entry, ...prev.logs] }));
    toast.success(`${month} 已封账，结果转为例行归档`);
  };

  const saveSettings = (settings: ISettings) => {
    const entry = makeLog('更新系统参数', `封账日 ${settings.closeDay} 号 / 半径 ${settings.radius} 米`);
    setState((prev) => ({ ...prev, settings, logs: [entry, ...prev.logs] }));
    toast.success('系统参数已保存');
  };

  const resetAll = () => {
    const fresh = createSeedState();
    setState(fresh);
    store.set(STATE_KEY, fresh);
    toast.info('已恢复演示数据');
  };

  const resultsFor = (month: string) => buildMonthResults(state, month, scopeIds);

  const anomaliesOf = (month: string) =>
    state.anomalies.filter((item) => monthOf(item.date) === month && scopeIds.includes(item.employeeId));

  const rerunDetection = (month: string) => {
    const fresh = detectAnomalies(state, month, scopeIds);
    setState((prev) => ({ ...prev, anomalies: mergeAnomalies(prev.anomalies, fresh) }));
    return fresh.length;
  };

  const myRequests = () => {
    const pid = persona ? persona.id : '';
    return state.requests
      .filter((item) => item.employeeId === pid)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  };

  const leaveBalanceOf = (employeeId: string): ILeaveAmount => {
    const row = state.balances.find((item) => item.employeeId === employeeId);
    if (!row) return { annual: 0, comp: 0, sick: 0, annualUsed: 0, compUsed: 0, sickUsed: 0 };
    return {
      annual: row.annual,
      comp: row.comp,
      sick: row.sick,
      annualUsed: row.annualUsed,
      compUsed: row.compUsed,
      sickUsed: row.sickUsed,
    };
  };

  const api: IDataApi = {
    state,
    role,
    setRole,
    persona,
    scopeIds,
    scopedEmployees,
    can,
    isClosed,
    saveEmployee,
    archiveEmployee,
    saveDept,
    saveShift,
    setCell,
    applyTemplate,
    addPunch,
    createRequest,
    actRequest,
    cancelRequest,
    resolveAnomaly,
    closeMonth,
    saveSettings,
    resetAll,
    resultsFor,
    anomaliesOf,
    rerunDetection,
    myRequests,
    leaveBalanceOf,
  };

  return <DataContext.Provider value={api}>{children}</DataContext.Provider>;
}

const adjustBalance = (
  row: IBalance,
  key: 'annual' | 'annualUsed' | 'sick' | 'sickUsed' | 'comp' | 'compUsed',
  amount: number,
): IBalance => {
  if (key === 'annual') return { ...row, annual: row.annual + amount };
  if (key === 'annualUsed') return { ...row, annualUsed: row.annualUsed + amount };
  if (key === 'sick') return { ...row, sick: row.sick + amount };
  if (key === 'sickUsed') return { ...row, sickUsed: row.sickUsed + amount };
  if (key === 'comp') return { ...row, comp: row.comp + amount };
  return { ...row, compUsed: row.compUsed + amount };
};
