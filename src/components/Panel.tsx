import { Database } from 'lucide-react';

interface Props {
  children: React.ReactNode;
  className?: string;
}

export default function Panel({ children, className = '' }: Props) {
  return (
    <div className={`lab-card p-4 sm:p-5 ${className}`}>
      {children}
    </div>
  );
}

export function PanelTitle({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      {icon ?? <Database className="h-4 w-4 text-lab-lime" />}
      <h3 className="lab-section-title">{children}</h3>
    </div>
  );
}

export function PanelDesc({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-4 text-sm text-lab-text2 font-mono leading-relaxed">{children}</p>
  );
}
