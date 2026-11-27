import type { ReactNode } from 'react';

interface IPageTitleProps {
  title: string;
  desc: string;
  tag?: string;
  actions?: ReactNode;
}

export default function PageTitle({ title, desc, tag, actions }: IPageTitleProps) {
  return (
    <div className="border-b border-border pb-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="font-serif text-[25px] font-semibold tracking-wide text-foreground">{title}</h1>
            {tag ? (
              <span className="rounded-[2px] border border-border bg-secondary px-1.5 py-[2px] font-mono text-[10.5px] tracking-wider text-muted-foreground">
                {tag}
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 max-w-[720px] text-[12.5px] leading-relaxed text-muted-foreground">{desc}</p>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}
