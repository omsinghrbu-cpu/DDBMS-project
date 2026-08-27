import { Database } from 'lucide-react';

interface Props {
  name: string;
  meta?: string;
  children: React.ReactNode;
  accent?: 'lime' | 'cyan';
}

export default function FragmentCard({ name, meta, children, accent = 'lime' }: Props) {
  const ring = accent === 'cyan' ? 'border-cyan-400/30' : 'border-lab-lime3/30';
  const iconColor = accent === 'cyan' ? 'text-lab-cyan' : 'text-lab-lime';
  return (
    <div className={`lab-card overflow-hidden ${ring}`}>
      <div className="flex items-center justify-between border-b border-lab-border bg-lab-panel2/60 px-3 py-2">
        <div className="flex items-center gap-2">
          <Database className={`h-4 w-4 ${iconColor}`} />
          <span className="font-mono text-sm font-bold text-white">{name}</span>
        </div>
        {meta && <span className="font-mono text-[11px] text-lab-muted">{meta}</span>}
      </div>
      <div className="p-3">{children}</div>
    </div>
  );
}
