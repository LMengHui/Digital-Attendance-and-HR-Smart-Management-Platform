import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { NAV_GROUPS, ROLE_META } from '@/data/constants';
import { useData } from '@/context/data-context';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { RoleKey } from '@/data/types';
import { fullLabel, TODAY, monthLabel, CURRENT_MONTH } from '@/lib/date';

const ROLE_ORDER: RoleKey[] = ['admin', 'hr', 'manager', 'employee'];

const currentLabel = (pathname: string) => {
  const all = NAV_GROUPS.flatMap((group) => group.items);
  const hit = all.find((item) => (item.path === '/' ? pathname === '/' : pathname.startsWith(item.path)));
  return hit ? hit.label : '员工档案详情';
};

export default function Layout() {
  const { role, setRole, persona } = useData();
  const location = useLocation();
  const title = currentLabel(location.pathname);

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      <aside className="hidden w-[238px] shrink-0 flex-col border-r border-border bg-sidebar lg:flex">
        <div className="border-b border-border px-5 py-5">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-[3px] bg-primary font-serif text-[17px] leading-none text-primary-foreground">
              恒
            </div>
            <div className="min-w-0">
              <div className="truncate font-serif text-[15px] font-semibold tracking-wide">恒盛信安</div>
              <div className="mt-0.5 truncate text-[10.5px] tracking-[0.18em] text-muted-foreground">
                考勤 · 人事 · 平台
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="mb-4">
              <div className="mb-1.5 px-2 text-[10.5px] tracking-[0.22em] text-muted-foreground">{group.title}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.end}
                    className={({ isActive }) =>
                      [
                        'group mb-0.5 flex items-center gap-2.5 rounded-[3px] px-2 py-[7px] text-[13px] transition-colors',
                        isActive
                          ? 'bg-sidebar-accent text-primary'
                          : 'text-foreground/75 hover:bg-sidebar-accent/60 hover:text-foreground',
                      ].join(' ')
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="grid w-3 place-items-center">
                          <span
                            className={[
                              'block rounded-full border transition-all',
                              isActive
                                ? 'h-[7px] w-[7px] border-primary bg-primary'
                                : 'h-[6px] w-[6px] border-border bg-transparent',
                            ].join(' ')}
                          />
                        </span>
                        <Icon className="h-[15px] w-[15px] opacity-70" strokeWidth={1.6} />
                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-border px-4 py-4">
          <div className="mb-2 text-[10.5px] tracking-[0.2em] text-muted-foreground">当前视角</div>
          <Select value={role} onValueChange={(value) => setRole(value as RoleKey)}>
            <SelectTrigger className="h-8 w-full rounded-[3px] border-border bg-card text-[12.5px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLE_ORDER.map((key) => (
                <SelectItem key={key} value={key} className="text-[12.5px]">
                  {ROLE_META[key].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="mt-2.5 leading-tight">
            <div className="text-[12.5px] font-medium">{persona ? persona.name : '未绑定'}</div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              {persona ? persona.position : ''} · {ROLE_META[role].scope}
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-card px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden text-[11px] tracking-[0.2em] text-muted-foreground lg:inline">HS · ATTENDANCE</span>
            <span className="hidden h-[1px] w-6 bg-border lg:inline-block" />
            <span className="truncate font-serif text-[16px] font-semibold tracking-wide">{title}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right leading-tight md:block">
              <div className="font-mono text-[12px] tabular-nums">{fullLabel(TODAY)}</div>
              <div className="text-[10.5px] text-muted-foreground">核算周期 {monthLabel(CURRENT_MONTH)}</div>
            </div>
            <Select value={role} onValueChange={(value) => setRole(value as RoleKey)}>
              <SelectTrigger className="h-8 w-[122px] rounded-[3px] text-[12px] lg:hidden">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLE_ORDER.map((key) => (
                  <SelectItem key={key} value={key} className="text-[12px]">
                    {ROLE_META[key].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </header>

        <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-border bg-sidebar px-3 py-2 lg:hidden">
          {NAV_GROUPS.flatMap((group) => group.items).map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                [
                  'whitespace-nowrap rounded-[3px] px-2.5 py-1 text-[12px]',
                  isActive ? 'bg-sidebar-accent text-primary' : 'text-muted-foreground',
                ].join(' ')
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <main className="min-w-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
