import type { FormEvent } from 'react';
import { ArrowRightIcon, ClipboardPasteIcon, LoaderCircleIcon, SearchIcon, SparklesIcon } from 'lucide-react';

interface SearchPanelProps {
  query: string;
  isLoading: boolean;
  onQueryChange: (value: string) => void;
  onSubmit: () => void;
}

export function SearchPanel({ query, isLoading, onQueryChange, onSubmit }: SearchPanelProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) onQueryChange(text);
    } catch {
      // Clipboard read permission declined
    }
  }

  return (
    <section className="mx-auto w-full max-w-4xl px-4 pb-10 pt-12 text-center sm:px-6 sm:pt-16">
      <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-zinc-300">
        <SparklesIcon className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
        <span>Built for Creators & Editors</span>
      </div>

      <h1 className="text-balance text-4xl font-semibold tracking-[-0.035em] text-white sm:text-6xl sm:leading-[1.06]">
        Editors Nanban.
        <span className="mt-1 block text-zinc-400">
          Media, exactly how you want it.
        </span>
      </h1>

      <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-[17px]">
        Paste any YouTube video, playlist link, or search phrase. Choose crystal-clear MP4 or MP3, trim the exact duration you need, and save directly to your PC.
      </p>

      <form onSubmit={handleSubmit} className="mx-auto mt-8 max-w-3xl">
        <div className="flex flex-col gap-2 rounded-3xl border border-zinc-800 bg-zinc-900 p-2 shadow-2xl transition-all focus-within:border-orange-500/70 focus-within:ring-4 focus-within:ring-orange-500/15 sm:flex-row sm:items-center sm:rounded-full">
          <div className="relative flex min-w-0 flex-1 items-center">
            <SearchIcon className="pointer-events-none absolute left-4 h-4 w-4 text-zinc-400" aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              className="h-12 w-full rounded-full border-0 bg-transparent pl-11 pr-20 text-[15px] text-white outline-none placeholder:text-zinc-500"
              placeholder="Paste YouTube URL, playlist link, or search…"
              aria-label="YouTube URL, playlist URL, or search term"
              disabled={isLoading}
            />
            {!query && (
              <button
                type="button"
                onClick={handlePaste}
                className="absolute right-2 inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-700"
                title="Paste from clipboard">
                <ClipboardPasteIcon className="h-3.5 w-3.5 text-orange-400" />
                <span>Paste</span>
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading || !query.trim()}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-orange-500 px-6 text-sm font-semibold text-white shadow-lg shadow-orange-500/20 transition-all duration-150 ease-out hover:bg-orange-400 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none">
            {isLoading ? <LoaderCircleIcon className="h-4 w-4 animate-spin" /> : <ArrowRightIcon className="h-4 w-4" />}
            <span>{isLoading ? 'Fetching…' : 'Get Media'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
