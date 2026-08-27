import { useMemo, useState } from 'react';
import { useStore } from '@/store';
import Panel, { PanelTitle, PanelDesc } from './Panel';
import RelationTable from './RelationTable';
import FragmentCard from './FragmentCard';
import ValidationList from './Validation';
import { Plus, Play, RotateCcw, Merge } from 'lucide-react';
import type { HorizontalCondition, HorizontalFragment, Operator, Row } from '@/types';
import { compareValues, evaluateCondition, filterRows, formatCondition, formatConditionAlgebra, uniqueId, unionRows } from '@/lib/fragmentation';

const OPERATORS: Operator[] = ['=', '!=', '>', '<', '>=', '<='];

interface Draft {
  id: string;
  name: string;
  condition: HorizontalCondition;
}

export default function HorizontalFragmentation() {
  const { state, setState } = useStore();
  const rel = state.relation;
  const cols = rel.columns.map((c) => c.name);
  const [drafts, setDrafts] = useState<Draft[]>(
    state.horizontalFragments.length
      ? state.horizontalFragments.map((f) => ({ id: f.id, name: f.name, condition: f.condition }))
      : [{ id: uniqueId('hf'), name: 'HF1', condition: { column: rel.columns[1]?.name ?? cols[0], operator: '=', value: '' } }]
  );
  const [reconstructed, setReconstructed] = useState<Row[] | null>(null);

  const matchCounts = useMemo(
    () => drafts.map((d) => rel.rows.filter((r) => evaluateCondition(r, d.condition)).length),
    [drafts, rel.rows]
  );

  const addGroup = () =>
    setDrafts([...drafts, { id: uniqueId('hf'), name: `HF${drafts.length + 1}`, condition: { column: cols[0], operator: '=', value: '' } }]);
  const removeDraft = (id: string) => setDrafts(drafts.filter((d) => d.id !== id));
  const updateDraft = (id: string, patch: Partial<Draft>) =>
    setDrafts(drafts.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  const create = () => {
    const frags: HorizontalFragment[] = drafts.map((d) => ({
      id: d.id,
      name: d.name,
      condition: d.condition,
      rows: filterRows(rel.rows, d.condition),
    }));
    setState((p) => ({
      ...p,
      fragmentationType: 'horizontal',
      horizontalFragments: frags,
      verticalFragments: [],
      hybridHorizontal: [],
      hybridVertical: [],
      allocations: [],
      replicas: [],
    }));
    setReconstructed(null);
  };

  const reset = () => {
    setDrafts([{ id: uniqueId('hf'), name: 'HF1', condition: { column: cols[0], operator: '=', value: '' } }]);
    setState((p) => ({ ...p, fragmentationType: 'none', horizontalFragments: [] }));
    setReconstructed(null);
  };

  const reconstruct = () => {
    if (!state.horizontalFragments.length) return;
    const rows = state.horizontalFragments.reduce((acc, f) => unionRows(acc, f.rows, rel.primaryKey), [] as Row[]);
    setReconstructed(rows);
  };

  const allRows = rel.rows.length;
  const covered = useMemo(() => {
    const s = new Set<string>();
    for (const d of drafts) for (const r of rel.rows) if (evaluateCondition(r, d.condition)) s.add(r[rel.primaryKey]);
    return s.size;
  }, [drafts, rel.rows, rel.primaryKey]);
  const overlap = covered > allRows;

  const validationItems = [
    { ok: covered === allRows, label: covered === allRows ? 'Completeness satisfied' : 'Some tuples are not assigned', detail: covered === allRows ? undefined : `(${covered}/${allRows})` },
    { ok: !overlap, label: overlap ? 'Fragment overlap detected' : 'Fragments are disjoint' },
    { ok: state.horizontalFragments.length > 0, label: state.horizontalFragments.length > 0 ? 'Fragments created' : 'No fragments created yet' },
    { ok: !!reconstructed && reconstructed.length === allRows, label: reconstructed ? `Reconstruction: ${reconstructed.length}/${allRows} tuples` : 'Reconstruction not run' },
  ];

  return (
    <div className="space-y-5">
      <Panel>
        <PanelTitle>Horizontal Fragmentation — Tuple Selection</PanelTitle>
        <PanelDesc>Split R by rows using selection σ. Define conditions to decide which tuples belong to each fragment.</PanelDesc>

        <div className="space-y-3">
          {drafts.map((d, i) => (
            <div key={d.id} className="rounded-lg border border-lab-border bg-lab-panel2/50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <input
                  className="lab-input w-32 font-bold"
                  value={d.name}
                  onChange={(e) => updateDraft(d.id, { name: e.target.value })}
                />
                <div className="flex items-center gap-2 text-xs font-mono text-lab-muted">
                  <span className={matchCounts[i] > 0 ? 'text-lab-lime' : 'text-amber-400'}>{matchCounts[i]} match{matchCounts[i] === 1 ? '' : 'es'}</span>
                  {drafts.length > 1 && <button className="lab-btn-danger px-1.5 py-1" onClick={() => removeDraft(d.id)}>Remove</button>}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select className="lab-input" value={d.condition.column} onChange={(e) => updateDraft(d.id, { condition: { ...d.condition, column: e.target.value } })}>
                  {cols.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select className="lab-input w-20" value={d.condition.operator} onChange={(e) => updateDraft(d.id, { condition: { ...d.condition, operator: e.target.value as Operator } })}>
                  {OPERATORS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
                <input
                  className="lab-input flex-1 min-w-[120px]"
                  placeholder="value"
                  value={d.condition.value}
                  onChange={(e) => updateDraft(d.id, { condition: { ...d.condition, value: e.target.value } })}
                />
              </div>
              <div className="mt-2 font-mono text-xs text-lab-cyan">
                Preview: {formatConditionAlgebra(d.condition, rel.name)}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button className="lab-btn" onClick={addGroup}><Plus className="h-4 w-4" /> Add HF Group</button>
          <button className="lab-btn-accent lab-btn" onClick={create}><Play className="h-4 w-4" /> Create Fragments</button>
          <button className="lab-btn" onClick={reset}><RotateCcw className="h-4 w-4" /> Reset</button>
        </div>
      </Panel>

      {state.horizontalFragments.length > 0 && (
        <>
          <Panel>
            <PanelTitle>Preview — Matching Rows</PanelTitle>
            <RelationTable
              rows={rel.rows}
              columns={cols}
              primaryKey={rel.primaryKey}
              highlightRow={(r) => drafts.some((d) => evaluateCondition(r, d.condition))}
            />
          </Panel>

          <Panel>
            <PanelTitle>Horizontal Fragments</PanelTitle>
            <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
              {state.horizontalFragments.map((f) => (
                <FragmentCard key={f.id} name={f.name} meta={`${f.rows.length} rows`}>
                  <div className="mb-2 font-mono text-xs text-lab-cyan">σ({formatCondition(f.condition)})</div>
                  <RelationTable rows={f.rows} columns={cols} primaryKey={rel.primaryKey} maxHeight="220px" />
                </FragmentCard>
              ))}
            </div>
          </Panel>

          <Panel>
            <PanelTitle>Relational Algebra</PanelTitle>
            <div className="space-y-1.5 font-mono text-sm text-lab-text">
              {state.horizontalFragments.map((f) => (
                <div key={f.id}><span className="text-lab-lime">{f.name}</span> = {formatConditionAlgebra(f.condition, rel.name)}</div>
              ))}
              <div className="pt-2 text-lab-cyan">{rel.name} = {state.horizontalFragments.map((f) => f.name).join(' ∪ ')}</div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="lab-btn-cyan lab-btn" onClick={reconstruct}><Merge className="h-4 w-4" /> Reconstruct Relation</button>
            </div>
            {reconstructed && (
              <div className="mt-4">
                <div className="mb-2 font-mono text-xs text-lab-cyan">{rel.name} = {state.horizontalFragments.map((f) => f.name).join(' ∪ ')} → {reconstructed.length} tuples</div>
                <RelationTable rows={reconstructed} columns={cols} primaryKey={rel.primaryKey} maxHeight="280px" />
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
