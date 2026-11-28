import { ScissorsIcon, ShieldCheckIcon } from 'lucide-react';
import { API_BASE_URL } from '../utils/api';

interface HeaderProps {
  isConnected: boolean | null;
}

export function Header({ isConnected }: HeaderProps) {
  const statusLabel = isConnected === null ? 'Connecting…' : isConnected ? 'Local Engine Ready' : 'Engine Offline';

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-orange-500/40 bg-zinc-900 text-orange-400 shadow-sm">
            <ScissorsIcon className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="truncate text-[15px] font-semibold tracking-[-0.02em] text-white">
              Editors Nanban
            </span>
            <span className="hidden truncate text-xs text-zinc-400 sm:inline">
              | Developed by Veerapandi_cybersecurity
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1"
            title={API_BASE_URL}>
            <span
              className={`h-2 w-2 rounded-full ${
                isConnected ? 'bg-emerald-500' : isConnected === false ? 'bg-red-500' : 'animate-pulse bg-orange-400'
              }`}
            />
            <span className="whitespace-nowrap text-[11px] font-medium text-zinc-200">{statusLabel}</span>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/15 px-3 py-1 text-[11px] font-medium text-orange-300 md:flex">
            <ShieldCheckIcon className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
            <span>Veerapandi_cybersecurity</span>
          </div>
        </div>
      </div>
    </header>
  );
}
