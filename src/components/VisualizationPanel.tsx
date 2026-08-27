import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '@/store';
import Panel, { PanelTitle } from './Panel';
import RelationTable from './RelationTable';
import { ChevronLeft, ChevronRight, Play, Pause, RotateCcw, Gauge } from 'lucide-react';
import type { Row } from '@/types';
import { evaluateCondition, filterRows, projectRows, unionRows, naturalJoin } from '@/lib/fragmentation';

type Speed = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<Speed, number> = { slow: 1800, normal: 1000, fast: 500 };

interface Step {
  title: string;
  description: string;
  table?: { rows: Row[]; cols: string[]; highlightRow?: (r: Row) => boolean; highlightCol?: (c: string) => boolean };
}

export default function VisualizationPanel() {
  const { state } = useStore();
  const rel = state.relation;
  const cols = rel.columns.map((c) => c.name);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const timer = useRef<number | null>(null);

  const steps = useMemo<Step[]>(() => {
    const s: Step[] = [];
    s.push({
      title: 'Original Relation',
      description: `The ${rel.name} relation contains ${rel.rows.length} tuples.`,
      table: { rows: rel.rows, cols },
    });

    if (state.horizontalFragments.length) {
      s.push({
        title: 'Horizontal Fragmentation',
        description: 'Rows are split using selection σ conditions.',
        table: { rows: rel.rows, cols, highlightRow: (r) => state.horizontalFragments.some((f) => evaluateCondition(r, f.condition)) },
      });
      state.horizontalFragments.forEach((f) => {
        s.push({
          title: `Fragment ${f.name}`,
          description: `Rows where ${f.condition.column} ${f.condition.operator} '${f.condition.value}' are moved into ${f.name} (${f.rows.length} rows).`,
          table: { rows: f.rows, cols },
        });
      });
      s.push({
        title: 'Reconstruction',
        description: `${rel.name} = ${state.horizontalFragments.map((f) => f.name).join(' ∪ ')} (UNION).`,
        table: { rows: state.horizontalFragments.reduce((acc, f) => unionRows(acc, f.rows, rel.primaryKey), [] as Row[]), cols },
      });
    }

    if (state.verticalFragments.length) {
      s.push({
        title: 'Vertical Fragmentation',
        description: 'Columns are split using projection π. The key is added to every fragment.',
        table: { rows: rel.rows, cols, highlightCol: (c) => state.verticalFragments.some((f) => f.attributes.includes(c)) },
      });
      state.verticalFragments.forEach((f) => {
        s.push({
          title: `Fragment ${f.name}`,
          description: `π(${f.attributes.join(', ')})(${rel.name}) → ${f.rows.length} rows.`,
          table: { rows: f.rows, cols: f.attributes },
        });
      });
      let joined = state.verticalFragments[0].rows;
      for (let i = 1; i < state.verticalFragments.length; i++) joined = naturalJoin(joined, state.verticalFragments[i].rows, rel.primaryKey);
      s.push({
        title: 'Reconstruction',
        description: `${rel.name} = ${state.verticalFragments.map((f) => f.name).join(' ⋈ ')} (natural join on ${rel.primaryKey}).`,
        table: { rows: joined, cols },
      });
    }

    if (state.allocations.length) {
      s.push({
        title: 'Allocation',
        description: 'Fragments are assigned to distributed sites.',
      });
      state.allocations.forEach((a) => {
        const site = state.sites.find((x) => x.id === a.siteId);
        s.push({
          title: `${a.fragmentName} → ${site?.name ?? '?'}`,
          description: `Fragment ${a.fragmentName} is allocated to ${site?.name}.`,
        });
      });
    }

    if (state.replicas.length) {
      s.push({
        title: 'Replication',
        description: 'Copies of fragments are placed at additional sites.',
      });
      state.replicas.forEach((r) => {
        const primary = state.sites.find((s) => s.id === r.primarySiteId);
        s.push({
          title: `${r.fragmentName} replicated`,
          description: `Primary: ${primary?.name}. Replicas: ${r.replicaSiteIds.map((id) => state.sites.find((s) => s.id === id)?.name).join(', ') || 'none'}.`,
        });
      });
    }

    s.push({
      title: 'Distributed Database',
      description: 'The relation is now distributed across sites with fragments and replicas.',
    });

    return s;
  }, [state, rel, cols]);

  useEffect(() => {
    if (!playing) return;
    timer.current = window.setTimeout(() => {
      setStep((p) => {
        if (p >= steps.length - 1) { setPlaying(false); return p; }
        return p + 1;
      });
    }, SPEED_MS[speed]);
    return () => { if (timer.current) window.clearTimeout(timer.current); };
  }, [playing, step, speed, steps.length]);

  useEffect(() => { setStep(0); setPlaying(false); }, [steps.length]);

  const current = steps[step];
  const progress = steps.length > 1 ? (step / (steps.length - 1)) * 100 : 0;

  return (
    <div className="space-y-5">
      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <PanelTitle>Interactive Visualization</PanelTitle>
          <div className="flex items-center gap-1.5">
            <Gauge className="h-4 w-4 text-lab-muted" />
            {(['slow', 'normal', 'fast'] as Speed[]).map((sp) => (
              <button key={sp} onClick={() => setSpeed(sp)} className={`lab-chip ${speed === sp ? 'border-lab-lime3/60 bg-lab-lime3/15 text-lab-lime' : 'border-lab-border bg-lab-panel text-lab-text2'}`}>
                {sp}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-lab-panel2">
          <div className="h-full rounded-full bg-lab-lime3 transition-all" style={{ width: `${progress}%` }} />
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <button className="lab-btn" disabled={step === 0} onClick={() => { setPlaying(false); setStep((p) => Math.max(0, p - 1)); }}><ChevronLeft className="h-4 w-4" /> Prev</button>
          <button className="lab-btn-accent lab-btn" onClick={() => setPlaying((p) => !p)}>{playing ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Play</>}</button>
          <button className="lab-btn" disabled={step >= steps.length - 1} onClick={() => { setPlaying(false); setStep((p) => Math.min(steps.length - 1, p + 1)); }}>Next <ChevronRight className="h-4 w-4" /></button>
          <button className="lab-btn" onClick={() => { setPlaying(false); setStep(0); }}><RotateCcw className="h-4 w-4" /> Reset</button>
        </div>

        {current && (
          <div className="animate-fadeIn">
            <div className="mb-2 flex items-center gap-2">
              <span className="rounded-md border border-lab-lime3/40 bg-lab-lime3/10 px-2 py-0.5 font-mono text-xs text-lab-lime">Step {step + 1}/{steps.length}</span>
              <h3 className="text-base font-bold text-white">{current.title}</h3>
            </div>
            <p className="mb-4 max-w-3xl font-mono text-sm text-lab-text2">{current.description}</p>
            {current.table && (
              <RelationTable
                rows={current.table.rows}
                columns={current.table.cols}
                primaryKey={rel.primaryKey}
                highlightRow={current.table.highlightRow}
                highlightCol={current.table.highlightCol}
                maxHeight="360px"
              />
            )}
          </div>
        )}
      </Panel>
    </div>
  );
}
