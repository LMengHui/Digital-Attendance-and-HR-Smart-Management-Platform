import { CAPABILITIES, PERSONAS } from '@/data/constants';
import type { IDept, IEmployee, RoleKey } from '@/data/types';

export const hasCap = (role: RoleKey, cap: string) => CAPABILITIES[role].includes(cap);

export const personaOf = (role: RoleKey) => PERSONAS[role];

export const descendentDepts = (departments: IDept[], rootId: string): string[] => {
  const out = [rootId];
  let guard = 0;
  while (guard < 6) {
    guard += 1;
    const found = departments.filter(
      (item) => item.parentId !== null && out.includes(item.parentId) && !out.includes(item.id),
    );
    if (found.length === 0) break;
    found.forEach((item) => out.push(item.id));
  }
  return out;
};

export const scopeEmployeeIds = (employees: IEmployee[], departments: IDept[], role: RoleKey): string[] => {
  const persona = personaOf(role);
  if (role === 'admin' || role === 'hr') return employees.map((item) => item.id);
  if (role === 'manager') {
    const roots = departments.filter((item) => item.leaderId === persona).map((item) => item.id);
    const ids = roots.flatMap((root) => descendentDepts(departments, root));
    return employees.filter((item) => ids.includes(item.deptId)).map((item) => item.id);
  }
  return employees.filter((item) => item.id === persona).map((item) => item.id);
};

export const visibleDepts = (departments: IDept[], role: RoleKey) => {
  if (role === 'admin' || role === 'hr') return departments;
  if (role === 'manager') {
    const roots = departments.filter((item) => item.leaderId === personaOf(role)).map((item) => item.id);
    if (roots.length === 0) return [];
    const ids = roots.flatMap((root) => descendentDepts(departments, root));
    return departments.filter((item) => ids.includes(item.id));
  }
  return [];
};

export const approvalTip = (role: RoleKey) => {
  if (role === 'admin') return '当前为该平台最高权限，可代审任意环节';
  if (role === 'hr') return '仅可复核已由主管审批通过的单据';
  if (role === 'manager') return '仅可审批本部门成员的申请';
  return '普通员工不具备审批权限，可在我的申请中查看进度';
};
