import { TONE_CLASS, type Tone } from '@/data/constants';

interface IStatusTagProps {
  label: string;
  tone: Tone;
}

export default function StatusTag({ label, tone }: IStatusTagProps) {
  return (
    <span
      className={`inline-flex items-center rounded-[2px] border px-1.5 py-[1px] text-[11px] leading-[17px] ${TONE_CLASS[tone]}`}
    >
      {label}
    </span>
  );
}
