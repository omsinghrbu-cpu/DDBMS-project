import { useState } from 'react';
import { useStore } from '@/store';
import Panel, { PanelTitle, PanelDesc } from './Panel';
import { Plus, Trash2, Network, MapPin } from 'lucide-react';
import type { AllocationEntry, Site } from '@/types';
import { uniqueId } from '@/lib/fragmentation';

export default function AllocationPanel() {
  const { state, setState } = useStore();
  const [newSiteName, setNewSiteName] = useState('');

  const allFrags = (() => {
    const out: { id: string; type: AllocationEntry['fragmentType']; name: string }[] = [];
    state.horizontalFragments.forEach((f) => out.push({ id: f.id, type: 'horizontal', name: f.name }));
    state.verticalFragments.forEach((f) => out.push({ id: f.id, type: 'vertical', name: f.name }));
    state.hybridHorizontal.forEach((f) => out.push({ id: f.id, type: 'hybrid', name: `${f.name}_hyb` }));
    state.hybridVertical.forEach((f) => out.push({ id: f.id, type: 'hybrid', name: `${f.name}_hyb` }));
    return out;
  })();

  const addSite = () => {
    if (!newSiteName.trim()) return;
    setState((p) => ({ ...p, sites: [...p.sites, { id: uniqueId('site'), name: newSiteName.trim() }] }));
    setNewSiteName('');
  };
  const removeSite = (id: string) =>
    setState((p) => ({
      ...p,
      sites: p.sites.filter((s) => s.id !== id),
      allocations: p.allocations.filter((a) => a.siteId !== id),
    }));
  const renameSite = (id: string, name: string) =>
    setState((p) => ({ ...p, sites: p.sites.map((s) => (s.id === id ? { ...s, name } : s)) }));

  const assign = (fragmentId: string, fragmentType: AllocationEntry['fragmentType'], fragmentName: string, siteId: string) => {
    setState((p) => {
      const existing = p.allocations.find((a) => a.fragmentId === fragmentId);
      if (existing) {
        return { ...p, allocations: p.allocations.map((a) => (a.fragmentId === fragmentId ? { ...a, siteId, fragmentType, fragmentName } : a)) };
      }
      return { ...p, allocations: [...p.allocations, { fragmentId, fragmentType, fragmentName, siteId }] };
    });
  };

  const strategy = (mode: 'centralized' | 'partitioned') => {
    if (!state.sites.length || !allFrags.length) return;
    setState((p) => {
      const allocs: AllocationEntry[] = [];
      if (mode === 'centralized') {
        allFrags.forEach((f) => allocs.push({ fragmentId: f.id, fragmentType: f.type, fragmentName: f.name, siteId: p.sites[0].id }));
      } else {
        allFrags.forEach((f, i) => allocs.push({ fragmentId: f.id, fragmentType: f.type, fragmentName: f.name, siteId: p.sites[i % p.sites.length].id }));
      }
      return { ...p, allocations: allocs };
    });
  };

  const clearAlloc = () => setState((p) => ({ ...p, allocations: [] }));

  return (
    <div className="space-y-5">
      <Panel>
        <PanelTitle>Fragment Allocation</PanelTitle>
        <PanelDesc>Assign database fragments to different distributed database sites.</PanelDesc>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <input className="lab-input" placeholder="New site name" value={newSiteName} onChange={(e) => setNewSiteName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addSite()} />
          <button className="lab-btn" onClick={addSite}><Plus className="h-4 w-4" /> Add Site</button>
          <span className="mx-2 h-5 w-px bg-lab-border" />
          <button className="lab-btn-cyan lab-btn" onClick={() => strategy('centralized')}>Centralized</button>
          <button className="lab-btn-cyan lab-btn" onClick={() => strategy('partitioned')}>Partitioned</button>
          <button className="lab-btn" onClick={clearAlloc}>Clear</button>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {state.sites.map((s) => {
            const assigned = state.allocations.filter((a) => a.siteId === s.id);
            return (
              <div key={s.id} className="lab-card p-3">
                <div className="mb-2 flex items-center justify-between">
                  <input className="lab-input w-32 font-bold" value={s.name} onChange={(e) => renameSite(s.id, e.target.value)} />
                  <button className="lab-btn-danger px-1.5 py-1" onClick={() => removeSite(s.id)}><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
                <div className="mb-2 flex items-center gap-1.5 text-xs text-lab-muted"><Network className="h-3.5 w-3.5" /> {assigned.length} fragment{assigned.length === 1 ? '' : 's'}</div>
                <div className="space-y-1">
                  {assigned.length === 0 ? (
                    <div className="text-xs text-lab-muted">No fragments assigned</div>
                  ) : assigned.map((a) => (
                    <div key={a.fragmentId} className="flex items-center justify-between rounded border border-lab-border bg-lab-panel2/50 px-2 py-1 font-mono text-xs">
                      <span className="text-lab-lime">{a.fragmentName}</span>
                      <span className="text-[10px] text-lab-muted">{a.fragmentType}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      {allFrags.length > 0 && (
        <Panel>
          <PanelTitle>Assign Fragments to Sites</PanelTitle>
          <div className="overflow-auto rounded-lg border border-lab-border">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="lab-th">Fragment</th>
                  <th className="lab-th">Type</th>
                  <th className="lab-th">Assigned Site</th>
                </tr>
              </thead>
              <tbody>
                {allFrags.map((f) => {
                  const alloc = state.allocations.find((a) => a.fragmentId === f.id);
                  return (
                    <tr key={f.id} className="hover:bg-lab-panel2/40">
                      <td className="lab-td text-lab-lime">{f.name}</td>
                      <td className="lab-td text-lab-muted">{f.type}</td>
                      <td className="lab-td">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-lab-cyan" />
                          <select className="lab-input" value={alloc?.siteId ?? ''} onChange={(e) => assign(f.id, f.type, f.name, e.target.value)}>
                            <option value="">— Not assigned —</option>
                            {state.sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {allFrags.length > 0 && state.sites.length > 0 && (
        <Panel>
          <PanelTitle>Network Diagram</PanelTitle>
          <div className="flex flex-wrap items-start gap-6">
            {state.sites.map((s) => {
              const assigned = state.allocations.filter((a) => a.siteId === s.id);
              return (
                <div key={s.id} className="flex flex-col items-center gap-2">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-lab-cyan/50 bg-lab-cyan/10 shadow-glowCyan">
                    <Network className="h-7 w-7 text-lab-cyan" />
                  </div>
                  <div className="font-mono text-xs text-lab-text">{s.name}</div>
                  <div className="flex flex-col items-center gap-1">
                    {assigned.map((a) => (
                      <span key={a.fragmentId} className="rounded border border-lab-lime3/40 bg-lab-lime3/10 px-2 py-0.5 font-mono text-[10px] text-lab-lime">{a.fragmentName}</span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      )}

      {allFrags.length === 0 && (
        <Panel>
          <PanelDesc>No fragments yet. Create fragments in the Horizontal, Vertical, or Hybrid tabs first.</PanelDesc>
        </Panel>
      )}
    </div>
  );
}
