import type { HorizontalCondition, Row, Relation, Operator } from '@/types';

export function compareValues(a: string, b: string, op: Operator): boolean {
  const an = parseFloat(a);
  const bn = parseFloat(b);
  const bothNumeric = !isNaN(an) && !isNaN(bn);
  const x = bothNumeric ? an : a;
  const y = bothNumeric ? bn : b;
  switch (op) {
    case '=': return x === y;
    case '!=': return x !== y;
    case '>': return x > y;
    case '<': return x < y;
    case '>=': return x >= y;
    case '<=': return x <= y;
  }
}

export function evaluateCondition(row: Row, cond: HorizontalCondition): boolean {
  const cell = row[cond.column];
  if (cell === undefined) return false;
  return compareValues(cell, cond.value, cond.operator);
}

export function filterRows(rows: Row[], cond: HorizontalCondition): Row[] {
  return rows.filter((r) => evaluateCondition(r, cond));
}

export function projectRows(rows: Row[], attrs: string[]): Row[] {
  return rows.map((r) => {
    const out: Row = {};
    for (const a of attrs) out[a] = r[a] ?? '';
    return out;
  });
}

export function unionRows(a: Row[], b: Row[], key: string): Row[] {
  const seen = new Set<string>();
  const out: Row[] = [];
  for (const r of [...a, ...b]) {
    const k = r[key];
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(r);
  }
  return out;
}

export function naturalJoin(a: Row[], b: Row[], key: string): Row[] {
  const bMap = new Map<string, Row>();
  for (const r of b) bMap.set(r[key], r);
  const out: Row[] = [];
  for (const ra of a) {
    const rb = bMap.get(ra[key]);
    if (rb) out.push({ ...rb, ...ra });
  }
  return out;
}

export function formatCondition(cond: HorizontalCondition): string {
  const val = isNaN(parseFloat(cond.value)) ? `'${cond.value}'` : cond.value;
  return `${cond.column} ${cond.operator} ${val}`;
}

export function formatConditionAlgebra(cond: HorizontalCondition, rel: string): string {
  const val = isNaN(parseFloat(cond.value)) ? `'${cond.value}'` : cond.value;
  return `σ(${cond.column} ${cond.operator} ${val})(${rel})`;
}

export function columnNames(rel: Relation): string[] {
  return rel.columns.map((c) => c.name);
}

export function uniqueId(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function toCSV(rows: Row[], headers: string[]): string {
  const esc = (v: string) => {
    if (v.includes(',') || v.includes('"') || v.includes('\n')) {
      return `"${v.replace(/"/g, '""')}"`;
    }
    return v;
  };
  const lines = [headers.join(',')];
  for (const r of rows) {
    lines.push(headers.map((h) => esc(r[h] ?? '')).join(','));
  }
  return lines.join('\n');
}

export function downloadFile(filename: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
