import { Database } from 'lucide-react';

export default function AppHeader() {
  return (
    <header className="border-b border-lab-border bg-lab-panel/60 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-lab-lime3/40 bg-lab-lime3/10 shadow-glow">
            <Database className="h-5 w-5 text-lab-lime" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
              DDBMS <span className="text-lab-lime">Fragmentation</span> Lab
            </h1>
            <p className="font-mono text-[11px] text-lab-muted sm:text-xs">
              v5 — horizontal / vertical / hybrid fragmentation — allocation — replication — distributed query processing
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
