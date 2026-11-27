const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

export const NOW = new Date();

export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const TODAY = toISO(NOW);

export const CURRENT_MONTH = TODAY.slice(0, 7);

export const toTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export const parseISO = (s: string) => {
  const parts = s.slice(0, 10).split('-');
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
};

export const addDays = (s: string, n: number) => {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
};

export const monthOf = (s: string) => s.slice(0, 7);

export const shiftMonth = (month: string, n: number) => {
  const d = parseISO(`${month}-01`);
  d.setMonth(d.getMonth() + n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

export const monthDays = (month: string) => {
  const d = parseISO(`${month}-01`);
  const total = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const out: string[] = [];
  for (let i = 1; i <= total; i += 1) out.push(`${month}-${pad(i)}`);
  return out;
};

export const weekdayOf = (s: string) => {
  const d = parseISO(s);
  return (d.getDay() + 6) % 7;
};

export const isWeekend = (s: string) => weekdayOf(s) >= 5;

export const weekdayName = (s: string) => ['周一', '周二', '周三', '周四', '周五', '周六', '周日'][weekdayOf(s)];

export const dayNum = (s: string) => Number(s.slice(8, 10));

export const monthLabel = (month: string) => `${Number(month.slice(5, 7))} 月 ${month.slice(0, 4)}`;

export const dateLabel = (s: string) => `${Number(s.slice(5, 7))}月${Number(s.slice(8, 10))}日`;

export const fullLabel = (s: string) => `${dateLabel(s)} ${weekdayName(s)}`;

export const timeToMinutes = (t: string) => {
  if (!t) return 0;
  const parts = t.split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
};

export const minutesToText = (m: number) => {
  const abs = Math.abs(m);
  const h = Math.floor(abs / 60);
  const mm = abs % 60;
  if (h === 0) return `${mm} 分`;
  if (mm === 0) return `${h} 小时`;
  return `${h} 小时 ${mm} 分`;
};

export const hoursText = (m: number) => (Math.round((m / 60) * 10) / 10).toFixed(1);

export const diffDays = (from: string, to: string) => {
  const a = parseISO(from).getTime();
  const b = parseISO(to).getTime();
  return Math.round((b - a) / 86400000);
};

export const stampText = (iso: string) => `${iso.slice(5, 10)} ${iso.slice(11, 16)}`;

export const lastDays = (n: number) => {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i -= 1) out.push(addDays(TODAY, -i));
  return out;
};
