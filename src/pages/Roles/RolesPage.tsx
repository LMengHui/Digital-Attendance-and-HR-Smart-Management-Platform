import { Check, Minus, ShieldCheck, UserRoundCog } from 'lucide-react';
import PageTitle from '@/components/PageTitle';
import SectionHead from '@/components/SectionHead';
import { Button } from '@/components/ui/button';
import { useData } from '@/context/data-context';
import { CAPABILITIES, PERSONAS, ROLE_META } from '@/data/constants';
import type { RoleKey } from '@/data/types';
import { scopeEmployeeIds } from '@/lib/permission';

const CAP_LABELS: Record<string, string> = {
  'org.edit': '维护组织架构',
  'employee.edit': '建档与档案变更',
  'shift.edit': '配置班次规则',
  'schedule.edit': '排班与套用模板',
  'punch.create': '补录打卡记录',
  'request.create': '发起申请单据',
  'request.approve': '审批流转单据',
  'anomaly.handle': '处置异常记录',
  'month.close': '月度封账归档',
  'role.edit': '调整权限策略',
  'settings.edit': '修改系统参数',
};

const ROLE_LIST: RoleKey[] = ['admin', 'hr', 'manager', 'employee'];

export default function RolesPage() {
  const { state, role, setRole } = useData();

  return (
    <div className="px-4 py-5 lg:px-6 lg:py-6">
      <PageTitle
        title="角色权限"
        tag="RBAC"
        desc="采用角色 + 数据范围的双重控制：角色决定能做什么，数据范围决定能看到谁。所有列表、报表与审批队列均按当前视角自动裁剪，不做前端隐藏式的伪权限。"
      />

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {ROLE_LIST.map((key) => {
          const persona = state.employees.find((item) => item.id === PERSONAS[key]);
          const scopeCount = scopeEmployeeIds(state.employees, state.departments, key).length;
          const active = role === key;
          return (
            <div key={key} className={`border bg-card ${active ? 'border-primary/50' : 'border-border'}`}>
              <div className="border-b border-border px-3.5 py-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-medium">
                    <UserRoundCog className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.6} />
                    {ROLE_META[key].label}
                  </span>
                  {active ? (
                    <span className="rounded-[2px] bg-primary px-1.5 py-[1px] text-[10px] text-primary-foreground">
                      当前视角
                    </span>
                  ) : null}
                </div>
                <div className="mt-1 text-[11px] text-muted-foreground">{ROLE_META[key].desc}</div>
              </div>
              <div className="space-y-1 px-3.5 py-3 text-[11.5px]">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">数据范围</span>
                  <span>{ROLE_META[key].scope}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">可见人数</span>
                  <span className="font-mono tabular-nums">{scopeCount} 人</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">可执行能力</span>
                  <span className="font-mono tabular-nums">{CAPABILITIES[key].length} 项</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">绑定账号</span>
                  <span>{persona ? persona.name : '未绑定'}</span>
                </div>
              </div>
              <div className="border-t border-border px-3.5 py-2">
                {active ? (
                  <div className="flex h-7 w-full items-center justify-center rounded-[3px] border border-primary/40 bg-primary/5 text-[11.5px] text-primary">
                    正在使用该视角
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 w-full rounded-[3px] text-[11.5px]"
                    onClick={() => setRole(key)}
                  >
                    切换至该视角
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6">
        <SectionHead
          eyebrow="MATRIX"
          title="能力矩阵"
          right={
            <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground">
              <ShieldCheck className="h-3 w-3" strokeWidth={1.6} />
              按角色校验
            </span>
          }
        />
        <div className="w-full overflow-x-auto border border-border bg-card">
          <table className="w-full min-w-[620px] text-[12.5px]">
            <thead>
              <tr className="border-b border-border bg-muted/60 text-left text-[11px] tracking-wider text-muted-foreground">
                <th className="whitespace-nowrap px-3 py-2 font-normal">能力项</th>
                {ROLE_LIST.map((key) => (
                  <th key={key} className="whitespace-nowrap px-3 py-2 text-center font-normal">
                    {ROLE_META[key].label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(Object.keys(CAP_LABELS) as string[]).map((cap) => (
                <tr key={cap} className="border-b border-border last:border-b-0">
                  <td className="whitespace-nowrap px-3 py-1.5">{CAP_LABELS[cap]}</td>
                  {ROLE_LIST.map((key) => (
                    <td key={key} className="px-3 py-1.5 text-center">
                      {CAPABILITIES[key].includes(cap) ? (
                        <Check className="mx-auto h-3.5 w-3.5 text-[#2e6b4f]" strokeWidth={2} />
                      ) : (
                        <Minus className="mx-auto h-3.5 w-3.5 text-[#dedbd0]" strokeWidth={2} />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1fr_1fr]">
        <div>
          <SectionHead eyebrow="SCOPE" title="数据范围规则" />
          <div className="border border-border bg-card px-3.5 py-3 text-[11.5px] leading-relaxed text-muted-foreground">
            <p>系统管理员与人事专员：全公司组织、档案、排班、流水、报表与参数。</p>
            <p className="mt-1.5">部门主管：本人所辖部门及其下级单元的员工数据，可排班、补录、审批与处置异常。</p>
            <p className="mt-1.5">普通员工：仅本人档案、打卡流水、申请与考勤结果，仅具备发起申请能力。</p>
            <p className="mt-1.5">审批链路按单据风险分级生成，系统管理员可代审任意环节以兜底。</p>
          </div>
        </div>
        <div>
          <SectionHead eyebrow="TIP" title="使用提示" />
          <div className="border border-border bg-card px-3.5 py-3 text-[11.5px] leading-relaxed text-muted-foreground">
            <p>切换视角后，工作台指标、报表口径与异常队列会随数据范围同步变化，可用于演示不同岗位的实际使用体验。</p>
            <p className="mt-1.5">权限判定由能力清单与数据范围共同完成，界面上的按钮可用状态与实际提交校验保持一致。</p>
            <p className="mt-1.5">
              若需排班或审批，请切换到拥有对应能力的视角，否则相关入口将给出明确提示而非静默失败。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
