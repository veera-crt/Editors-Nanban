import { useEffect, useRef, useState } from 'react';
import { AlertCircleIcon, ArchiveIcon, FilmIcon, Music2Icon, ScissorsIcon } from 'lucide-react';
import { Header } from './components/Header';
import { MediaResult } from './components/MediaResult';
import { QueueDrawer } from './components/QueueDrawer';
import { SearchPanel } from './components/SearchPanel';
import type { DownloadTask, FormatOption, MediaInfo, TrimRange } from './types/media';
import { checkBackend, createDownload, fetchMediaInfo, fetchProgress, triggerBrowserDownload } from './utils/api';

const highlights = [
  {
    icon: FilmIcon,
    accent: 'text-orange-400',
    title: 'Up to 1080p MP4',
    description: 'Sharp video exports ready for your timeline.'
  },
  {
    icon: Music2Icon,
    accent: 'text-emerald-400',
    title: '320 kbps MP3',
    description: 'Clean audio extraction with zero extra tools.'
  },
  {
    icon: ScissorsIcon,
    accent: 'text-orange-400',
    title: 'Precision Clip Trim',
    description: 'Cut only the exact start and end seconds you want.'
  },
  {
    icon: ArchiveIcon,
    accent: 'text-emerald-400',
    title: 'Playlists to .ZIP',
    description: 'Download full playlists bundled in one click.'
  }
];

export function App() {
  const [query, setQuery] = useState('');
  const [media, setMedia] = useState<MediaInfo | null>(null);
  const [tasks, setTasks] = useState<DownloadTask[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState('');
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const openedTasks = useRef(new Set<string>());

  useEffect(() => {
    const controller = new AbortController();
    checkBackend(controller.signal).then(setIsConnected);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const hasActiveTasks = tasks.some((task) => !['completed', 'failed'].includes(task.status));
    if (!hasActiveTasks) return;

    const poll = window.setInterval(async () => {
      const activeTasks = tasks.filter((task) => !['completed', 'failed'].includes(task.status));
      const updates = await Promise.all(
        activeTasks.map(async (task) => {
          try {
            return { id: task.id, progress: await fetchProgress(task.id) };
          } catch (pollError) {
            return {
              id: task.id,
              progress: {
                status: 'failed' as const,
                progress: task.progress,
                speed: '—',
                detail: pollError instanceof Error ? pollError.message : 'Progress check failed'
              }
            };
          }
        })
      );

      setTasks((current) =>
        current.map((task) => {
          const update = updates.find((item) => item.id === task.id);
          if (!update) return task;
          return { ...task, ...update.progress };
        })
      );
    }, 1000);

    return () => window.clearInterval(poll);
  }, [tasks]);

  useEffect(() => {
    for (const task of tasks) {
      if (task.status === 'completed' && !openedTasks.current.has(task.id)) {
        openedTasks.current.add(task.id);
        triggerBrowserDownload(task.id, task.fileName);
      }
    }
  }, [tasks]);

  async function handleFetchInfo(overrideQuery?: string) {
    const value = (overrideQuery ?? query).trim();
    if (!value) return;
    if (overrideQuery !== undefined) {
      setQuery(overrideQuery);
    }
    setIsFetching(true);
    setError('');
    setMedia(null);
    try {
      const result = await fetchMediaInfo(value);
      setMedia(result);
      setIsConnected(true);
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : 'Unable to fetch media information.');
      setIsConnected(false);
    } finally {
      setIsFetching(false);
    }
  }

  async function handleDownload(option: FormatOption, trim?: TrimRange) {
    if (!media) return;
    setIsStarting(true);
    setError('');
    try {
      const taskId = await createDownload(media.url || query.trim(), option.format, option.quality, trim);
      const clipDetail = trim?.startTime || trim?.endTime
        ? `${option.label} (${trim.startTime || '0:00'}–${trim.endTime || 'end'})`
        : option.label;
      setTasks((current) => [
        {
          id: taskId,
          title: media.title,
          status: 'queued',
          progress: 0,
          speed: '—',
          detail: media.kind === 'playlist' ? 'Preparing playlist' : clipDetail
        },
        ...current
      ]);
      setIsConnected(true);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : 'Unable to start the download.');
      setIsConnected(false);
    } finally {
      setIsStarting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      <Header isConnected={isConnected} />

      <main className="flex-1">
        <SearchPanel
          query={query}
          isLoading={isFetching}
          onQueryChange={setQuery}
          onSubmit={() => handleFetchInfo()}
        />

        {error && (
          <div className="mx-auto mb-8 flex w-[calc(100%-2rem)] max-w-3xl items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3.5 text-sm text-red-300 sm:w-auto">
            <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <div>
              <p className="font-semibold text-red-200">Unable to process request</p>
              <p className="mt-0.5 text-red-300/90">{error}</p>
            </div>
          </div>
        )}

        {media ? (
          <MediaResult
            media={media}
            isStarting={isStarting}
            onDownload={handleDownload}
            onSelectPlaylistItem={(itemUrl) => handleFetchInfo(itemUrl)}
          />
        ) : !isFetching && !error ? (
          <section className="mx-auto max-w-5xl px-4 pb-20 pt-2 sm:px-6 lg:px-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {highlights.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5 transition-transform duration-200 hover:-translate-y-0.5 hover:border-zinc-700">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-800">
                      <Icon className={`h-5 w-5 ${item.accent}`} aria-hidden="true" />
                    </div>
                    <h2 className="mt-4 text-sm font-semibold tracking-tight text-white">{item.title}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}
      </main>

      <footer className="border-t border-zinc-800 bg-zinc-950 py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-zinc-400 sm:flex-row sm:px-6 lg:px-8">
          <p className="font-medium text-white">
            Editors Nanban <span className="text-zinc-400">| Developed by Veerapandi_cybersecurity</span>
          </p>
          <p className="text-zinc-500">Fast local media studio for Windows</p>
        </div>
      </footer>

      <QueueDrawer tasks={tasks} />
    </div>
  );
}
