import { useState } from 'react';
import { CheckCircle2Icon, ChevronDownIcon, DownloadCloudIcon, FolderDownIcon, LoaderCircleIcon, XCircleIcon } from 'lucide-react';
import type { DownloadTask } from '../types/media';
import { saveFileToFinder, triggerBrowserDownload } from '../utils/api';

interface QueueDrawerProps {
  tasks: DownloadTask[];
}

const statusLabels: Record<DownloadTask['status'], string> = {
  queued: 'Queued',
  downloading: 'Downloading',
  converting: 'Converting to MP3',
  remuxing: 'Finalizing MP4',
  zipping: 'Packaging ZIP',
  completed: 'Ready',
  failed: 'Failed'
};

export function QueueDrawer({ tasks }: QueueDrawerProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [savingTaskId, setSavingTaskId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string>('');

  if (tasks.length === 0) return null;
  const activeCount = tasks.filter((task) => !['completed', 'failed'].includes(task.status)).length;

  async function handleSaveToFinder(task: DownloadTask) {
    setSaveError('');
    setSavingTaskId(task.id);
    try {
      await saveFileToFinder(task.id, task.fileName || task.title);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setSaveError(err instanceof Error ? err.message : 'Failed to save file.');
      triggerBrowserDownload(task.id, task.fileName);
    } finally {
      setSavingTaskId(null);
    }
  }

  return (
    <aside
      className="fixed bottom-4 right-4 z-40 w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-[22px] border border-zinc-700/80 bg-zinc-900/95 shadow-2xl backdrop-blur-2xl sm:bottom-6 sm:right-6"
      aria-label="Download queue">
      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors duration-150 ease-out hover:bg-zinc-800/60"
        aria-expanded={isOpen}>
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400">
            <DownloadCloudIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight text-white">Downloads</p>
            <p className="text-xs text-zinc-400">
              {activeCount > 0 ? `${activeCount} in progress` : 'All exports complete'}
            </p>
          </div>
        </div>
        <ChevronDownIcon
          className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ease-out ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="max-h-[360px] space-y-2.5 overflow-y-auto border-t border-zinc-800 p-3">
          {saveError && <p className="rounded-xl bg-red-500/15 px-3 py-2 text-xs text-red-400">{saveError}</p>}
          {tasks.map((task) => (
            <div key={task.id} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 shrink-0">
                  {task.status === 'completed' ? (
                    <CheckCircle2Icon className="h-4 w-4 text-emerald-400" />
                  ) : task.status === 'failed' ? (
                    <XCircleIcon className="h-4 w-4 text-red-400" />
                  ) : (
                    <LoaderCircleIcon className="h-4 w-4 animate-spin text-orange-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-white">{task.title}</p>
                  <div className="mt-1 flex items-center justify-between gap-3 text-[11px]">
                    <span
                      className={
                        task.status === 'failed'
                          ? 'font-medium text-red-400'
                          : task.status === 'completed'
                          ? 'font-medium text-emerald-400'
                          : 'text-zinc-400'
                      }>
                      {statusLabels[task.status]}
                    </span>
                    <span className="whitespace-nowrap tabular-nums text-zinc-400">{task.speed}</span>
                  </div>
                </div>
              </div>

              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                <div
                  className={`h-full rounded-full transition-[width,background-color] duration-300 ease-out ${
                    task.status === 'failed' ? 'bg-red-500' : task.status === 'completed' ? 'bg-emerald-500' : 'bg-orange-500'
                  }`}
                  style={{ width: `${task.status === 'completed' ? 100 : task.progress}%` }}
                />
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-3 text-[11px] text-zinc-400">
                <span className="truncate">{task.detail ?? `Task ${task.id.slice(0, 8)}`}</span>
                <span className="shrink-0 tabular-nums font-medium text-zinc-300">
                  {Math.round(task.status === 'completed' ? 100 : task.progress)}%
                </span>
              </div>

              {task.status === 'completed' && (
                <div className="mt-2.5 border-t border-zinc-800 pt-2.5">
                  <button
                    type="button"
                    onClick={() => handleSaveToFinder(task)}
                    disabled={savingTaskId === task.id}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-60">
                    {savingTaskId === task.id ? (
                      <LoaderCircleIcon className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FolderDownIcon className="h-3.5 w-3.5" />
                    )}
                    <span>{savingTaskId === task.id ? 'Saving…' : 'Save to Finder…'}</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
