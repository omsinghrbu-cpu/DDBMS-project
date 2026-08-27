import {
  LayoutDashboard,
  SplitSquareHorizontal,
  Columns3,
  Combine,
  Network,
  Copy,
  Search,
  Play,
  Download,
} from 'lucide-react';
import type { TabId } from '@/types';

interface Props {
  active: TabId;
  onChange: (tab: TabId) => void;
}

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'horizontal', label: 'Horizontal', icon: <SplitSquareHorizontal className="h-4 w-4" /> },
  { id: 'vertical', label: 'Vertical', icon: <Columns3 className="h-4 w-4" /> },
  { id: 'hybrid', label: 'Hybrid', icon: <Combine className="h-4 w-4" /> },
  { id: 'allocation', label: 'Allocation', icon: <Network className="h-4 w-4" /> },
  { id: 'replication', label: 'Replication', icon: <Copy className="h-4 w-4" /> },
  { id: 'query', label: 'Query', icon: <Search className="h-4 w-4" /> },
  { id: 'visualize', label: 'Visualize', icon: <Play className="h-4 w-4" /> },
  { id: 'export', label: 'Export', icon: <Download className="h-4 w-4" /> },
];

export default function NavigationTabs({ active, onChange }: Props) {
  return (
    <nav className="sticky top-0 z-30 border-b border-lab-border bg-lab-bg/85 backdrop-blur-md no-print">
      <div className="mx-auto max-w-7xl px-2 sm:px-6">
        <div className="flex gap-1 overflow-x-auto py-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => onChange(t.id)}
              className={`lab-tab ${active === t.id ? 'lab-tab-active' : ''}`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
