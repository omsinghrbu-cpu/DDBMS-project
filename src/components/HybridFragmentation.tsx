import { useState } from 'react';
import { useStore } from '@/store';
import Panel, { PanelTitle, PanelDesc } from './Panel';
import RelationTable from './RelationTable';
import FragmentCard from './FragmentCard';
import { Plus, Play, RotateCcw, ArrowRight, ArrowDown } from 'lucide-react';
import type { HorizontalCondition, HorizontalFragment, Operator, VerticalFragment, Row } from '@/types';
import { evaluateCondition, filterRows, formatConditionAlgebra, naturalJoin, projectRows, uniqueId } from '@/lib/fragmentation';

const OPERATORS: Operator[] = ['=', '!=', '>', '<', '>=', '<='];

interface HDraft {
  id: string;
  name: string;
  condition: HorizontalCondition;
}
interface VDraft {
  id: string;
  name: string;
  attributes: string[];
}

export default function HybridFragmentation() {
  const { state, setState } = useStore();
  const rel = state.relation;
  const cols = rel.columns.map((c) => c.name);
  const nonKey = cols.filter((c) => c !== rel.primaryKey);
  const [order, setOrder] = useState<'hv' | 'vh'>(state.hybridOrder);
  const [hDrafts, setHDrafts] = useState<HDraft[]>(
    state.hybridHorizontal.length
      ? state.hybridHorizontal.map((f) => ({ id: f.id, name: f.name, condition: f.condition }))
      : [{ id: uniqueId('hf'), name: 'HF1', condition: { column: cols[0], operator: '=', value: '' } }]
  );
  const [vDrafts, setVDrafts] = useState<VDraft[]>(
    state.hybridVertical.length
      ? state.hybridVertical.map((f) => ({ id: f.id, name: f.name, attributes: f.attributes.filter((a) => a !== rel.primaryKey) }))
      : [{ id: uniqueId('vf'), name: 'VF1', attributes: [] }, { id: uniqueId('vf'), name: 'VF2', attributes: [] }]
  );
  const [selVGroup, setSelVGroup] = useState(vDrafts[0]?.id ?? '');

  const addH = () => setHDrafts([...hDrafts, { id: uniqueId('hf'), name: `HF${hDrafts.length + 1}`, condition: { column: cols[0], operator: '=', value: '' } }]);
  const addV = () => setVDrafts([...vDrafts, { id: uniqueId('vf'), name: `VF${vDrafts.length + 1}`, attributes: [] }]);

  const assignAttr = (col: string) => {
    setVDrafts((gs) => gs.map((g) => {
      if (g.id === selVGroup) return { ...g, attributes: [...g.attributes.filter((a) => a !== col), col] };
      return { ...g, attributes: g.attributes.filter((a) => a !== col) };
    }));
  };

  const create = () => {
    const hFrags: HorizontalFragment[] = hDrafts.map((d) => ({
      id: d.id, name: d.name, condition: d.condition, rows: filterRows(rel.rows, d.condition),
    }));
    const vFrags: VerticalFragment[] = vDrafts.map((g) => ({
      id: g.id, name: g.name, attributes: [rel.primaryKey, ...g.attributes], rows: projectRows(rel.rows, [rel.primaryKey, ...g.attributes]),
    }));
    setState((p) => ({
      ...p,
      fragmentationType: 'hybrid',
      hybridOrder: order,
      hybridHorizontal: hFrags,
      hybridVertical: vFrags,
      horizontalFragments: [],
      verticalFragments: [],
      allocations: [],
      replicas: [],
    }));
  };

  const reset = () => {
    setHDrafts([{ id: uniqueId('hf'), name: 'HF1', condition: { column: cols[0], operator: '=', value: '' } }]);
    setVDrafts([{ id: uniqueId('vf'), name: 'VF1', attributes: [] }, { id: uniqueId('vf'), name: 'VF2', attributes: [] }]);
    setState((p) => ({ ...p, fragmentationType: 'none', hybridHorizontal: [], hybridVertical: [] }));
  };

  // Compute final fragments based on order
  const finalFrags = (() => {
    if (!state.hybridHorizontal.length || !state.hybridVertical.length) return [];
    const out: { name: string; rows: Row[]; cols: string[] }[] = [];
    if (order === 'hv') {
      for (const h of state.hybridHorizontal) {
        for (const v of state.hybridVertical) {
          out.push({
            name: `${h.name}_${v.name}`,
            cols: v.attributes,
            rows: projectRows(h.rows, v.attributes),
          });
        }
      }
    } else {
      for (const v of state.hybridVertical) {
        for (const h of state.hybridHorizontal) {
          out.push({
            name: `${v.name}_${h.name}`,
            cols: v.attributes,
            rows: projectRows(filterRows(v.rows, h.condition), v.attributes),
          });
        }
      }
    }
    return out;
  })();

  return (
    <div className="space-y-5">
      <Panel>
        <PanelTitle>Hybrid Fragmentation</PanelTitle>
        <PanelDesc>Combine horizontal and vertical fragmentation. Choose the order: horizontal→vertical or vertical→horizontal.</PanelDesc>

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <span className="text-xs text-lab-muted">Order:</span>
          <div className="flex rounded-lg border border-lab-border overflow-hidden">
            <button onClick={() => setOrder('hv')} className={`px-3 py-1.5 text-sm font-mono ${order === 'hv' ? 'bg-lab-lime3/15 text-lab-lime' : 'text-lab-text2'}`}>Horizontal → Vertical</button>
            <button onClick={() => setOrder('vh')} className={`px-3 py-1.5 text-sm font-mono ${order === 'vh' ? 'bg-lab-lime3/15 text-lab-lime' : 'text-lab-text2'}`}>Vertical → Horizontal</button>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs font-mono text-lab-cyan">
          <span className="rounded border border-lab-border bg-lab-panel2 px-2 py-1">Original Relation</span>
          <ArrowRight className="hidden sm:block h-3 w-3" /><ArrowDown className="sm:hidden h-3 w-3" />
          <span className="rounded border border-lab-border bg-lab-panel2 px-2 py-1">{order === 'hv' ? 'Horizontal σ' : 'Vertical π'}</span>
          <ArrowRight className="hidden sm:block h-3 w-3" /><ArrowDown className="sm:hidden h-3 w-3" />
          <span className="rounded border border-lab-border bg-lab-panel2 px-2 py-1">Intermediate</span>
          <ArrowRight className="hidden sm:block h-3 w-3" /><ArrowDown className="sm:hidden h-3 w-3" />
          <span className="rounded border border-lab-border bg-lab-panel2 px-2 py-1">{order === 'hv' ? 'Vertical π' : 'Horizontal σ'}</span>
          <ArrowRight className="hidden sm:block h-3 w-3" /><ArrowDown className="sm:hidden h-3 w-3" />
          <span className="rounded border border-lab-border bg-lab-panel2 px-2 py-1">Final Fragments</span>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white">{order === 'hv' ? 'Step 1: Horizontal' : 'Step 2: Horizontal'}</h4>
              <button className="lab-btn px-2 py-1 text-xs" onClick={addH}><Plus className="h-3 w-3" /> Add</button>
            </div>
            {hDrafts.map((d) => (
              <div key={d.id} className="rounded-lg border border-lab-border bg-lab-panel2/50 p-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input className="lab-input w-20 font-bold" value={d.name} onChange={(e) => setHDrafts(hDrafts.map((x) => x.id === d.id ? { ...x, name: e.target.value } : x))} />
                  <select className="lab-input" value={d.condition.column} onChange={(e) => setHDrafts(hDrafts.map((x) => x.id === d.id ? { ...x, condition: { ...x.condition, column: e.target.value } } : x))}>
                    {cols.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select className="lab-input w-16" value={d.condition.operator} onChange={(e) => setHDrafts(hDrafts.map((x) => x.id === d.id ? { ...x, condition: { ...x.condition, operator: e.target.value as Operator } } : x))}>
                    {OPERATORS.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                  <input className="lab-input flex-1 min-w-[80px]" placeholder="value" value={d.condition.value} onChange={(e) => setHDrafts(hDrafts.map((x) => x.id === d.id ? { ...x, condition: { ...x.condition, value: e.target.value } } : x))} />
                </div>
                <div className="mt-1 font-mono text-[11px] text-lab-cyan">{formatConditionAlgebra(d.condition, rel.name)}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white">{order === 'hv' ? 'Step 2: Vertical' : 'Step 1: Vertical'}</h4>
              <div className="flex gap-2">
                <select className="lab-input text-xs" value={selVGroup} onChange={(e) => setSelVGroup(e.target.value)}>
                  {vDrafts.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
                <button className="lab-btn px-2 py-1 text-xs" onClick={addV}><Plus className="h-3 w-3" /> Add</button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {nonKey.map((c) => {
                const inG = vDrafts.find((g) => g.attributes.includes(c));
                return (
                  <button key={c} onClick={() => assignAttr(c)} className={`lab-chip ${inG?.id === selVGroup ? 'border-lab-lime3/60 bg-lab-lime3/15 text-lab-lime' : inG ? 'border-lab-border2 bg-lab-panel2 text-lab-text' : 'border-lab-border bg-lab-panel text-lab-text2'}`}>
                    {c}{inG && <span className="text-[10px] text-lab-muted">→ {inG.name}</span>}
                  </button>
                );
              })}
            </div>
            {vDrafts.map((g) => (
              <div key={g.id} className="rounded-lg border border-lab-border bg-lab-panel2/50 p-2">
                <input className="lab-input w-20 font-bold mb-1" value={g.name} onChange={(e) => setVDrafts(vDrafts.map((x) => x.id === g.id ? { ...x, name: e.target.value } : x))} />
                <div className="font-mono text-[11px] text-lab-cyan">π({[rel.primaryKey, ...g.attributes].join(', ')})</div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button className="lab-btn-accent lab-btn" onClick={create}><Play className="h-4 w-4" /> Create Fragments</button>
          <button className="lab-btn" onClick={reset}><RotateCcw className="h-4 w-4" /> Reset</button>
        </div>
      </Panel>

      {finalFrags.length > 0 && (
        <>
          <Panel>
            <PanelTitle>Relational Algebra (per step)</PanelTitle>
            <div className="space-y-1.5 font-mono text-sm text-lab-text">
              {order === 'hv' ? (
                <>
                  {state.hybridHorizontal.map((h) => (
                    <div key={h.id}><span className="text-lab-lime">{h.name}</span> = {formatConditionAlgebra(h.condition, rel.name)}</div>
                  ))}
                  {state.hybridVertical.map((v) => (
                    <div key={v.id}><span className="text-lab-lime">{v.name}</span> = π({v.attributes.join(', ')})({rel.name})</div>
                  ))}
                  <div className="pt-2 text-lab-cyan">Final = {state.hybridVertical.map((v) => v.name).join(' × ')} ∘ {state.hybridHorizontal.map((h) => h.name).join(' ∪ ')}</div>
                </>
              ) : (
                <>
                  {state.hybridVertical.map((v) => (
                    <div key={v.id}><span className="text-lab-lime">{v.name}</span> = π({v.attributes.join(', ')})({rel.name})</div>
                  ))}
                  {state.hybridHorizontal.map((h) => (
                    <div key={h.id}><span className="text-lab-lime">{h.name}</span> = {formatConditionAlgebra(h.condition, rel.name)}</div>
                  ))}
                </>
              )}
            </div>
          </Panel>

          <Panel>
            <PanelTitle>Final Fragments</PanelTitle>
            <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
              {finalFrags.map((f, i) => (
                <FragmentCard key={i} name={f.name} meta={`${f.rows.length} rows`}>
                  <RelationTable rows={f.rows} columns={f.cols} primaryKey={rel.primaryKey} maxHeight="200px" />
                </FragmentCard>
              ))}
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
