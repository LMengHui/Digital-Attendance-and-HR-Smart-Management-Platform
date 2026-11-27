import { useState } from 'react';
import { Download, History, Search } from 'lucide-react';
import PageTitle from '@/components/PageTitle';
import SectionHead from '@/components/SectionHead';
import EmptyBox from '@/components/EmptyBox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useData } from '@/context/data-context';
import { ROLE_META } from '@/data/constants';
import type { RoleKey } from '@/data/types';
import { downloadCsv } from '@/lib/export';
import { TODAY } from '@/lib/date';

export default function AuditPage() {
  const { state } = useData();
  const [keyword, setKeyword] = useState('');
  const [role, setRole] = useState('all');

  const rows = state.logs.filter((item) => {
    if (role !== 'all' && item.role !== role) return false;
    if (keyword.trim() === '') return true;
    const text = keyword.trim();
    return item.action.includes(text) || item.target.includes(text) || item.actor.includes(text);
  });
  const todayLogs = state.logs.filter((item) => item.at.startsWith(TODAY));

  const exportLogs = () => {
    downloadCsv(
      `操作日志-${TODAY}.csv`,
      ['时间', '操作人', '角色', '动作', '对象'],
      rows.map((item) => [item.at, item.actor, ROLE_META[item.role].label, item.action, item.target]),
    );
  };

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title="操作日志"
        tag="AUDIT"
        desc="所有改变数据状态的动作为写入审计留痕：建档、排班、补卡、审批、异常处置、封账与参数变更均可追溯，可导出用于合规检查与责任界定。"
        actions={
          <Button variant="outline" size="sm" className="rounded-[3px] text-[12.5px]" onClick={exportLogs}>
            <Download className="mr-1 h-3.5 w-3.5" /> 导出日志
          </Button>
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
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="动作 / 对象 / 操作人"
            className="h-8 w-[220px] rounded-[3px] pl-7 text-[12.5px]"
          />
        </div>
        <Select value={role} onValueChange={setRole}>
          <SelectTrigger className="h-8 w-[130px] rounded-[3px] text-[12.5px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-[12.5px]">
              全部角色
            </SelectItem>
            {(Object.keys(ROLE_META) as RoleKey[]).map((key) => (
              <SelectItem key={key} value={key} className="text-[12.5px]">
                {ROLE_META[key].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="ml-auto font-mono text-[11.5px] text-muted-foreground">
          共 {rows.length} 条 · 今日 {todayLogs.length} 条
        </span>
      </div>

      <div className="mt-4">
        <SectionHead
          eyebrow="LOG"
          title="审计留痕"
          right={
            <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground">
              <History className="h-3 w-3" strokeWidth={1.6} />
              按时间倒序
            </span>
          }
        />
        {rows.length === 0 ? (
          <EmptyBox
            title="没有匹配的日志"
            desc="调整搜索关键词或角色筛选；新的操作在完成后会立即写入并展示在最上方。"
          />
        ) : (
          <div className="max-h-[620px] w-full overflow-x-auto overflow-y-auto border border-border bg-card">
            <table className="w-full min-w-[760px] text-[12.5px]">
              <thead className="sticky top-0 bg-muted/85 backdrop-blur">
                <tr className="border-b border-border text-left text-[11px] tracking-wider text-muted-foreground">
                  <th className="whitespace-nowrap px-3 py-2 font-normal">时间</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">操作人</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">角色</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">动作</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">对象</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-b-0 hover:bg-secondary/40">
                    <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11.5px] tabular-nums text-muted-foreground">
                      {item.at}
                    </td>
                    <td className="whitespace-nowrap px-3 py-1.5">{item.actor}</td>
                    <td className="whitespace-nowrap px-3 py-1.5 text-[11.5px]">{ROLE_META[item.role].label}</td>
                    <td className="whitespace-nowrap px-3 py-1.5 font-medium">{item.action}</td>
                    <td className="px-3 py-1.5 text-[11.5px] text-muted-foreground">
                      <span className="block max-w-[280px] truncate">{item.target}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
