import type { Row } from '@/types';

interface Props {
  rows: Row[];
  columns: string[];
  primaryKey?: string;
  highlightRow?: (row: Row, index: number) => boolean;
  highlightCol?: (col: string) => boolean;
  maxHeight?: string;
  emptyText?: string;
}

export default function RelationTable({
  rows,
  columns,
  primaryKey,
  highlightRow,
  highlightCol,
  maxHeight = '320px',
  emptyText = 'No rows',
}: Props) {
  return (
    <div
      className="overflow-auto rounded-lg border border-lab-border bg-lab-bg/60"
      style={{ maxHeight }}
    >
      <table className="w-full border-collapse text-left">
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c}
                className={`lab-th ${highlightCol?.(c) ? 'text-lab-lime bg-lab-lime3/10' : ''} ${c === primaryKey ? 'text-lab-cyan' : ''}`}
              >
                {c}
                {c === primaryKey && <span className="ml-1 text-[9px] text-lab-cyan/70">PK</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="lab-td text-center text-lab-muted py-6">
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((r, i) => {
              const hl = highlightRow?.(r, i);
              return (
                <tr
                  key={i}
                  className={`transition-colors ${hl ? 'bg-lab-lime3/10' : 'hover:bg-lab-panel2/50'}`}
                >
                  {columns.map((c) => (
                    <td
                      key={c}
                      className={`lab-td ${hl ? 'text-lab-lime' : ''} ${c === primaryKey ? 'text-lab-cyan' : ''}`}
                    >
                      {r[c] ?? ''}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
