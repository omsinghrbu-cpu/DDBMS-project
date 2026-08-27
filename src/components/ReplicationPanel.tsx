import { useStore } from '@/store';
import Panel, { PanelTitle, PanelDesc } from './Panel';
import { Copy, Server, Trash2 } from 'lucide-react';
import type { ReplicaEntry } from '@/types';

export default function ReplicationPanel() {
  const { state, setState } = useStore();

  const allFrags = (() => {
    const out: { id: string; type: ReplicaEntry['fragmentType']; name: string }[] = [];
    state.horizontalFragments.forEach((f) => out.push({ id: f.id, type: 'horizontal', name: f.name }));
    state.verticalFragments.forEach((f) => out.push({ id: f.id, type: 'vertical', name: f.name }));
    state.hybridHorizontal.forEach((f) => out.push({ id: f.id, type: 'hybrid', name: `${f.name}_hyb` }));
    state.hybridVertical.forEach((f) => out.push({ id: f.id, type: 'hybrid', name: `${f.name}_hyb` }));
    return out;
  })();

  const getReplica = (fragmentId: string) => state.replicas.find((r) => r.fragmentId === fragmentId);

  const setPrimary = (fragmentId: string, type: ReplicaEntry['fragmentType'], name: string, siteId: string) => {
    setState((p) => {
      const existing = p.replicas.find((r) => r.fragmentId === fragmentId);
      if (existing) {
        return { ...p, replicas: p.replicas.map((r) => r.fragmentId === fragmentId ? { ...r, primarySiteId: siteId, replicaSiteIds: r.replicaSiteIds.filter((s) => s !== siteId) } : r) };
      }
      return { ...p, replicas: [...p.replicas, { fragmentId, fragmentType: type, fragmentName: name, primarySiteId: siteId, replicaSiteIds: [] }] };
    });
  };

  const toggleReplica = (fragmentId: string, siteId: string) => {
    setState((p) => {
      const r = p.replicas.find((x) => x.fragmentId === fragmentId);
      if (!r) return p;
      const has = r.replicaSiteIds.includes(siteId);
      const replicaSiteIds = has ? r.replicaSiteIds.filter((s) => s !== siteId) : [...r.replicaSiteIds, siteId];
      return { ...p, replicas: p.replicas.map((x) => x.fragmentId === fragmentId ? { ...x, replicaSiteIds } : x) };
    });
  };

  const setMode = (mode: 'none' | 'partial' | 'full') => {
    if (!allFrags.length || !state.sites.length) return;
    setState((p) => {
      if (mode === 'none') return { ...p, replicas: [] };
      const replicas: ReplicaEntry[] = [];
      for (const f of allFrags) {
        const alloc = p.allocations.find((a) => a.fragmentId === f.id);
        const primary = alloc?.siteId ?? p.sites[0].id;
        let replicaSiteIds: string[] = [];
        if (mode === 'full') replicaSiteIds = p.sites.filter((s) => s.id !== primary).map((s) => s.id);
        else if (mode === 'partial') replicaSiteIds = p.sites.filter((s) => s.id !== primary).slice(0, 1).map((s) => s.id);
        replicas.push({ fragmentId: f.id, fragmentType: f.type, fragmentName: f.name, primarySiteId: primary, replicaSiteIds });
      }
      return { ...p, replicas };
    });
  };

  return (
    <div className="space-y-5">
      <Panel>
        <PanelTitle>Fragment Replication</PanelTitle>
        <PanelDesc>Replication creates additional copies of fragments at multiple distributed database sites.</PanelDesc>

        <div className="mb-4 flex flex-wrap gap-2">
          <button className="lab-btn" onClick={() => setMode('none')}>No Replication</button>
          <button className="lab-btn-cyan lab-btn" onClick={() => setMode('partial')}>Partial Replication</button>
          <button className="lab-btn-cyan lab-btn" onClick={() => setMode('full')}>Full Replication</button>
        </div>

        {allFrags.length === 0 ? (
          <PanelDesc>No fragments yet. Create fragments first.</PanelDesc>
        ) : (
          <div className="space-y-4">
            {allFrags.map((f) => {
              const rep = getReplica(f.id);
              return (
                <div key={f.id} className="rounded-lg border border-lab-border bg-lab-panel2/50 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Copy className="h-4 w-4 text-lab-lime" />
                    <span className="font-mono font-bold text-white">{f.name}</span>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs text-lab-muted">Primary site</label>
                      <select className="lab-input w-full" value={rep?.primarySiteId ?? ''} onChange={(e) => setPrimary(f.id, f.type, f.name, e.target.value)}>
                        <option value="">— Select —</option>
                        {state.sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-lab-muted">Replica sites</label>
                      <div className="flex flex-wrap gap-1.5">
                        {state.sites.map((s) => {
                          const isPrimary = rep?.primarySiteId === s.id;
                          const isReplica = rep?.replicaSiteIds.includes(s.id);
                          return (
                            <button
                              key={s.id}
                              disabled={isPrimary}
                              onClick={() => toggleReplica(f.id, s.id)}
                              className={`lab-chip ${isReplica ? 'border-lab-cyan/50 bg-lab-cyan/15 text-lab-cyan' : 'border-lab-border bg-lab-panel text-lab-text2'} ${isPrimary ? 'opacity-40 cursor-not-allowed' : ''}`}
                            >
                              {s.name}{isPrimary && ' (primary)'}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {rep && (
                    <div className="mt-4 flex flex-col items-center">
                      <div className="flex items-center gap-2 text-lab-lime">
                        <Copy className="h-5 w-5" />
                        <span className="font-mono font-bold">{f.name}</span>
                      </div>
                      <div className="my-2 h-6 w-px bg-lab-border2" />
                      <div className="flex flex-wrap justify-center gap-4">
                        {state.sites.map((s) => {
                          const isPrimary = rep.primarySiteId === s.id;
                          const isReplica = rep.replicaSiteIds.includes(s.id);
                          if (!isPrimary && !isReplica) return null;
                          return (
                            <div key={s.id} className="flex flex-col items-center gap-1">
                              <div className={`flex h-12 w-12 items-center justify-center rounded-full border-2 ${isPrimary ? 'border-lab-lime3/60 bg-lab-lime3/10 shadow-glow' : 'border-lab-cyan/40 bg-lab-cyan/10'}`}>
                                <Server className={`h-5 w-5 ${isPrimary ? 'text-lab-lime' : 'text-lab-cyan'}`} />
                              </div>
                              <span className="font-mono text-[10px] text-lab-text">{s.name}</span>
                              <span className="font-mono text-[9px] text-lab-muted">{isPrimary ? 'primary' : 'replica'}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Panel>
    </div>
  );
}
