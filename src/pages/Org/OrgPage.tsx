import { useState } from 'react';
import { Building2, ChevronRight, Plus, UserCog } from 'lucide-react';
import PageTitle from '@/components/PageTitle';
import SectionHead from '@/components/SectionHead';
import StatusTag from '@/components/StatusTag';
import EmptyBox from '@/components/EmptyBox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useData } from '@/context/data-context';
import { STATUS_META } from '@/data/constants';
import type { IDept } from '@/data/types';
import { visibleDepts } from '@/lib/permission';
import { nextId } from '@/lib/store';

interface IFlatDept {
  dept: IDept;
  depth: number;
}

const flatten = (depts: IDept[], parentId: string | null, depth: number): IFlatDept[] =>
  depts
    .filter((item) => item.parentId === parentId)
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .flatMap((item) => [{ dept: item, depth }, ...flatten(depts, item.id, depth + 1)]);

export default function OrgPage() {
  const { state, role, can, saveDept, scopedEmployees } = useData();
  const depts = visibleDepts(state.departments, role);
  const flat = flatten(
    depts.filter((item) => item.parentId === null || depts.some((d) => d.id === item.parentId)),
    null,
    0,
  );
  const [selected, setSelected] = useState<string>(() => (depts.length > 0 ? depts[0].id : ''));
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', point: '', leaderId: 'e1', headcount: 6 });

  const active = flat.find((item) => item.dept.id === selected) ?? null;
  const members = active ? scopedEmployees.filter((item) => item.deptId === active.dept.id) : [];
  const leader = active ? state.employees.find((item) => item.id === active.dept.leaderId) : undefined;

  const submit = () => {
    if (!active || form.name.trim() === '') return;
    saveDept({
      id: nextId('d'),
      name: form.name.trim(),
      parentId: active.dept.id,
      leaderId: form.leaderId,
      point: form.point.trim() || active.dept.point,
      headcount: Number(form.headcount) || 0,
    });
    setOpen(false);
    setForm({ name: '', point: '', leaderId: 'e1', headcount: 6 });
  };

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title="组织架构"
        tag="ORG TREE"
        desc="组织单元支撑「部门 — 项目点 — 班组」三级结构，员工的归属决定排班口径、数据权限与报表汇总。点击左侧单元查看编制与在册人员。"
        actions={
          can('org.edit') && active ? (
            <Button size="sm" className="rounded-[3px] text-[12.5px]" onClick={() => setOpen(true)}>
              <Plus className="mr-1 h-3.5 w-3.5" /> 新增下级单元
            </Button>
          ) : null
        }
      />

      {depts.length === 0 ? (
        <div className="mt-6">
          <EmptyBox
            title="当前视角不可见组织架构"
            desc="普通员工仅能查看本人档案与考勤记录，组织树由管理员或人事专员维护。"
          />
        </div>
      ) : (
        <div className="mt-5 grid gap-5 xl:grid-cols-[300px_1fr]">
          <div>
            <SectionHead
              eyebrow="TREE"
              title="组织单元"
              right={<span className="font-mono text-[10.5px] text-muted-foreground">{flat.length} 个单元</span>}
            />
            <div className="border border-border bg-card">
              {flat.map(({ dept, depth }) => {
                const isActive = dept.id === selected;
                const count = scopedEmployees.filter(
                  (item) => item.deptId === dept.id && item.status !== 'resigned',
                ).length;
                return (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => setSelected(dept.id)}
                    className={`flex w-full items-center justify-between gap-2 border-b border-border px-3 py-2.5 text-left last:border-b-0 ${isActive ? 'bg-secondary' : 'hover:bg-secondary/50'}`}
                  >
                    <span className="flex min-w-0 items-center gap-2" style={{ paddingLeft: depth * 14 }}>
                      {depth > 0 ? (
                        <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" strokeWidth={1.6} />
                      ) : (
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={1.6} />
                      )}
                      <span className={`truncate text-[12.5px] ${isActive ? 'font-medium text-primary' : ''}`}>
                        {dept.name}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                      {count}/{dept.headcount}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {active ? (
            <div>
              <SectionHead
                eyebrow="DETAIL"
                title={`${active.dept.name} · 编制与在册`}
                right={<span className="font-mono text-[10.5px] text-muted-foreground">{active.dept.point}</span>}
              />
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="border border-border bg-card px-3.5 py-3">
                  <div className="text-[11px] text-muted-foreground">编制人数</div>
                  <div className="mt-1 font-mono text-[20px] font-semibold tabular-nums">{active.dept.headcount}</div>
                </div>
                <div className="border border-border bg-card px-3.5 py-3">
                  <div className="text-[11px] text-muted-foreground">在册人数</div>
                  <div className="mt-1 font-mono text-[20px] font-semibold tabular-nums">
                    {members.filter((item) => item.status !== 'resigned').length}
                  </div>
                </div>
                <div className="border border-border bg-card px-3.5 py-3">
                  <div className="text-[11px] text-muted-foreground">编制缺口</div>
                  <div
                    className={`mt-1 font-mono text-[20px] font-semibold tabular-nums ${active.dept.headcount - members.length > 0 ? 'text-[#b4531f]' : 'text-[#2e6b4f]'}`}
                  >
                    {Math.max(0, active.dept.headcount - members.filter((item) => item.status !== 'resigned').length)}
                  </div>
                </div>
                <div className="border border-border bg-card px-3.5 py-3">
                  <div className="text-[11px] text-muted-foreground">负责人</div>
                  <div className="mt-1 flex items-center gap-1.5 text-[13px] font-medium">
                    <UserCog className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.6} />
                    {leader ? leader.name : '待指派'}
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <SectionHead
                  eyebrow="ROSTER"
                  title="单元在册人员"
                  right={<span className="font-mono text-[10.5px] text-muted-foreground">班次随岗位配置</span>}
                />
                <div className="w-full overflow-x-auto border border-border bg-card">
                  <table className="w-full min-w-[620px] text-[12.5px]">
                    <thead>
                      <tr className="border-b border-border bg-muted/60 text-left text-[11px] tracking-wider text-muted-foreground">
                        <th className="whitespace-nowrap px-3 py-2 font-normal">工号</th>
                        <th className="whitespace-nowrap px-3 py-2 font-normal">姓名</th>
                        <th className="whitespace-nowrap px-3 py-2 font-normal">岗位</th>
                        <th className="whitespace-nowrap px-3 py-2 font-normal">默认班次</th>
                        <th className="whitespace-nowrap px-3 py-2 font-normal">入职日期</th>
                        <th className="whitespace-nowrap px-3 py-2 font-normal">状态</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((item) => (
                        <tr key={item.id} className="border-b border-border last:border-b-0">
                          <td className="whitespace-nowrap px-3 py-2 font-mono text-[11.5px] text-muted-foreground">
                            {item.code}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 font-medium">{item.name}</td>
                          <td className="whitespace-nowrap px-3 py-2">{item.position}</td>
                          <td className="whitespace-nowrap px-3 py-2">
                            {state.shifts.find((shift) => shift.id === item.shiftId)?.name ?? '—'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 font-mono text-[11.5px] tabular-nums">
                            {item.hireDate}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2">
                            <StatusTag label={STATUS_META[item.status].label} tone={STATUS_META[item.status].tone} />
                          </td>
                        </tr>
                      ))}
                      {members.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-3 py-8 text-center text-[12px] text-muted-foreground">
                            该单元暂无在册人员
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[440px] rounded-[4px]">
          <DialogHeader>
            <DialogTitle className="text-[15px]">在「{active?.dept.name ?? ''}」下新增组织单元</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div>
              <Label className="text-[12px]">单元名称</Label>
              <Input
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="如：西南驻场组"
                className="mt-1 h-8 rounded-[3px] text-[12.5px]"
              />
            </div>
            <div>
              <Label className="text-[12px]">驻地 / 点位</Label>
              <Input
                value={form.point}
                onChange={(event) => setForm({ ...form, point: event.target.value })}
                placeholder="如：城西园区 · 北门岗"
                className="mt-1 h-8 rounded-[3px] text-[12.5px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[12px]">负责人</Label>
                <Select value={form.leaderId} onValueChange={(value) => setForm({ ...form, leaderId: value })}>
                  <SelectTrigger className="mt-1 h-8 rounded-[3px] text-[12.5px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {state.employees
                      .filter((item) => item.status !== 'resigned')
                      .slice(0, 12)
                      .map((item) => (
                        <SelectItem key={item.id} value={item.id} className="text-[12.5px]">
                          {item.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-[12px]">编制人数</Label>
                <Input
                  type="number"
                  value={form.headcount}
                  onChange={(event) => setForm({ ...form, headcount: Number(event.target.value) })}
                  className="mt-1 h-8 rounded-[3px] text-[12.5px]"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" className="rounded-[3px] text-[12.5px]" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button
              size="sm"
              className="rounded-[3px] text-[12.5px]"
              onClick={submit}
              disabled={form.name.trim() === ''}
            >
              创建单元
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
