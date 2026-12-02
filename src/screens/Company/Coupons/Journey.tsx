import type { LucideIcon } from 'lucide-react';
import { icon } from '../../../theme';

export type JourneyStep = { Icon: LucideIcon; title: string; text: string };

const COLUMNS: Record<number, string> = { 3: 'md:grid-cols-3', 4: 'md:grid-cols-4' };

export function Journey({ steps, label }: { steps: JourneyStep[]; label: string }) {
  return (
    <ol aria-label={label} className={`grid gap-lg ${COLUMNS[steps.length] ?? 'md:grid-cols-4'}`}>
      {steps.map((step, index) => (
        <li key={step.title} className="flex gap-md md:flex-col md:gap-sm">
          <div className="flex items-center gap-sm">
            <span className="flex h-avatar-md w-avatar-md shrink-0 items-center justify-center rounded-pill bg-primary-dim text-primary">
              <step.Icon size={icon.size.md} strokeWidth={icon.strokeWidth} aria-hidden />
            </span>
            {index < steps.length - 1 ? <span className="hidden h-px flex-1 bg-border md:block" aria-hidden /> : null}
          </div>
          <div className="flex min-w-zero flex-col gap-xs md:pr-lg">
            <span className="font-semibold text-ink">{step.title}</span>
            <span className="text-caption text-ink-muted">{step.text}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
