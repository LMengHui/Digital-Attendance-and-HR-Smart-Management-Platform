interface IStatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  hint?: string;
  accent?: boolean;
}

export default function StatCard({ label, value, unit, hint, accent }: IStatCardProps) {
  return (
    <div
      className={`relative overflow-hidden border ${accent ? 'border-primary/45 bg-card' : 'border-border bg-card'} px-4 pb-3.5 pt-3`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11.5px] tracking-[0.14em] text-muted-foreground">{label}</span>
        <span className="flex items-end gap-[3px]">
          {[5, 8, 6, 9, 4].map((height, index) => (
            <span key={index} className="block w-[2px] bg-border" style={{ height }} />
          ))}
        </span>
      </div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="font-mono text-[26px] font-semibold leading-none tabular-nums text-foreground">{value}</span>
        {unit ? <span className="text-[11.5px] text-muted-foreground">{unit}</span> : null}
      </div>
      {hint ? <div className="mt-2 text-[11px] leading-snug text-muted-foreground">{hint}</div> : null}
    </div>
  );
}
