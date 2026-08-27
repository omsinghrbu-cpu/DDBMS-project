import { Check, AlertTriangle, X } from 'lucide-react';

export interface ValidationItem {
  ok: boolean;
  label: string;
  detail?: string;
}

export default function ValidationList({ items }: { items: ValidationItem[] }) {
  return (
    <ul className="space-y-2">
      {items.map((it, i) => (
        <li key={i} className="flex items-start gap-2 text-sm">
          {it.ok ? (
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-lab-lime" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          )}
          <span className={it.ok ? 'text-lab-text' : 'text-amber-300'}>
            {it.label}
            {it.detail && <span className="ml-1 text-lab-muted font-mono text-xs">{it.detail}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ValidationBadge({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-mono ${
        ok
          ? 'border-lab-lime3/40 bg-lab-lime3/10 text-lab-lime'
          : 'border-amber-400/40 bg-amber-400/10 text-amber-300'
      }`}
    >
      {ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
      {children}
    </span>
  );
}
