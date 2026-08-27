import { useRef, useState } from 'react';
import { useStore } from '@/store';
import Panel, { PanelTitle, PanelDesc } from './Panel';
import { Download, Upload, FileText, FileJson, FileSpreadsheet, Printer } from 'lucide-react';
import type { ProjectState } from '@/types';
import { downloadFile, toCSV } from '@/lib/fragmentation';

export default function ExportPanel() {
  const { state, importState } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  const rel = state.relation;
  const cols = rel.columns.map((c) => c.name);

  const exportTableCSV = () => downloadFile(`${rel.name}.csv`, toCSV(rel.rows, cols), 'text/csv');
  const exportTableJSON = () => downloadFile(`${rel.name}.json`, JSON.stringify(rel, null, 2), 'application/json');

  const exportFragsCSV = () => {
    const parts: string[] = [];
    state.horizontalFragments.forEach((f) => {
      parts.push(`# ${f.name} — σ(${f.condition.column} ${f.condition.operator} '${f.condition.value}')`);
      parts.push(toCSV(f.rows, cols));
      parts.push('');
    });
    state.verticalFragments.forEach((f) => {
      parts.push(`# ${f.name} — π(${f.attributes.join(', ')})`);
      parts.push(toCSV(f.rows, f.attributes));
      parts.push('');
    });
    downloadFile(`${rel.name}_fragments.csv`, parts.join('\n'), 'text/csv');
  };

  const exportFragsJSON = () => {
    downloadFile(`${rel.name}_fragments.json`, JSON.stringify({
      horizontal: state.horizontalFragments,
      vertical: state.verticalFragments,
      hybridHorizontal: state.hybridHorizontal,
      hybridVertical: state.hybridVertical,
    }, null, 2), 'application/json');
  };

  const exportProject = () => {
    downloadFile(`${rel.name}_project.json`, JSON.stringify(state, null, 2), 'application/json');
  };

  const onImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string) as ProjectState;
        if (!parsed.relation || !parsed.relation.columns) throw new Error('Invalid project file');
        importState(parsed);
        setMsg('Project imported successfully.');
      } catch {
        setMsg('Import failed: invalid project file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const printReport = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    const rowsHTML = (rows: any[], headers: string[]) =>
      `<table border="1" cellpadding="6" style="border-collapse:collapse;font-family:monospace;font-size:12px"><thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${headers.map((h) => `<td>${r[h] ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

    const html = `<!doctype html><html><head><title>DDBMS Report — ${rel.name}</title><style>body{font-family:Arial;padding:24px;color:#111}h1,h2,h3{margin-top:18px}table{margin:8px 0 16px}.frag{border:1px solid #ccc;padding:10px;margin:8px 0;border-radius:6px}</style></head><body>
<h1>DDBMS Fragmentation Lab — Report</h1>
<h2>Relation: ${rel.name}</h2>
<p>Primary key: <b>${rel.primaryKey}</b> | Rows: ${rel.rows.length} | Attributes: ${cols.join(', ')}</p>
${rowsHTML(rel.rows, cols)}
<h2>Fragmentation Type: ${state.fragmentationType}</h2>
${state.horizontalFragments.map((f) => `<div class="frag"><h3>${f.name} — σ(${f.condition.column} ${f.condition.operator} '${f.condition.value}')</h3>${rowsHTML(f.rows, cols)}</div>`).join('')}
${state.verticalFragments.map((f) => `<div class="frag"><h3>${f.name} — π(${f.attributes.join(', ')})</h3>${rowsHTML(f.rows, f.attributes)}</div>`).join('')}
<h2>Allocation</h2>
<ul>${state.allocations.map((a) => `<li>${a.fragmentName} → ${state.sites.find((s) => s.id === a.siteId)?.name ?? a.siteId}</li>`).join('') || '<li>No allocations</li>'}</ul>
<h2>Replication</h2>
<ul>${state.replicas.map((r) => `<li>${r.fragmentName}: primary=${state.sites.find((s) => s.id === r.primarySiteId)?.name}, replicas=[${r.replicaSiteIds.map((id) => state.sites.find((s) => s.id === id)?.name).join(', ')}]</li>`).join('') || '<li>No replicas</li>'}</ul>
<script>window.onload=()=>window.print()</script>
</body></html>`;
    w.document.write(html);
    w.document.close();
  };

  return (
    <div className="space-y-5">
      <Panel>
        <PanelTitle>Export Current Table</PanelTitle>
        <PanelDesc>Download the active relation as CSV or JSON.</PanelDesc>
        <div className="flex flex-wrap gap-2">
          <button className="lab-btn" onClick={exportTableCSV}><FileSpreadsheet className="h-4 w-4" /> CSV</button>
          <button className="lab-btn" onClick={exportTableJSON}><FileJson className="h-4 w-4" /> JSON</button>
        </div>
      </Panel>

      <Panel>
        <PanelTitle>Export Fragments</PanelTitle>
        <PanelDesc>Export all horizontal, vertical, and hybrid fragments.</PanelDesc>
        <div className="flex flex-wrap gap-2">
          <button className="lab-btn" onClick={exportFragsCSV} disabled={!state.horizontalFragments.length && !state.verticalFragments.length}><FileSpreadsheet className="h-4 w-4" /> Fragments CSV</button>
          <button className="lab-btn" onClick={exportFragsJSON} disabled={!state.horizontalFragments.length && !state.verticalFragments.length}><FileJson className="h-4 w-4" /> Fragments JSON</button>
        </div>
      </Panel>

      <Panel>
        <PanelTitle>Export Project</PanelTitle>
        <PanelDesc>Export the complete project (tables, fragments, allocation, replication) as one JSON file.</PanelDesc>
        <div className="flex flex-wrap gap-2">
          <button className="lab-btn-accent lab-btn" onClick={exportProject}><Download className="h-4 w-4" /> Export Project JSON</button>
        </div>
      </Panel>

      <Panel>
        <PanelTitle>Import Project</PanelTitle>
        <PanelDesc>Load a previously exported project JSON file.</PanelDesc>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileRef} type="file" accept="application/json" onChange={onImport} className="hidden" />
          <button className="lab-btn-cyan lab-btn" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" /> Choose JSON File</button>
          {msg && <span className="font-mono text-sm text-lab-lime">{msg}</span>}
        </div>
      </Panel>

      <Panel>
        <PanelTitle>Print Report</PanelTitle>
        <PanelDesc>Generate a clean printable report with relation info, fragments, allocation, and replication.</PanelDesc>
        <button className="lab-btn" onClick={printReport}><Printer className="h-4 w-4" /> Print Report</button>
      </Panel>
    </div>
  );
}
