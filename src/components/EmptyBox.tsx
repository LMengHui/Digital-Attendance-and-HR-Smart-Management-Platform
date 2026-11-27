interface IEmptyBoxProps {
  title: string;
  desc: string;
}

export default function EmptyBox({ title, desc }: IEmptyBoxProps) {
  return (
    <div className="border border-dashed border-border bg-muted/40 px-6 py-10 text-center">
      <div className="font-serif text-[15px] font-semibold tracking-wide text-foreground">{title}</div>
      <div className="mx-auto mt-1.5 max-w-[380px] text-[12px] leading-relaxed text-muted-foreground">{desc}</div>
    </div>
  );
}
