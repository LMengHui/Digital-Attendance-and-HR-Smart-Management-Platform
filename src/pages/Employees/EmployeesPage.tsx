import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, Plus, Search } from 'lucide-react';
import PageTitle from '@/components/PageTitle';
import StatusTag from '@/components/StatusTag';
import EmptyBox from '@/components/EmptyBox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import EmployeeFormDialog from '@/pages/Employees/EmployeeFormDialog';
import { useData } from '@/context/data-context';
import { STATUS_META } from '@/data/constants';
import type { IEmployee } from '@/data/types';
import { downloadCsv } from '@/lib/export';
import { visibleDepts } from '@/lib/permission';

const PAGE_SIZE = 9;

const maskText = (text: string) => {
  if (text.length <= 4) return `${text.slice(0, 1)}***`;
  return `${text.slice(0, 3)}****${text.slice(-4)}`;
};

export default function EmployeesPage() {
  const { state, role, can, scopedEmployees } = useData();
  const [keyword, setKeyword] = useState('');
  const [dept, setDept] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<IEmployee | null>(null);
  const [formKey, setFormKey] = useState(0);

  const depts = visibleDepts(state.departments, role);
  const canEdit = can('employee.edit');

  const rows = scopedEmployees.filter((item) => {
    if (dept !== 'all' && item.deptId !== dept) return false;
    if (status !== 'all' && item.status !== status) return false;
    if (keyword.trim() === '') return true;
    const text = keyword.trim();
    return (
      item.name.includes(text) || item.code.includes(text) || item.phone.includes(text) || item.position.includes(text)
    );
  });

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, totalPages - 1);
  const paged = rows.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  const openCreate = () => {
    setEditing(null);
    setFormKey((prev) => prev + 1);
    setOpen(true);
  };

  const openEdit = (employee: IEmployee) => {
    setEditing(employee);
    setFormKey((prev) => prev + 1);
    setOpen(true);
  };

  const exportRoster = () => {
    downloadCsv(
      `员工花名册-${state.employees.length}人.csv`,
      ['工号', '姓名', '性别', '部门', '岗位', '职级', '手机号', '入职日期', '合同到期', '状态'],
      rows.map((item) => [
        item.code,
        item.name,
        item.gender,
        state.departments.find((dept0) => dept0.id === item.deptId)?.name ?? '—',
        item.position,
        item.level,
        item.phone,
        item.hireDate,
        item.contractEnd,
        STATUS_META[item.status].label,
      ]),
    );
  };

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title="员工档案"
        tag="HR MASTER"
        desc="人事信息数字化建档：一处维护身份、任职、合同、班次与紧急联系人，档案变更同步进入操作日志并影响排班与核算口径。"
        actions={
          <>
            <Button variant="outline" size="sm" className="rounded-[3px] text-[12.5px]" onClick={exportRoster}>
              <Download className="mr-1 h-3.5 w-3.5" /> 导出花名册
            </Button>
            {canEdit ? (
              <Button size="sm" className="rounded-[3px] text-[12.5px]" onClick={openCreate}>
                <Plus className="mr-1 h-3.5 w-3.5" /> 员工建档
              </Button>
            ) : null}
          </>
        }
      />

      <div className="mt-4 flex flex-wrap items-center gap-2 border border-border bg-card px-3 py-2.5">
        <div className="relative">
          <Search
            className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.6}
          />
          <Input
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value);
              setPage(0);
            }}
            placeholder="姓名 / 工号 / 手机号 / 岗位"
            className="h-8 w-[230px] rounded-[3px] pl-7 text-[12.5px]"
          />
        </div>
        <Select
          value={dept}
          onValueChange={(value) => {
            setDept(value);
            setPage(0);
          }}
        >
          <SelectTrigger className="h-8 w-[150px] rounded-[3px] text-[12.5px]">
            <SelectValue placeholder="全部部门" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-[12.5px]">
              全部部门
            </SelectItem>
            {depts.map((item) => (
              <SelectItem key={item.id} value={item.id} className="text-[12.5px]">
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value);
            setPage(0);
          }}
        >
          <SelectTrigger className="h-8 w-[120px] rounded-[3px] text-[12.5px]">
            <SelectValue placeholder="全部状态" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-[12.5px]">
              全部状态
            </SelectItem>
            <SelectItem value="active" className="text-[12.5px]">
              在职
            </SelectItem>
            <SelectItem value="probation" className="text-[12.5px]">
              试用期
            </SelectItem>
            <SelectItem value="resigned" className="text-[12.5px]">
              已离职
            </SelectItem>
          </SelectContent>
        </Select>
        <span className="ml-auto font-mono text-[11.5px] text-muted-foreground">
          命中 {rows.length} 人 · 第 {current + 1}/{totalPages} 页
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="mt-4">
          <EmptyBox title="没有符合条件的档案" desc="调整筛选条件，或由人事专员为尚未建档的员工补录身份与任职信息。" />
        </div>
      ) : (
        <>
          <div className="mt-4 w-full overflow-x-auto border border-border bg-card">
            <table className="w-full min-w-[980px] text-[12.5px]">
              <thead>
                <tr className="border-b border-border bg-muted/60 text-left text-[11px] tracking-wider text-muted-foreground">
                  <th className="whitespace-nowrap px-3 py-2 font-normal">工号</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">姓名</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">部门</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">岗位</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">联系方式</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">入职日期</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">合同到期</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">状态</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">操作</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-b-0 hover:bg-secondary/40">
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[11.5px] text-muted-foreground">
                      {item.code}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-medium text-white"
                          style={{ background: `hsl(${item.hue} 26% 38%)` }}
                        >
                          {item.name.slice(0, 1)}
                        </span>
                        <span className="font-medium">{item.name}</span>
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      {state.departments.find((dept0) => dept0.id === item.deptId)?.name ?? '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{item.position}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[11.5px]">
                      {canEdit ? item.phone : maskText(item.phone)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[11.5px] tabular-nums">
                      {item.hireDate}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[11.5px] tabular-nums">
                      {item.contractEnd}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <StatusTag label={STATUS_META[item.status].label} tone={STATUS_META[item.status].tone} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <span className="flex items-center gap-1.5">
                        <Link
                          to={`/employees/${item.id}`}
                          className="inline-flex items-center gap-1 rounded-[2px] border border-border px-1.5 py-[2px] text-[11.5px] hover:bg-secondary"
                        >
                          <Eye className="h-3 w-3" strokeWidth={1.6} /> 档案
                        </Link>
                        {canEdit ? (
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="inline-flex items-center rounded-[2px] border border-border px-1.5 py-[2px] text-[11.5px] hover:bg-secondary"
                          >
                            编辑
                          </button>
                        ) : null}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-7 rounded-[3px] text-[12px]"
              onClick={() => setPage(Math.max(0, current - 1))}
              disabled={current === 0}
            >
              上一页
            </Button>
            <span className="font-mono text-[11.5px] text-muted-foreground">
              {current + 1} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-7 rounded-[3px] text-[12px]"
              onClick={() => setPage(Math.min(totalPages - 1, current + 1))}
              disabled={current >= totalPages - 1}
            >
              下一页
            </Button>
          </div>
        </>
      )}

      <EmployeeFormDialog key={formKey} open={open} onOpenChange={setOpen} initial={editing} />
    </div>
  );
}
