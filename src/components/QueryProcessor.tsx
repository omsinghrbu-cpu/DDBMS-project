import { useMemo, useState } from 'react';
import { useStore } from '@/store';
import Panel, { PanelTitle, PanelDesc } from './Panel';
import RelationTable from './RelationTable';
import { Play, Search, Terminal } from 'lucide-react';
import type { Row } from '@/types';
import { evaluateCondition, filterRows, projectRows, unionRows, naturalJoin } from '@/lib/fragmentation';

export default function QueryProcessor() {
  const { state } = useStore();
  const rel = state.relation;
  const cols = rel.columns.map((c) => c.name);
  const [selectAttrs, setSelectAttrs] = useState<string[]>([]);
  const [whereCol, setWhereCol] = useState('');
  const [whereOp, setWhereOp] = useState('=');
  const [whereVal, setWhereVal] = useState('');
  const [joinFrag, setJoinFrag] = useState('');
  const [useUnion, setUseUnion] = useState(false);
  const [result, setResult] = useState<Row[] | null>(null);
  const [steps, setSteps] = useState<string[]>([]);
  const [plan, setPlan] = useState<string[]>([]);

  const allFrags = useMemo(() => {
    const out: { id: string; name: string; rows: Row[]; cols: string[] }[] = [];
    state.horizontalFragments.forEach((f) => out.push({ id: f.id, name: f.name, rows: f.rows, cols }));
    state.verticalFragments.forEach((f) => out.push({ id: f.id, name: f.name, rows: f.rows, cols: f.attributes }));
    return out;
  }, [state.horizontalFragments, state.verticalFragments, cols]);

  const run = () => {
    const s: string[] = [];
    const p: string[] = [];
    s.push(`Parse the query: SELECT ${selectAttrs.length ? selectAttrs.join(', ') : '*'} FROM ${rel.name}${whereCol ? ` WHERE ${whereCol} ${whereOp} '${whereVal}'` : ''}`);
    s.push(`Identify relevant attributes: ${selectAttrs.length ? selectAttrs.join(', ') : 'all'}`);
    const relevantFrags = whereCol
      ? allFrags.filter((f) => f.cols.includes(whereCol))
      : allFrags;
    s.push(`Identify relevant fragments: ${relevantFrags.length ? relevantFrags.map((f) => f.name).join(', ') : (allFrags.length ? allFrags.map((f) => f.name).join(', ') : 'none (using base relation)')}`);

    const fragLocations = relevantFrags.map((f) => {
      const alloc = state.allocations.find((a) => a.fragmentId === f.id);
      const rep = state.replicas.find((r) => r.fragmentId === f.id);
      const locs = [alloc?.siteId].filter(Boolean) as string[];
      if (rep) locs.push(...rep.replicaSiteIds);
      return `${f.name} → ${locs.map((id) => state.sites.find((s) => s.id === id)?.name ?? id).join(', ') || 'unallocated'}`;
    });
    s.push(`Identify fragment locations: ${fragLocations.length ? fragLocations.join(' | ') : 'no allocation'}`);
    p.push(...fragLocations);

    let baseRows: Row[] = rel.rows;
    if (relevantFrags.length && !useUnion) {
      baseRows = relevantFrags.reduce((acc, f) => unionRows(acc, f.rows, rel.primaryKey), [] as Row[]);
      s.push(`Execute local operations on fragments (union of ${relevantFrags.map((f) => f.name).join(', ')})`);
    } else if (useUnion && state.horizontalFragments.length) {
      baseRows = state.horizontalFragments.reduce((acc, f) => unionRows(acc, f.rows, rel.primaryKey), [] as Row[]);
      s.push(`Execute UNION over horizontal fragments: ${state.horizontalFragments.map((f) => f.name).join(' ∪ ')}`);
    } else {
      s.push(`Execute local operations on base relation ${rel.name}`);
    }

    if (whereCol && whereVal) {
      baseRows = filterRows(baseRows, { column: whereCol, operator: whereOp as any, value: whereVal });
      s.push(`Apply WHERE: σ(${whereCol} ${whereOp} '${whereVal}') → ${baseRows.length} rows`);
    }

    if (joinFrag) {
      const jf = allFrags.find((f) => f.id === joinFrag);
      if (jf) {
        baseRows = naturalJoin(baseRows, jf.rows, rel.primaryKey);
        s.push(`Apply JOIN with ${jf.name} on ${rel.primaryKey} → ${baseRows.length} rows`);
      }
    }

    if (selectAttrs.length) {
      baseRows = projectRows(baseRows, selectAttrs);
      s.push(`Apply PROJECT: π(${selectAttrs.join(', ')}) → ${baseRows.length} rows`);
    }

    s.push(`Combine distributed results → ${baseRows.length} rows`);
    s.push(`Display final result: ${baseRows.length} row(s)`);
    setSteps(s);
    setPlan(p);
    setResult(baseRows);
  };

  const toggleAttr = (c: string) =>
    setSelectAttrs((prev) => prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]);

  const resultCols = selectAttrs.length ? selectAttrs : cols;

  return (
    <div className="space-y-5">
      <Panel>
        <PanelTitle>Distributed Query Processing</PanelTitle>
        <PanelDesc>A safe educational query simulator supporting SELECT, WHERE, PROJECT, JOIN, and UNION over fragments.</PanelDesc>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs text-lab-muted">SELECT (project attributes)</label>
            <div className="flex flex-wrap gap-1.5">
              {cols.map((c) => (
                <button key={c} onClick={() => toggleAttr(c)} className={`lab-chip ${selectAttrs.includes(c) ? 'border-lab-lime3/60 bg-lab-lime3/15 text-lab-lime' : 'border-lab-border bg-lab-panel text-lab-text2'}`}>
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-lab-muted">WHERE column</label>
              <select className="lab-input w-full" value={whereCol} onChange={(e) => setWhereCol(e.target.value)}>
                <option value="">— none —</option>
                {cols.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-lab-muted">Operator</label>
              <select className="lab-input w-full" value={whereOp} onChange={(e) => setWhereOp(e.target.value)}>
                {['=', '!=', '>', '<', '>=', '<='].map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-lab-muted">Value</label>
              <input className="lab-input w-full" placeholder="value" value={whereVal} onChange={(e) => setWhereVal(e.target.value)} />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-lab-muted">JOIN with fragment</label>
              <select className="lab-input w-full" value={joinFrag} onChange={(e) => setJoinFrag(e.target.value)}>
                <option value="">— none —</option>
                {allFrags.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm text-lab-text2">
                <input type="checkbox" checked={useUnion} onChange={(e) => setUseUnion(e.target.checked)} className="accent-lab-lime" />
                Use UNION of horizontal fragments
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-lab-border bg-black/40 p-3 font-mono text-sm text-lab-lime">
            <span className="text-lab-muted">SELECT </span>{selectAttrs.length ? selectAttrs.join(', ') : '*'}
            <br />
            <span className="text-lab-muted">FROM </span>{rel.name}
            {whereCol && <><br /><span className="text-lab-muted">WHERE </span>{whereCol} {whereOp} '{whereVal}'</>}
            {joinFrag && <><br /><span className="text-lab-muted">JOIN </span>{allFrags.find((f) => f.id === joinFrag)?.name} <span className="text-lab-muted">ON</span> {rel.primaryKey}</>}
            {useUnion && <><br /><span className="text-lab-muted">UNION</span> horizontal fragments</>}
          </div>

          <button className="lab-btn-accent lab-btn" onClick={run}><Play className="h-4 w-4" /> Execute Query</button>
        </div>
      </Panel>

      {result !== null && (
        <>
          <Panel>
            <PanelTitle icon={<Terminal className="h-4 w-4 text-lab-lime" />}>Query Processing Steps</PanelTitle>
            <ol className="space-y-1.5">
              {steps.map((s, i) => (
                <li key={i} className="flex items-start gap-2 font-mono text-sm text-lab-text">
                  <span className="text-lab-lime">{i + 1}.</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </Panel>

          {plan.length > 0 && (
            <Panel>
              <PanelTitle icon={<Search className="h-4 w-4 text-lab-lime" />}>Query Execution Plan</PanelTitle>
              <div className="space-y-1 font-mono text-sm text-lab-cyan">
                {plan.map((p, i) => <div key={i}>{p}</div>)}
              </div>
            </Panel>
          )}

          <Panel>
            <PanelTitle>Final Result</PanelTitle>
            <RelationTable rows={result} columns={resultCols} primaryKey={selectAttrs.includes(rel.primaryKey) ? rel.primaryKey : undefined} />
          </Panel>
        </>
      )}
    </div>
  );
}
