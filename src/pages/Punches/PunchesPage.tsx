import { useState } from 'react';
import { Download, MapPinOff, Plus, ScanLine, Search } from 'lucide-react';
import PageTitle from '@/components/PageTitle';
import SectionHead from '@/components/SectionHead';
import StatCard from '@/components/StatCard';
import StatusTag from '@/components/StatusTag';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useData } from '@/context/data-context';
import { SOURCE_META } from '@/data/constants';
import type { PunchSource } from '@/data/types';
import { downloadCsv } from '@/lib/export';
import { TODAY, toTime } from '@/lib/date';
import { nextId } from '@/lib/store';

const PAGE_SIZE = 14;

export default function PunchesPage() {
  const { state, can, addPunch, scopedEmployees } = useData();
  const [date, setDate] = useState(TODAY);
  const [keyword, setKeyword] = useState('');
  const [source, setSource] = useState('all');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    employeeId: state.employees[0]?.id ?? '',
    date: TODAY,
    time: toTime(new Date()),
    address: '人工补录 · 主管确认',
    distance: 0,
  });

  const ids = scopedEmployees.map((item) => item.id);
  const rows = state.punches
    .filter((item) => ids.includes(item.employeeId))
    .filter((item) => (date === '' ? true : item.date === date))
    .filter((item) => (source === 'all' ? true : item.source === source))
    .filter((item) => {
      if (keyword.trim() === '') return true;
      const employee = state.employees.find((emp) => emp.id === item.employeeId);
      const text = keyword.trim();
      return employee ? employee.name.includes(text) || employee.code.includes(text) : false;
    })
    .sort((a, b) => (a.date === b.date ? (a.time < b.time ? 1 : -1) : a.date < b.date ? 1 : -1));

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, totalPages - 1);
  const paged = rows.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);
  const todayRows = state.punches.filter((item) => item.date === TODAY && ids.includes(item.employeeId));
  const overRadius = rows.filter((item) => item.distance > state.settings.radius);
  const manualRows = rows.filter((item) => item.source === 'manual');

  const exportRows = () => {
    downloadCsv(
      `打卡流水-${date || '全部'}.csv`,
      ['日期', '时间', '员工', '来源', '设备', '地址', '距离(米)'],
      rows.map((item) => [
        item.date,
        item.time,
        state.employees.find((emp) => emp.id === item.employeeId)?.name ?? '—',
        SOURCE_META[item.source].label,
        item.device,
        item.address,
        item.distance,
      ]),
    );
  };

  const submit = () => {
    addPunch({
      id: nextId('pun'),
      employeeId: form.employeeId,
      date: form.date,
      time: form.time,
      source: 'manual',
      device: 'MANUAL-ENTRY',
      address: form.address,
      distance: Number(form.distance) || 0,
    });
    setOpen(false);
  };

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title="打卡流水"
        tag="PUNCH LOG"
        desc="集中查看打卡流水及人工补录记录。当前版本使用演示数据，设备编号和定位距离用于展示异常规则的判断过程，并不代表已接入真实考勤设备或定位服务。"
        actions={
          <>
            <Button variant="outline" size="sm" className="rounded-[3px] text-[12.5px]" onClick={exportRows}>
              <Download className="mr-1 h-3.5 w-3.5" /> 导出流水
            </Button>
            {can('punch.create') ? (
              <Button size="sm" className="rounded-[3px] text-[12.5px]" onClick={() => setOpen(true)}>
                <Plus className="mr-1 h-3.5 w-3.5" /> 补录打卡
              </Button>
            ) : null}
          </>
        }
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="今日流水"
          value={todayRows.length}
          unit="条"
          hint={`涉及 ${new Set(todayRows.map((item) => item.employeeId)).size} 名员工`}
          accent
        />
        <StatCard
          label="当前筛选"
          value={rows.length}
          unit="条"
          hint={`${date || '全部日期'} · ${source === 'all' ? '全部来源' : SOURCE_META[source as PunchSource].label}`}
        />
        <StatCard label="超出半径" value={overRadius.length} unit="条" hint={`允许半径 ${state.settings.radius} 米`} />
        <StatCard label="人工补录" value={manualRows.length} unit="条" hint="补录须经审批流程留痕" />
      </div>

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
            placeholder="员工姓名 / 工号"
            className="h-8 w-[200px] rounded-[3px] pl-7 text-[12.5px]"
          />
        </div>
        <Input
          type="date"
          value={date}
          onChange={(event) => {
            setDate(event.target.value);
            setPage(0);
          }}
          className="h-8 w-[150px] rounded-[3px] font-mono text-[12px]"
        />
        <Button
          variant="outline"
          size="sm"
          className="h-8 rounded-[3px] text-[12px]"
          onClick={() => {
            setDate('');
            setPage(0);
          }}
        >
          全部日期
        </Button>
        <Select
          value={source}
          onValueChange={(value) => {
            setSource(value);
            setPage(0);
          }}
        >
          <SelectTrigger className="h-8 w-[130px] rounded-[3px] text-[12.5px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-[12.5px]">
              全部来源
            </SelectItem>
            {(Object.keys(SOURCE_META) as PunchSource[]).map((key) => (
              <SelectItem key={key} value={key} className="text-[12.5px]">
                {SOURCE_META[key].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="ml-auto font-mono text-[11.5px] text-muted-foreground">
          {current + 1} / {totalPages}
        </span>
      </div>

      <div className="mt-4">
        <SectionHead
          eyebrow="LOG"
          title="流水明细"
          right={
            <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground">
              <ScanLine className="h-3 w-3" strokeWidth={1.6} />
              按时间倒序
            </span>
          }
        />
        <div className="w-full overflow-x-auto border border-border bg-card">
          <table className="w-full min-w-[920px] text-[12.5px]">
            <thead>
              <tr className="border-b border-border bg-muted/60 text-left text-[11px] tracking-wider text-muted-foreground">
                <th className="whitespace-nowrap px-3 py-2 font-normal">日期</th>
                <th className="whitespace-nowrap px-3 py-2 font-normal">时间</th>
                <th className="whitespace-nowrap px-3 py-2 font-normal">员工</th>
                <th className="whitespace-nowrap px-3 py-2 font-normal">来源</th>
                <th className="whitespace-nowrap px-3 py-2 font-normal">设备指纹</th>
                <th className="whitespace-nowrap px-3 py-2 font-normal">打卡地址</th>
                <th className="whitespace-nowrap px-3 py-2 font-normal">距离</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((item) => {
                const employee = state.employees.find((emp) => emp.id === item.employeeId);
                const outlier = item.distance > state.settings.radius;
                return (
                  <tr
                    key={item.id}
                    className={`border-b border-border last:border-b-0 ${outlier ? 'bg-[#fdf6f2]' : ''}`}
                  >
                    <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11.5px] tabular-nums">{item.date}</td>
                    <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11.5px] tabular-nums">{item.time}</td>
                    <td className="whitespace-nowrap px-3 py-1.5">
                      <span className="truncate block max-w-[200px]">
                        {employee
                          ? `${employee.name} · ${state.departments.find((d) => d.id === employee.deptId)?.name ?? ''}`
                          : '—'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-1.5">
                      <StatusTag label={SOURCE_META[item.source].label} tone={SOURCE_META[item.source].tone} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
                      {item.device}
                    </td>
                    <td className="whitespace-nowrap px-3 py-1.5">
                      <span className="inline-flex max-w-[220px] items-center gap-1 truncate text-[11.5px]">
                        {outlier ? <MapPinOff className="h-3 w-3 shrink-0 text-[#b03a2e]" strokeWidth={1.6} /> : null}
                        <span className="truncate block max-w-[200px]">{item.address}</span>
                      </span>
                    </td>
                    <td
                      className={`whitespace-nowrap px-3 py-1.5 font-mono text-[11.5px] tabular-nums ${outlier ? 'text-[#b03a2e]' : 'text-muted-foreground'}`}
                    >
                      {item.distance} m
                    </td>
                  </tr>
                );
              })}
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-[12px] text-muted-foreground">
                    该条件下没有打卡流水
                  </td>
                </tr>
              ) : null}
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
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[440px] rounded-[4px]">
          <DialogHeader>
            <DialogTitle className="text-[15px]">补录打卡记录</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 py-1">
            <div className="col-span-2">
              <Label className="text-[12px]">员工</Label>
              <Select value={form.employeeId} onValueChange={(value) => setForm({ ...form, employeeId: value })}>
                <SelectTrigger className="mt-1 h-8 rounded-[3px] text-[12.5px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {scopedEmployees
                    .filter((item) => item.status !== 'resigned')
                    .map((item) => (
                      <SelectItem key={item.id} value={item.id} className="text-[12.5px]">
                        {item.name} · {item.code}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[12px]">日期</Label>
              <Input
                type="date"
                value={form.date}
                onChange={(event) => setForm({ ...form, date: event.target.value })}
                className="mt-1 h-8 rounded-[3px] font-mono text-[12px]"
              />
            </div>
            <div>
              <Label className="text-[12px]">时间</Label>
              <Input
                type="time"
                value={form.time}
                onChange={(event) => setForm({ ...form, time: event.target.value })}
                className="mt-1 h-8 rounded-[3px] font-mono text-[12px]"
              />
            </div>
            <div className="col-span-2">
              <Label className="text-[12px]">补录依据</Label>
              <Input
                value={form.address}
                onChange={(event) => setForm({ ...form, address: event.target.value })}
                className="mt-1 h-8 rounded-[3px] text-[12.5px]"
              />
            </div>
            <div className="col-span-2">
              <Label className="text-[12px]">定位距离（米）</Label>
              <Input
                type="number"
                value={form.distance}
                onChange={(event) => setForm({ ...form, distance: Number(event.target.value) })}
                className="mt-1 h-8 rounded-[3px] font-mono text-[12.5px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" className="rounded-[3px] text-[12.5px]" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button size="sm" className="rounded-[3px] text-[12.5px]" onClick={submit}>
              确认补录
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
