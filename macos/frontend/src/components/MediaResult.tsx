import { useEffect, useMemo, useState } from 'react';
import { CalendarDaysIcon, Clock3Icon, DownloadIcon, FilmIcon, ListVideoIcon, Music2Icon, PlayIcon, RotateCcwIcon, ScissorsIcon, UserRoundIcon } from 'lucide-react';
import type { FormatOption, MediaInfo, TrimRange } from '../types/media';

const videoFormats: FormatOption[] = [
  { label: 'MP4 · 1080p', description: 'Full HD', format: 'mp4', quality: '1080' },
  { label: 'MP4 · 720p', description: 'HD', format: 'mp4', quality: '720' },
  { label: 'MP4 · Best', description: 'Original Max', format: 'mp4', quality: 'best' },
];

const audioFormats: FormatOption[] = [
  { label: 'MP3 · 320 kbps', description: 'Studio Audio', format: 'mp3', quality: '320' },
  { label: 'MP3 · 128 kbps', description: 'Compact', format: 'mp3', quality: '128' },
];

function parseDurationToSeconds(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed || trimmed === '—') return null;
  const parts = trimmed.split(':');
  if (parts.length > 3) return null;
  const nums = parts.map((part) => Number(part));
  if (nums.some((n) => !Number.isFinite(n) || n < 0)) return null;
  if (nums.length === 1) return nums[0];
  if (nums.length === 2) {
    if (nums[1] >= 60) return null;
    return nums[0] * 60 + nums[1];
  }
  if (nums[1] >= 60 || nums[2] >= 60) return null;
  return nums[0] * 3600 + nums[1] * 60 + nums[2];
}

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

interface MediaResultProps {
  media: MediaInfo;
  isStarting: boolean;
  onDownload: (option: FormatOption, trim?: TrimRange) => void;
  onSelectPlaylistItem?: (url: string) => void;
}

export function MediaResult({ media, isStarting, onDownload, onSelectPlaylistItem }: MediaResultProps) {
  const [mediaMode, setMediaMode] = useState<'mp4' | 'mp3'>('mp4');
  const [videoQuality, setVideoQuality] = useState<string>('1080');
  const [audioQuality, setAudioQuality] = useState<string>('320');
  const [trimEnabled, setTrimEnabled] = useState(false);
  const [startInput, setStartInput] = useState('0:00');
  const [endInput, setEndInput] = useState('');

  const selectedFormat = useMemo(() => {
    if (mediaMode === 'mp3') {
      return audioFormats.find((o) => o.quality === audioQuality) ?? audioFormats[0];
    }
    return videoFormats.find((o) => o.quality === videoQuality) ?? videoFormats[0];
  }, [mediaMode, videoQuality, audioQuality]);

  const isPlaylist = media.kind === 'playlist';
  const totalDurationSec = useMemo(() => parseDurationToSeconds(media.duration), [media.duration]);

  useEffect(() => {
    setTrimEnabled(false);
    setStartInput('0:00');
    setEndInput(totalDurationSec !== null ? formatSeconds(totalDurationSec) : '');
  }, [media.url, totalDurationSec]);

  const trimValidation = useMemo(() => {
    if (!trimEnabled || isPlaylist) {
      return { valid: true, error: '', clipLength: null as string | null, startSec: 0, endSec: totalDurationSec };
    }

    const startTrimmed = startInput.trim();
    const endTrimmed = endInput.trim();

    if (!startTrimmed && !endTrimmed) {
      return { valid: false, error: 'Enter a start or end time to trim.', clipLength: null, startSec: 0, endSec: totalDurationSec };
    }

    const parsedStart = startTrimmed ? parseDurationToSeconds(startTrimmed) : 0;
    if (parsedStart === null) {
      return { valid: false, error: 'Invalid start time. Use MM:SS or HH:MM:SS.', clipLength: null, startSec: 0, endSec: totalDurationSec };
    }

    const parsedEnd = endTrimmed ? parseDurationToSeconds(endTrimmed) : null;
    if (endTrimmed && parsedEnd === null) {
      return { valid: false, error: 'Invalid end time. Use MM:SS or HH:MM:SS.', clipLength: null, startSec: parsedStart, endSec: totalDurationSec };
    }

    if (totalDurationSec !== null && parsedStart >= totalDurationSec) {
      return { valid: false, error: `Start time must be before ${formatSeconds(totalDurationSec)}.`, clipLength: null, startSec: parsedStart, endSec: parsedEnd };
    }

    if (parsedEnd !== null && parsedEnd <= parsedStart) {
      return { valid: false, error: 'End time must be greater than start time.', clipLength: null, startSec: parsedStart, endSec: parsedEnd };
    }

    if (totalDurationSec !== null && parsedEnd !== null && parsedEnd > totalDurationSec) {
      return { valid: false, error: `End time cannot exceed ${formatSeconds(totalDurationSec)}.`, clipLength: null, startSec: parsedStart, endSec: parsedEnd };
    }

    const effectiveEnd = parsedEnd ?? totalDurationSec;
    const clipLength = effectiveEnd !== null ? formatSeconds(effectiveEnd - parsedStart) : null;

    return { valid: true, error: '', clipLength, startSec: parsedStart, endSec: effectiveEnd };
  }, [trimEnabled, isPlaylist, startInput, endInput, totalDurationSec]);

  function handleResetTrim() {
    setStartInput('0:00');
    setEndInput(totalDurationSec !== null ? formatSeconds(totalDurationSec) : '');
  }

  function handleDownloadClick() {
    if (!trimEnabled || isPlaylist) {
      onDownload(selectedFormat);
      return;
    }
    if (!trimValidation.valid) return;
    const startTime = startInput.trim() || '0:00';
    const endTime = endInput.trim() || undefined;
    onDownload(selectedFormat, { startTime, endTime });
  }

  const clipLabel = trimEnabled && !isPlaylist && trimValidation.valid
    ? `${startInput.trim() || '0:00'} – ${endInput.trim() || 'end'}`
    : null;

  return (
    <section className="mx-auto w-full max-w-5xl px-4 pb-24 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-[28px] border border-zinc-800 bg-zinc-900 shadow-2xl">
        <div className={`grid ${isPlaylist ? 'lg:grid-cols-[0.95fr_1.05fr]' : 'md:grid-cols-[1.05fr_0.95fr]'}`}>
          <div className="relative min-h-60 overflow-hidden bg-black md:min-h-[380px]">
            {media.thumbnail ? (
              <img src={media.thumbnail} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-zinc-500">
                {isPlaylist ? <ListVideoIcon className="h-14 w-14" /> : <PlayIcon className="h-14 w-14" />}
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 to-transparent" />
            <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-zinc-700 bg-black/80 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md">
              {isPlaylist ? <ListVideoIcon className="h-3.5 w-3.5 text-orange-400" /> : <Clock3Icon className="h-3.5 w-3.5 text-emerald-400" />}
              <span>{isPlaylist ? `${media.items.length} videos` : media.duration}</span>
            </div>
          </div>

          <div className="flex flex-col p-6 sm:p-8">
            <div className="mb-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1 text-[11px] font-semibold tracking-wide text-zinc-100">
                {isPlaylist ? <ListVideoIcon className="h-3.5 w-3.5 text-orange-400" /> : <PlayIcon className="h-3.5 w-3.5 text-orange-400" />}
                {isPlaylist ? 'PLAYLIST' : 'VIDEO'}
              </span>
              <h2 className="mt-3.5 line-clamp-3 text-xl font-semibold leading-snug tracking-[-0.02em] text-white sm:text-2xl">
                {media.title}
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-zinc-400">
                <span className="flex items-center gap-1.5">
                  <UserRoundIcon className="h-3.5 w-3.5 text-zinc-400" />
                  {media.channel}
                </span>
                {!isPlaylist && (
                  <span className="flex items-center gap-1.5">
                    <CalendarDaysIcon className="h-3.5 w-3.5 text-zinc-400" />
                    {media.publishedDate}
                  </span>
                )}
              </div>
            </div>

            {/* Format & Quality Selector */}
            <div className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400">Format & Quality</p>
              <div className="grid grid-cols-2 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
                <button
                  type="button"
                  onClick={() => setMediaMode('mp4')}
                  className={`flex items-center justify-center gap-2 rounded-[9px] py-2 text-xs font-semibold transition-all ${
                    mediaMode === 'mp4' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                  }`}>
                  <FilmIcon className={`h-3.5 w-3.5 ${mediaMode === 'mp4' ? 'text-orange-400' : ''}`} />
                  <span>Video (MP4)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMediaMode('mp3')}
                  className={`flex items-center justify-center gap-2 rounded-[9px] py-2 text-xs font-semibold transition-all ${
                    mediaMode === 'mp3' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
                  }`}>
                  <Music2Icon className={`h-3.5 w-3.5 ${mediaMode === 'mp3' ? 'text-emerald-400' : ''}`} />
                  <span>Audio (MP3)</span>
                </button>
              </div>

              {/* Quality Pills */}
              <div className="flex flex-wrap gap-2">
                {(mediaMode === 'mp4' ? videoFormats : audioFormats).map((opt) => {
                  const isActive =
                    mediaMode === 'mp4' ? opt.quality === videoQuality : opt.quality === audioQuality;
                  return (
                    <button
                      key={`${opt.format}:${opt.quality}`}
                      type="button"
                      onClick={() => (mediaMode === 'mp4' ? setVideoQuality(opt.quality) : setAudioQuality(opt.quality))}
                      className={`flex-1 rounded-xl border px-3 py-2 text-left transition-all ${
                        isActive
                          ? 'border-orange-500 bg-orange-500/15 text-white'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-800'
                      }`}>
                      <p className={`text-xs font-semibold ${isActive ? 'text-orange-400' : 'text-white'}`}>
                        {opt.label.replace('MP4 · ', '').replace('MP3 · ', '')}
                      </p>
                      <p className={`text-[10px] ${isActive ? 'text-orange-200/80' : 'text-zinc-400'}`}>{opt.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Trim Clip Section */}
            {!isPlaylist && (
              <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setTrimEnabled((value) => !value)}
                    className="flex items-center gap-2.5 text-left"
                    aria-expanded={trimEnabled}>
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                        trimEnabled ? 'bg-orange-500 text-white' : 'bg-zinc-800 text-zinc-300'
                      }`}>
                      <ScissorsIcon className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-white">Trim clip duration</span>
                        <span className="rounded-full border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                          Optional
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        {trimEnabled ? 'Only the selected section will be exported' : 'Cut a specific start & end part'}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={trimEnabled}
                    aria-label="Toggle trim clip duration"
                    onClick={() => setTrimEnabled((value) => !value)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-out ${
                      trimEnabled ? 'bg-emerald-500' : 'bg-zinc-700'
                    }`}>
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-out ${
                        trimEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {trimEnabled && (
                  <div className="mt-3.5 border-t border-zinc-800 pt-3.5">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="trim-start" className="mb-1 block text-[11px] font-medium text-zinc-400">
                          Start time
                        </label>
                        <input
                          id="trim-start"
                          type="text"
                          value={startInput}
                          onChange={(event) => setStartInput(event.target.value)}
                          placeholder="0:00"
                          className="h-9 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-medium tabular-nums text-white outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                        />
                      </div>
                      <div>
                        <label htmlFor="trim-end" className="mb-1 block text-[11px] font-medium text-zinc-400">
                          End time
                        </label>
                        <input
                          id="trim-end"
                          type="text"
                          value={endInput}
                          onChange={(event) => setEndInput(event.target.value)}
                          placeholder={totalDurationSec !== null ? formatSeconds(totalDurationSec) : 'e.g. 1:30'}
                          className="h-9 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-medium tabular-nums text-white outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                        />
                      </div>
                    </div>

                    {totalDurationSec !== null && totalDurationSec > 0 && (
                      <div className="mt-3 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-zinc-400">
                          <span>Start point</span>
                          <span className="tabular-nums font-medium text-orange-400">
                            {formatSeconds(Math.min(trimValidation.startSec, totalDurationSec))}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(1, totalDurationSec - 1)}
                          value={Math.min(trimValidation.startSec, Math.max(0, totalDurationSec - 1))}
                          onChange={(event) => {
                            const nextStart = Number(event.target.value);
                            setStartInput(formatSeconds(nextStart));
                            const currentEnd = parseDurationToSeconds(endInput) ?? totalDurationSec;
                            if (currentEnd <= nextStart) {
                              setEndInput(formatSeconds(Math.min(totalDurationSec, nextStart + 1)));
                            }
                          }}
                          className="h-1.5 w-full cursor-pointer accent-orange-500"
                        />

                        <div className="flex items-center justify-between text-[11px] text-zinc-400">
                          <span>End point</span>
                          <span className="tabular-nums font-medium text-emerald-400">
                            {formatSeconds(trimValidation.endSec ?? totalDurationSec)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={totalDurationSec}
                          value={Math.min(totalDurationSec, Math.max(1, trimValidation.endSec ?? totalDurationSec))}
                          onChange={(event) => {
                            const nextEnd = Number(event.target.value);
                            setEndInput(formatSeconds(nextEnd));
                            const currentStart = parseDurationToSeconds(startInput) ?? 0;
                            if (currentStart >= nextEnd) {
                              setStartInput(formatSeconds(Math.max(0, nextEnd - 1)));
                            }
                          }}
                          className="h-1.5 w-full cursor-pointer accent-emerald-500"
                        />
                      </div>
                    )}

                    <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                      {trimValidation.error ? (
                        <span className="font-medium text-red-400">{trimValidation.error}</span>
                      ) : (
                        <span className="text-zinc-300">
                          {trimValidation.clipLength ? `Selected duration: ${trimValidation.clipLength}` : 'Format: MM:SS or HH:MM:SS'}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={handleResetTrim}
                        className="inline-flex shrink-0 items-center gap-1 font-medium text-orange-400 hover:underline">
                        <RotateCcwIcon className="h-3 w-3" />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleDownloadClick}
              disabled={isStarting || !trimValidation.valid}
              className="mt-5 inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition-all duration-150 ease-out hover:bg-emerald-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none">
              {trimEnabled && !isPlaylist ? (
                <ScissorsIcon className="h-4 w-4" />
              ) : selectedFormat.format === 'mp3' ? (
                <Music2Icon className="h-4 w-4" />
              ) : (
                <DownloadIcon className="h-4 w-4" />
              )}
              <span>
                {isStarting
                  ? 'Preparing…'
                  : isPlaylist
                  ? 'Download Playlist (.ZIP)'
                  : clipLabel
                  ? `Download Clip (${clipLabel})`
                  : `Download ${selectedFormat.label}`}
              </span>
            </button>

            <p className="mt-3 text-center text-[11px] text-zinc-400">
              Processed locally on your Mac • Ready for Finder
            </p>
          </div>
        </div>

        {isPlaylist && media.items.length > 0 && (
          <div className="border-t border-zinc-800 bg-zinc-950/60 px-6 py-6 sm:px-8">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Playlist contents</h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Export everything as one ZIP above, or pick any track to trim individually.
                </p>
              </div>
              <span className="whitespace-nowrap rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-100">
                {media.items.length} tracks
              </span>
            </div>
            <div className="max-h-80 divide-y divide-zinc-800 overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900">
              {media.items.map((item, index) => (
                <div key={`${item.id}-${index}`} className="grid grid-cols-[28px_60px_1fr_auto_auto] items-center gap-3 p-3 transition-colors hover:bg-zinc-800/60">
                  <span className="text-center text-xs font-medium tabular-nums text-zinc-500">{index + 1}</span>
                  <div className="h-9 overflow-hidden rounded-lg bg-zinc-800">
                    {item.thumbnail && <img src={item.thumbnail} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">{item.title}</p>
                    <p className="mt-0.5 truncate text-xs text-zinc-400">{item.channel}</p>
                  </div>
                  <span className="whitespace-nowrap text-xs tabular-nums text-zinc-400">{item.duration}</span>
                  {onSelectPlaylistItem && (
                    <button
                      type="button"
                      onClick={() => onSelectPlaylistItem(item.url)}
                      className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:border-orange-500 hover:text-orange-400">
                      <ScissorsIcon className="h-3 w-3" />
                      <span>Trim</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
