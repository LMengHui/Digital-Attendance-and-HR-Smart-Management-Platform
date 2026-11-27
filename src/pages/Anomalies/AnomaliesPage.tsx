import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import PageTitle from '@/components/PageTitle';
import SectionHead from '@/components/SectionHead';
import StatCard from '@/components/StatCard';
import StatusTag from '@/components/StatusTag';
import EmptyBox from '@/components/EmptyBox';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useData } from '@/context/data-context';
import type { AnomalyAction } from '@/context/data-context';
import { ANOMALY_KIND_META, LEVEL_META, SUGGESTION_META, CHART_COLORS } from '@/data/constants';
import type { AnomalyKind, IAnomaly } from '@/data/types';
import { CURRENT_MONTH, dateLabel, monthLabel } from '@/lib/date';
import { anomalyBreakdown } from '@/lib/report';

export default function AnomaliesPage() {
  const { state, can, anomaliesOf, rerunDetection, resolveAnomaly, scopedEmployees } = useData();
  const [month, setMonth] = useState(CURRENT_MONTH);
  const [level, setLevel] = useState('all');
  const [kind, setKind] = useState('all');
  const [status, setStatus] = useState('pending');
  const [target, setTarget] = useState<IAnomaly | null>(null);
  const [note, setNote] = useState('');

  const all = anomaliesOf(month);
  const rows = all.filter((item) => {
    if (level !== 'all' && item.level !== level) return false;
    if (kind !== 'all' && item.kind !== kind) return false;
    if (status !== 'all' && item.state !== status) return false;
    return true;
  });
  const breakdown = anomalyBreakdown(rows).map((item, index) => ({
    name: ANOMALY_KIND_META[item.kind as AnomalyKind].label,
    count: item.count,
    color: CHART_COLORS[index % CHART_COLORS.length],
  }));
  const employeeOf = (id: string) => state.employees.find((item) => item.id === id);
  const months = [...new Set(state.anomalies.map((item) => item.date.slice(0, 7)))].sort((a, b) => (a < b ? 1 : -1));

  const act = (action: AnomalyAction) => {
    if (!target) return;
    resolveAnomaly(target.id, action, note);
    setTarget(null);
    setNote('');
  };

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title="异常工作台"
        tag="规则识别"
        desc="系统按班次、打卡记录、定位距离和月度工时规则生成异常清单，并给出风险分级与处置建议。设备和定位信息为演示数据，识别结果需要结合实际记录复核。"
        actions={
          <>
        <Button
              variant="outline"
              size="sm"
              className="rounded-[3px] text-[12.5px]"
              onClick={() => rerunDetection(month)}
            >
              <RefreshCw className="mr-1 h-3.5 w-3.5" /> 重新识别
            </Button>
            {can('anomaly.handle') ? (
              <Link
                to="/settings"
                className="inline-flex items-center gap-1.5 rounded-[3px] bg-primary px-3 py-[7px] text-[12.5px] text-primary-foreground hover:opacity-90"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.6} /> 调整识别阈值
              </Link>
            ) : null}
          </>
        }
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="待处置"
          value={all.filter((item) => item.state === 'pending').length}
          unit="条"
          hint={`${monthLabel(month)} 周期内识别结果`}
          accent
        />
        <StatCard
          label="高风险"
          value={all.filter((item) => item.level === 'high' && item.state === 'pending').length}
          unit="条"
          hint={`风险分达到 ${state.settings.aiThreshold} 分时列为高风险`}
        />
        <StatCard
          label="已处置"
          value={all.filter((item) => item.state === 'resolved').length}
          unit="条"
          hint="含经人工核验后排除"
        />
        <StatCard
          label="申诉中"
          value={all.filter((item) => item.state === 'appealed').length}
          unit="条"
          hint={`${scopedEmployees.length} 名员工纳入识别范围`}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border border-border bg-card px-3 py-2.5">
        <Select value={month} onValueChange={setMonth}>
          <SelectTrigger className="h-8 w-[130px] rounded-[3px] font-mono text-[12px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {months.map((item) => (
              <SelectItem key={item} value={item} className="text-[12.5px]">
                {monthLabel(item)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={level} onValueChange={setLevel}>
          <SelectTrigger className="h-8 w-[118px] rounded-[3px] text-[12.5px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-[12.5px]">
              全部风险
            </SelectItem>
            <SelectItem value="high" className="text-[12.5px]">
              高风险
            </SelectItem>
            <SelectItem value="mid" className="text-[12.5px]">
              中风险
            </SelectItem>
            <SelectItem value="low" className="text-[12.5px]">
              低风险
            </SelectItem>
          </SelectContent>
        </Select>
        <Select value={kind} onValueChange={setKind}>
          <SelectTrigger className="h-8 w-[130px] rounded-[3px] text-[12.5px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-[12.5px]">
              全部类型
            </SelectItem>
            {(Object.keys(ANOMALY_KIND_META) as AnomalyKind[]).map((key) => (
              <SelectItem key={key} value={key} className="text-[12.5px]">
                {ANOMALY_KIND_META[key].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-8 w-[120px] rounded-[3px] text-[12.5px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pending" className="text-[12.5px]">
              待处置
            </SelectItem>
            <SelectItem value="resolved" className="text-[12.5px]">
              已处置
            </SelectItem>
            <SelectItem value="appealed" className="text-[12.5px]">
              申诉中
            </SelectItem>
            <SelectItem value="accepted" className="text-[12.5px]">
              已确认
            </SelectItem>
            <SelectItem value="all" className="text-[12.5px]">
              全部状态
            </SelectItem>
          </SelectContent>
        </Select>
        <span className="ml-auto font-mono text-[11.5px] text-muted-foreground">命中 {rows.length} 条</span>
      </div>

      {rows.length === 0 ? (
        <div className="mt-4">
          <EmptyBox
            title="当前筛选下没有异常记录"
            desc="可切换月份或状态查看历史结果；若刚调整过班次与补卡，可点击重新检查刷新异常清单。"
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-5 xl:grid-cols-[1fr_330px]">
          <div>
            <SectionHead
              eyebrow="LIST"
              title="异常清单"
              right={
                <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground">
                  <ShieldAlert className="h-3 w-3" strokeWidth={1.6} />
                  按风险分排序
                </span>
              }
            />
            <div className="border border-border bg-card">
              {[...rows]
                .sort((a, b) => b.score - a.score)
                .map((item) => {
                  const employee = employeeOf(item.employeeId);
                  return (
                    <div key={item.id} className="border-b border-border px-3.5 py-3 last:border-b-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <StatusTag
                            label={ANOMALY_KIND_META[item.kind].label}
                            tone={ANOMALY_KIND_META[item.kind].tone}
                          />
                          <span className="truncate text-[12.5px] font-medium">
                            {employee ? employee.name : item.employeeId}
                          </span>
                          <span className="shrink-0 font-mono text-[10.5px] text-muted-foreground">
                            {dateLabel(item.date)}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <StatusTag label={LEVEL_META[item.level].label} tone={LEVEL_META[item.level].tone} />
                          <span
                            className="rounded-[2px] border px-1.5 py-[1px] text-[11px]"
                            style={{
                              borderColor: `${LEVEL_META[item.level].ring}55`,
                              color: LEVEL_META[item.level].ring,
                            }}
                          >
                            风险分 {item.score}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">{item.reason}</div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <StatusTag
                            label={SUGGESTION_META[item.suggestion].label}
                            tone={SUGGESTION_META[item.suggestion].tone}
                          />
                          <span className="text-[10.5px] text-muted-foreground">
                            {item.state === 'pending'
                              ? '待处置'
                              : item.state === 'resolved'
                                ? `已由 ${item.handlerId ? (employeeOf(item.handlerId)?.name ?? item.handlerId) : '—'} 处置`
                                : item.state === 'appealed'
                                  ? '已转员工申诉'
                                  : '异常已确认成立'}
                            {item.note ? ` · ${item.note}` : ''}
                          </span>
                        </div>
                        {can('anomaly.handle') && item.state === 'pending' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 rounded-[3px] text-[11.5px]"
                            onClick={() => {
                              setTarget(item);
                              setNote('');
                            }}
                          >
                            处置
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          <div>
            <SectionHead eyebrow="DIST" title="异常类型分布" />
            <div className="border border-border bg-card px-2 py-3">
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={breakdown} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                    <CartesianGrid stroke="#dedbd0" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10.5, fill: '#6e7268' }}
                      axisLine={{ stroke: '#dedbd0' }}
                      tickLine={false}
                      interval={0}
                    />
                    <YAxis tick={{ fontSize: 10.5, fill: '#6e7268' }} axisLine={false} tickLine={false} width={34} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 3, border: '1px solid #dedbd0' }} />
                    <Bar dataKey="count" radius={[2, 2, 0, 0]} barSize={22}>
                      {breakdown.map((item) => (
                        <Cell key={item.name} fill={item.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mt-5">
              <SectionHead eyebrow="规则说明" title="识别逻辑说明" />
              <div className="border border-border bg-card px-3.5 py-3 text-[11.5px] leading-relaxed text-muted-foreground">
                <p>规则层：班次应到工时与打卡流水比对，产出缺卡、迟到、早退、旷工四类确定性结论。</p>
                <p className="mt-1.5">
                  设备与定位检查：同日相同设备编号被多人使用时标记为待核查；定位距离超过设定半径时记录为异常。两项均为规则提示，不直接证明违规。
                </p>
                <p className="mt-1.5">合规层：月度加班累计超 36 小时、连续出勤满 10 日均触发过劳预警。</p>
                <p className="mt-1.5">
                  评分：基础分叠加重复次数加成，达到 {state.settings.aiThreshold} 分后进入高风险队列并建议人工核验。
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <Dialog
        open={target !== null}
        onOpenChange={(value) => {
          if (!value) setTarget(null);
        }}
      >
        <DialogContent className="max-w-[460px] rounded-[4px]">
          <DialogHeader>
            <DialogTitle className="text-[15px]">
              处置异常 · {target ? ANOMALY_KIND_META[target.kind].label : ''}
            </DialogTitle>
          </DialogHeader>
          <div className="py-1">
            <div className="border border-border bg-secondary/60 px-3 py-2 text-[11.5px] leading-relaxed text-muted-foreground">
              {target ? target.reason : ''}
            </div>
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="填写处置说明，将写入操作日志"
              className="mt-2 min-h-[72px] rounded-[3px] text-[12.5px]"
            />
            <div className="mt-1 text-[10.5px] text-muted-foreground">
              建议：{target ? SUGGESTION_META[target.suggestion].label : ''}
            </div>
          </div>
          <DialogFooter className="flex-wrap gap-2">
            <Button variant="outline" size="sm" className="rounded-[3px] text-[12px]" onClick={() => act('appeal')}>
              转员工申诉
            </Button>
            <Button variant="outline" size="sm" className="rounded-[3px] text-[12px]" onClick={() => act('accept')}>
              确认异常成立
            </Button>
            <Button size="sm" className="rounded-[3px] text-[12px]" onClick={() => act('resolve')}>
              核验后排除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
