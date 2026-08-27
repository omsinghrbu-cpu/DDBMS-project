import { useState } from 'react';
import { useStore } from '@/store';
import { uniqueId } from '@/lib/fragmentation';
import type { Column, Relation, Row } from '@/types';
import { X, Plus, Trash2, Save, RotateCcw, Download } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

const TYPES = ['int', 'text', 'float', 'bool', 'date'];

export default function TableEditor({ open, onClose }: Props) {
  const { state, setRelation } = useStore();
  const [name, setName] = useState(state.relation.name);
  const [columns, setColumns] = useState<Column[]>(structuredClone(state.relation.columns));
  const [rows, setRows] = useState<Row[]>(structuredClone(state.relation.rows));
  const [pk, setPk] = useState(state.relation.primaryKey);
  const [error, setError] = useState('');

  if (!open) return null;

  const colNames = columns.map((c) => c.name);

  const addColumn = () => {
    const n = `col${columns.length + 1}`;
    setColumns([...columns, { name: n, type: 'text' }]);
    setRows((rs) => rs.map((r) => ({ ...r, [n]: '' })));
  };
  const removeColumn = (idx: number) => {
    const col = columns[idx];
    const next = columns.filter((_, i) => i !== idx);
    setColumns(next);
    setRows((rs) => rs.map((r) => {
      const c = { ...r };
      delete c[col.name];
      return c;
    }));
    if (pk === col.name) setPk(next[0]?.name ?? '');
  };
  const renameColumn = (idx: number, newName: string) => {
    const old = columns[idx].name;
    setColumns((cs) => cs.map((c, i) => (i === idx ? { ...c, name: newName } : c)));
    setRows((rs) => rs.map((r) => {
      const { [old]: _v, ...rest } = r;
      return { ...rest, [newName]: r[old] ?? '' };
    }));
    if (pk === old) setPk(newName);
  };
  const changeType = (idx: number, type: string) =>
    setColumns((cs) => cs.map((c, i) => (i === idx ? { ...c, type } : c)));

  const addRow = () => {
    const r: Row = {};
    for (const c of columns) r[c.name] = '';
    setRows([...rows, r]);
  };
  const removeRow = (idx: number) => setRows(rows.filter((_, i) => i !== idx));
  const editCell = (rIdx: number, col: string, val: string) =>
    setRows((rs) => rs.map((r, i) => (i === rIdx ? { ...r, [col]: val } : r)));

  const save = () => {
    if (!name.trim()) return setError('Table must have a name.');
    if (columns.length < 1) return setError('Add at least one column.');
    if (rows.length < 1) return setError('Add at least one row.');
    if (!pk) return setError('Select a primary key.');
    const dupCols = new Set(colNames.filter((n, i) => colNames.indexOf(n) !== i));
    if (dupCols.size) return setError(`Duplicate column name(s): ${[...dupCols].join(', ')}`);
    const rel: Relation = { name: name.trim(), columns, primaryKey: pk, rows };
    setRelation(rel);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/70 p-4 no-print">
      <div className="lab-card my-8 w-full max-w-5xl p-5 animate-fadeIn">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="lab-section-title">Table Editor</h2>
          <button onClick={onClose} className="lab-btn"><X className="h-4 w-4" /></button>
        </div>

        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-lab-muted">Table name</label>
            <input className="lab-input w-full" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-lab-muted">Primary key</label>
            <select className="lab-input w-full" value={pk} onChange={(e) => setPk(e.target.value)}>
              {colNames.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button className="lab-btn" onClick={addColumn}><Plus className="h-4 w-4" /> Add Column</button>
            <button className="lab-btn" onClick={addRow}><Plus className="h-4 w-4" /> Add Row</button>
          </div>
        </div>

        <div className="mb-2 overflow-auto rounded-lg border border-lab-border" style={{ maxHeight: '420px' }}>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="lab-th w-10">#</th>
                {columns.map((c, i) => (
                  <th key={i} className="lab-th min-w-[140px]">
                    <div className="flex flex-col gap-1">
                      <input
                        className="lab-input"
                        value={c.name}
                        onChange={(e) => renameColumn(i, e.target.value)}
                      />
                      <div className="flex items-center gap-1">
                        <select className="lab-input flex-1 text-xs" value={c.type} onChange={(e) => changeType(i, e.target.value)}>
                          {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                        <button className="lab-btn-danger px-1.5" onClick={() => removeColumn(i)}><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri} className="hover:bg-lab-panel2/40">
                  <td className="lab-td text-center text-lab-muted">
                    <button className="lab-btn-danger px-1.5" onClick={() => removeRow(ri)}><Trash2 className="h-3.5 w-3.5" /></button>
                  </td>
                  {columns.map((c, ci) => (
                    <td key={ci} className="lab-td">
                      <input
                        className="lab-input w-full"
                        value={r[c.name] ?? ''}
                        onChange={(e) => editCell(ri, c.name, e.target.value)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {error && <p className="mb-3 text-sm text-rose-400">{error}</p>}

        <div className="flex flex-wrap gap-2">
          <button className="lab-btn-accent lab-btn" onClick={save}><Save className="h-4 w-4" /> Save Table</button>
          <button className="lab-btn" onClick={() => { setColumns([{ name: 'ID', type: 'int' }]); setRows([{ ID: '1' }]); setName('NEW_TABLE'); setPk('ID'); }}><RotateCcw className="h-4 w-4" /> Reset</button>
          <button className="lab-btn" onClick={onClose}><Download className="h-4 w-4" /> Cancel</button>
        </div>
      </div>
    </div>
  );
}
