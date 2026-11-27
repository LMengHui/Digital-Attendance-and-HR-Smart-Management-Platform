import type { ReactNode } from 'react';

interface ISectionHeadProps {
  eyebrow: string;
  title: string;
  right?: ReactNode;
}

export default function SectionHead({ eyebrow, title, right }: ISectionHeadProps) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2 border-b-2 border-double border-border pb-2">
      <div className="flex items-baseline gap-2.5">
        <span className="font-mono text-[10.5px] tracking-[0.2em] text-muted-foreground">{eyebrow}</span>
        <h2 className="text-[14px] font-semibold tracking-wide text-foreground">{title}</h2>
      </div>
      {right ? <div className="flex items-center gap-2">{right}</div> : null}
    </div>
  );
}
