import { useState } from 'react';
import { useStore } from '@/store';
import Panel, { PanelTitle, PanelDesc } from './Panel';
import RelationTable from './RelationTable';
import FragmentCard from './FragmentCard';
import ValidationList from './Validation';
import { Plus, Play, RotateCcw, Link } from 'lucide-react';
import type { Row, VerticalFragment } from '@/types';
import { naturalJoin, projectRows, uniqueId } from '@/lib/fragmentation';

interface Group {
  id: string;
  name: string;
  attributes: string[];
}

export default function VerticalFragmentation() {
  const { state, setState } = useStore();
  const rel = state.relation;
  const allCols = rel.columns.map((c) => c.name);
  const nonKey = allCols.filter((c) => c !== rel.primaryKey);

  const [groups, setGroups] = useState<Group[]>(
    state.verticalFragments.length
      ? state.verticalFragments.map((f) => ({ id: f.id, name: f.name, attributes: f.attributes.filter((a) => a !== rel.primaryKey) }))
      : [
        { id: uniqueId('vf'), name: 'VF1', attributes: [] },
        { id: uniqueId('vf'), name: 'VF2', attributes: [] },
      ]
  );
  const [selectedGroup, setSelectedGroup] = useState<string>(groups[0]?.id ?? '');
  const [reconstructed, setReconstructed] = useState<Row[] | null>(null);

  const assigned = new Set(groups.flatMap((g) => g.attributes));
  const unassigned = nonKey.filter((c) => !assigned.has(c));

  const addGroup = () => setGroups([...groups, { id: uniqueId('vf'), name: `VF${groups.length + 1}`, attributes: [] }]);
  const removeGroup = (id: string) => {
    if (groups.length <= 1) return;
    setGroups(groups.filter((g) => g.id !== id));
    if (selectedGroup === id) setSelectedGroup(groups[0]?.id ?? '');
  };
  const rename = (id: string, name: string) => setGroups(groups.map((g) => (g.id === id ? { ...g, name } : g)));

  const assignAttr = (col: string) => {
    setGroups((gs) => {
      const from = gs.find((g) => g.attributes.includes(col));
      if (from && from.id === selectedGroup) return gs;
      return gs.map((g) => {
        if (g.id === selectedGroup) return { ...g, attributes: [...g.attributes.filter((a) => a !== col), col] };
        return { ...g, attributes: g.attributes.filter((a) => a !== col) };
      });
    });
  };

  const moveAttr = (col: string, toId: string) => {
    setGroups((gs) => gs.map((g) => {
      if (g.id === toId) return { ...g, attributes: [...g.attributes.filter((a) => a !== col), col] };
      return { ...g, attributes: g.attributes.filter((a) => a !== col) };
    }));
  };

  const create = () => {
    const frags: VerticalFragment[] = groups.map((g) => ({
      id: g.id,
      name: g.name,
      attributes: [rel.primaryKey, ...g.attributes],
      rows: projectRows(rel.rows, [rel.primaryKey, ...g.attributes]),
    }));
    setState((p) => ({
      ...p,
      fragmentationType: 'vertical',
      verticalFragments: frags,
      horizontalFragments: [],
      hybridHorizontal: [],
      hybridVertical: [],
      allocations: [],
      replicas: [],
    }));
    setReconstructed(null);
  };

  const reset = () => {
    setGroups([{ id: uniqueId('vf'), name: 'VF1', attributes: [] }, { id: uniqueId('vf'), name: 'VF2', attributes: [] }]);
    setState((p) => ({ ...p, fragmentationType: 'none', verticalFragments: [] }));
    setReconstructed(null);
  };

  const reconstruct = () => {
    if (state.verticalFragments.length < 1) return;
    let rows = state.verticalFragments[0].rows;
    for (let i = 1; i < state.verticalFragments.length; i++) {
      rows = naturalJoin(rows, state.verticalFragments[i].rows, rel.primaryKey);
    }
    const ordered = allCols;
    setReconstructed(rows.map((r) => {
      const out: Row = {};
      for (const c of ordered) out[c] = r[c] ?? '';
      return out;
    }));
  };

  const dupAttr = nonKey.find((c) => groups.filter((g) => g.attributes.includes(c)).length > 1);
  const missing = unassigned.length > 0;

  const validationItems = [
    { ok: !missing, label: missing ? 'Some attributes are missing' : 'All non-key attributes assigned', detail: missing ? `(${unassigned.join(', ')})` : undefined },
    { ok: !dupAttr, label: dupAttr ? `Attribute ${dupAttr} appears in multiple fragments` : 'Non-key attributes are disjoint' },
    { ok: state.verticalFragments.every((f) => f.attributes.includes(rel.primaryKey)), label: 'Every fragment contains the primary key' },
    { ok: !!reconstructed && reconstructed.length === rel.rows.length, label: reconstructed ? `Reconstruction: ${reconstructed.length}/${rel.rows.length}` : 'Reconstruction not run' },
  ];

  return (
    <div className="space-y-5">
      <Panel>
        <PanelTitle>Vertical Fragmentation — Attribute Selection</PanelTitle>
        <PanelDesc>Split R by columns (projection π). The key is automatically added to every fragment so the join is lossless.</PanelDesc>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-lab-muted">Attributes:</span>
          <span className="lab-chip border-lab-cyan/40 bg-lab-cyan/10 text-lab-cyan">{rel.primaryKey} (key)</span>
          {nonKey.map((c) => {
            const inGroup = groups.find((g) => g.attributes.includes(c));
            const active = selectedGroup && inGroup?.id === selectedGroup;
            return (
              <button
                key={c}
                onClick={() => assignAttr(c)}
                className={`lab-chip ${active ? 'border-lab-lime3/60 bg-lab-lime3/15 text-lab-lime shadow-glow' : inGroup ? 'border-lab-border2 bg-lab-panel2 text-lab-text' : 'border-lab-border bg-lab-panel text-lab-text2 hover:border-lab-lime3/40'}`}
              >
                {c}
                {inGroup && <span className="text-[10px] text-lab-muted">→ {inGroup.name}</span>}
              </button>
            );
          })}
        </div>

        <div className="mb-3 flex items-center gap-2 text-xs text-lab-muted">
          <span>Assign to:</span>
          <select className="lab-input" value={selectedGroup} onChange={(e) => setSelectedGroup(e.target.value)}>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          {unassigned.length > 0 && <span className="text-amber-400">Unassigned: {unassigned.join(', ')}</span>}
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => (
            <div key={g.id} className="rounded-lg border border-lab-border bg-lab-panel2/50 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <input className="lab-input w-24 font-bold" value={g.name} onChange={(e) => rename(g.id, e.target.value)} />
                <button className="lab-btn-danger px-1.5 py-1 text-xs" onClick={() => removeGroup(g.id)}>Remove</button>
              </div>
              <div className="mb-2 flex flex-wrap gap-1.5">
                <span className="lab-chip border-lab-cyan/40 bg-lab-cyan/10 text-lab-cyan">{rel.primaryKey}</span>
                {g.attributes.map((a) => (
                  <span key={a} className="lab-chip border-lab-lime3/40 bg-lab-lime3/10 text-lab-lime">
                    {a}
                    <select className="bg-transparent text-[10px] text-lab-muted outline-none" value={g.id} onChange={(e) => moveAttr(a, e.target.value)}>
                      {groups.map((gg) => <option key={gg.id} value={gg.id}>→ {gg.name}</option>)}
                    </select>
                  </span>
                ))}
                {g.attributes.length === 0 && <span className="text-xs text-lab-muted">No attributes yet</span>}
              </div>
              <div className="font-mono text-xs text-lab-cyan">π({[rel.primaryKey, ...g.attributes].join(', ')})</div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button className="lab-btn" onClick={addGroup}><Plus className="h-4 w-4" /> Add VF Group</button>
          <button className="lab-btn-accent lab-btn" onClick={create}><Play className="h-4 w-4" /> Create Fragments</button>
          <button className="lab-btn" onClick={reset}><RotateCcw className="h-4 w-4" /> Reset</button>
        </div>
      </Panel>

      {state.verticalFragments.length > 0 && (
        <>
          <Panel>
            <PanelTitle>Vertical Fragments</PanelTitle>
            <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
              {state.verticalFragments.map((f) => (
                <FragmentCard key={f.id} name={f.name} meta={`${f.attributes.length} attrs`} accent="cyan">
                  <RelationTable rows={f.rows} columns={f.attributes} primaryKey={rel.primaryKey} maxHeight="220px" />
                </FragmentCard>
              ))}
            </div>
          </Panel>

          <Panel>
            <PanelTitle>Projections & Relational Algebra</PanelTitle>
            <div className="space-y-1.5 font-mono text-sm text-lab-text">
              {state.verticalFragments.map((f) => (
                <div key={f.id}><span className="text-lab-lime">{f.name}</span> = π({f.attributes.join(', ')})({rel.name})</div>
              ))}
              <div className="pt-2 text-lab-cyan">{rel.name} = {state.verticalFragments.map((f) => f.name).join(' ⋈ ')} <span className="text-lab-muted">(natural join on {rel.primaryKey})</span></div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="lab-btn-cyan lab-btn" onClick={reconstruct}><Link className="h-4 w-4" /> Reconstruct Relation</button>
            </div>
            {reconstructed && (
              <div className="mt-4">
                <div className="mb-2 font-mono text-xs text-lab-cyan">{state.verticalFragments.map((f) => f.name).join(' ⋈ ')} → {reconstructed.length} tuples</div>
                <RelationTable rows={reconstructed} columns={allCols} primaryKey={rel.primaryKey} maxHeight="280px" />
              </div>
            )}
          </Panel>

          <Panel>
            <PanelTitle>Validation</PanelTitle>
            <ValidationList items={validationItems} />
          </Panel>
        </>
      )}
    </div>
  );
}
