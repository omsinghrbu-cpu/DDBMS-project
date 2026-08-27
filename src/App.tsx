import { useState } from 'react';
import { StoreProvider, useStore } from '@/store';
import AppHeader from '@/components/AppHeader';
import NavigationTabs from '@/components/NavigationTabs';
import Dashboard from '@/components/Dashboard';
import TableEditor from '@/components/TableEditor';
import HorizontalFragmentation from '@/components/HorizontalFragmentation';
import VerticalFragmentation from '@/components/VerticalFragmentation';
import HybridFragmentation from '@/components/HybridFragmentation';
import AllocationPanel from '@/components/AllocationPanel';
import ReplicationPanel from '@/components/ReplicationPanel';
import QueryProcessor from '@/components/QueryProcessor';
import VisualizationPanel from '@/components/VisualizationPanel';
import ExportPanel from '@/components/ExportPanel';
import type { TabId } from '@/types';

function Shell() {
  const { resetAll } = useStore();
  const [tab, setTab] = useState<TabId>('dashboard');
  const [editorOpen, setEditorOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <AppHeader />
      <NavigationTabs active={tab} onChange={setTab} />
      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        {tab === 'dashboard' && <Dashboard onOpenEditor={() => setEditorOpen(true)} onTab={setTab} />}
        {tab === 'horizontal' && <HorizontalFragmentation />}
        {tab === 'vertical' && <VerticalFragmentation />}
        {tab === 'hybrid' && <HybridFragmentation />}
        {tab === 'allocation' && <AllocationPanel />}
        {tab === 'replication' && <ReplicationPanel />}
        {tab === 'query' && <QueryProcessor />}
        {tab === 'visualize' && <VisualizationPanel />}
        {tab === 'export' && <ExportPanel />}
      </main>
      <footer className="mx-auto max-w-7xl px-4 pb-8 pt-2 text-center sm:px-6">
        <button onClick={resetAll} className="lab-btn-danger lab-btn text-xs">Reset All Data</button>
        <p className="mt-3 font-mono text-[11px] text-lab-muted">DDBMS Fragmentation Lab — runs entirely in your browser · saved to Local Storage</p>
      </footer>
      <TableEditor open={editorOpen} onClose={() => setEditorOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
