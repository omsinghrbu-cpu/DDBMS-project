import { useStore } from '@/store';
import Panel, { PanelTitle, PanelDesc } from './Panel';
import RelationTable from './RelationTable';
import { Database, Table2, KeyRound, Layers, Network, Copy, Plus, FileSpreadsheet, SplitSquareHorizontal, Columns3, Combine, ArrowRight, ArrowDown } from 'lucide-react';
import type { TabId } from '@/types';

interface Props {
  onOpenEditor: () => void;
  onTab: (t: TabId) => void;
}

export default function Dashboard({ onOpenEditor, onTab }: Props) {
  const { state, loadExample } = useStore();
  const r = state.relation;
  const cols = r.columns.map((c) => c.name);
  const fragCount = state.horizontalFragments.length + state.verticalFragments.length + state.hybridHorizontal.length + state.hybridVertical.length;
  const allocated = new Set(state.allocations.map((a) => a.fragmentId)).size;
  const replicas = state.replicas.reduce((s, x) => s + x.replicaSiteIds.length, 0);

  const stats = [
    { label: 'Active Relation', value: r.name, icon: <Database className="h-4 w-4" /> },
    { label: 'Rows', value: String(r.rows.length), icon: <Table2 className="h-4 w-4" /> },
    { label: 'Attributes', value: String(r.columns.length), icon: <Layers className="h-4 w-4" /> },
    { label: 'Primary Key', value: r.primaryKey, icon: <KeyRound className="h-4 w-4" /> },
    { label: 'Fragments', value: String(fragCount), icon: <SplitSquareHorizontal className="h-4 w-4" /> },
    { label: 'Allocated Sites', value: `${allocated}/${state.sites.length}`, icon: <Network className="h-4 w-4" /> },
    { label: 'Replicas', value: String(replicas), icon: <Copy className="h-4 w-4" /> },
  ];

  const flow = ['Relation', 'Fragmentation', 'Fragments', 'Allocation', 'Replication', 'Distributed DB'];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
        {stats.map((s) => (
          <div key={s.label} className="lab-card lab-card-hover p-3">
            <div className="mb-1 flex items-center gap-1.5 text-lab-lime">{s.icon}<span className="text-[10px] uppercase tracking-wider text-lab-muted">{s.label}</span></div>
            <div className="truncate font-mono text-lg font-bold text-white">{s.value}</div>
          </div>
        ))}
      </div>

      <Panel>
        <PanelTitle icon={<Table2 className="h-4 w-4 text-lab-lime" />}>Active Relation — {r.name}</PanelTitle>
        <RelationTable rows={r.rows} columns={cols} primaryKey={r.primaryKey} />
      </Panel>

      <Panel>
        <PanelTitle icon={<Network className="h-4 w-4 text-lab-lime" />}>Workflow</PanelTitle>
        <div className="flex flex-wrap items-center gap-2">
          {flow.map((f, i) => (
            <div key={f} className="flex items-center gap-2">
              <div className="rounded-lg border border-lab-border bg-lab-panel2/70 px-3 py-2 font-mono text-xs text-lab-text">
                {f}
              </div>
              {i < flow.length - 1 && <>
                <ArrowRight className="hidden h-4 w-4 text-lab-lime/60 sm:block" />
                <ArrowDown className="h-4 w-4 text-lab-lime/60 sm:hidden" />
              </>}
            </div>
          ))}
        </div>
      </Panel>

      <Panel>
        <PanelTitle icon={<Plus className="h-4 w-4 text-lab-lime" />}>Quick Actions</PanelTitle>
        <div className="flex flex-wrap gap-2">
          <button className="lab-btn-accent lab-btn" onClick={onOpenEditor}><Plus className="h-4 w-4" /> Create Table</button>
          <button className="lab-btn-cyan lab-btn" onClick={loadExample}><FileSpreadsheet className="h-4 w-4" /> Load Example Table</button>
          <button className="lab-btn" onClick={() => onTab('horizontal')}><SplitSquareHorizontal className="h-4 w-4" /> Horizontal Fragmentation</button>
          <button className="lab-btn" onClick={() => onTab('vertical')}><Columns3 className="h-4 w-4" /> Vertical Fragmentation</button>
          <button className="lab-btn" onClick={() => onTab('hybrid')}><Combine className="h-4 w-4" /> Hybrid Fragmentation</button>
        </div>
      </Panel>
    </div>
  );
}
