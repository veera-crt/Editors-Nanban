import type { DownloadStatus, MediaInfo, MediaItem, TrimRange } from '../types/media';

export const API_BASE_URL = 'http://localhost:8000';

interface ProgressResponse {
  status: DownloadStatus;
  progress: number;
  speed: string;
  detail?: string;
  fileName?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readString(record: Record<string, unknown>, keys: string[], fallback = ''): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return fallback;
}

function readNumber(record: Record<string, unknown>, keys: string[], fallback = 0): number {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  }
  return fallback;
}

function readThumbnail(record: Record<string, unknown>): string {
  const direct = readString(record, ['thumbnail', 'thumbnail_url', 'image']);
  if (direct) return direct;
  const thumbnails = record.thumbnails;
  if (!Array.isArray(thumbnails)) return '';
  const candidate = [...thumbnails].reverse().find(isRecord);
  return candidate ? readString(candidate, ['url']) : '';
}

function formatDuration(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  const total = Math.max(0, Math.floor(value));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total % 3600 / 60);
  const seconds = total % 60;
  return hours > 0 ?
  `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}` :
  `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function normalizeItem(value: unknown, index: number, parentUrl: string): MediaItem | null {
  if (!isRecord(value)) return null;
  return {
    id: readString(value, ['id', 'video_id'], `item-${index}`),
    url: readString(value, ['url', 'webpage_url', 'original_url'], parentUrl),
    title: readString(value, ['title'], `Untitled video ${index + 1}`),
    channel: readString(value, ['channel', 'uploader', 'author'], 'Unknown channel'),
    thumbnail: readThumbnail(value),
    duration: formatDuration(value.duration),
    publishedDate: readString(value, ['published_date', 'upload_date', 'release_date'], 'Date unavailable')
  };
}

function normalizeMediaInfo(value: unknown, query: string): MediaInfo {
  if (!isRecord(value)) throw new Error('The server returned an invalid media response.');
  const rawItems = Array.isArray(value.entries) ?
  value.entries :
  Array.isArray(value.videos) ?
  value.videos :
  [];
  const items = rawItems.
  map((item, index) => normalizeItem(item, index, query)).
  filter((item): item is MediaItem => item !== null);
  const explicitType = readString(value, ['type', '_type']);
  const isPlaylist = explicitType.toLowerCase().includes('playlist') || items.length > 0;

  return {
    kind: isPlaylist ? 'playlist' : 'video',
    url: readString(value, ['webpage_url', 'original_url', 'url'], query),
    title: readString(value, ['title'], isPlaylist ? 'Untitled playlist' : 'Untitled video'),
    channel: readString(value, ['channel', 'uploader', 'author'], 'Unknown channel'),
    thumbnail: readThumbnail(value) || items[0]?.thumbnail || '',
    duration: formatDuration(value.duration),
    publishedDate: readString(value, ['published_date', 'upload_date', 'release_date'], 'Date unavailable'),
    items
  };
}

async function parseResponse(response: Response): Promise<unknown> {
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message = isRecord(body) ? readString(body, ['detail', 'error', 'message']) : '';
    throw new Error(message || `Request failed with status ${response.status}`);
  }
  return body;
}

export async function checkBackend(signal?: AbortSignal): Promise<boolean> {
  try {
    await fetch(API_BASE_URL, { method: 'GET', signal });
    return true;
  } catch {
    return false;
  }
}

export async function fetchMediaInfo(query: string): Promise<MediaInfo> {
  const response = await fetch(`${API_BASE_URL}/api/info`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: query })
  });
  return normalizeMediaInfo(await parseResponse(response), query);
}

export async function createDownload(
url: string,
format: 'mp3' | 'mp4',
quality: string,
trim?: TrimRange)
: Promise<string> {
  const payload: Record<string, string> = { url, format, quality };
  if (trim?.startTime?.trim()) payload.start_time = trim.startTime.trim();
  if (trim?.endTime?.trim()) payload.end_time = trim.endTime.trim();

  const response = await fetch(`${API_BASE_URL}/api/download`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const body = await parseResponse(response);
  if (!isRecord(body)) throw new Error('The server did not return a task ID.');
  const taskId = readString(body, ['task_id', 'taskId', 'id']);
  if (!taskId) throw new Error('The server did not return a task ID.');
  return taskId;
}

export async function fetchProgress(taskId: string): Promise<ProgressResponse> {
  const response = await fetch(`${API_BASE_URL}/api/progress/${encodeURIComponent(taskId)}`);
  const body = await parseResponse(response);
  if (!isRecord(body)) throw new Error('Invalid progress response.');
  const rawStatus = readString(body, ['status'], 'queued').toLowerCase().replace(/_/g, ' ');
  const status = normalizeStatus(rawStatus);
  return {
    status,
    progress: Math.min(100, Math.max(0, readNumber(body, ['progress', 'percentage', 'percent']))),
    speed: readString(body, ['speed', 'download_speed'], '—'),
    detail: readString(body, ['detail', 'message', 'filename']) || undefined,
    fileName: readString(body, ['file_name', 'fileName']) || undefined
  };
}

function normalizeStatus(status: string): DownloadStatus {
  if (status === 'completed' || status === 'complete' || status === 'ready') return 'completed';
  if (status === 'failed' || status === 'error') return 'failed';
  if (status.includes('convert')) return 'converting';
  if (status.includes('remux')) return 'remuxing';
  if (status.includes('zip')) return 'zipping';
  if (status.includes('download') || status === 'processing') return 'downloading';
  return 'queued';
}

export function getFileUrl(taskId: string): string {
  return `${API_BASE_URL}/api/file/${encodeURIComponent(taskId)}`;
}

export function triggerBrowserDownload(taskId: string, fileName?: string): void {
  const link = document.createElement('a');
  link.href = getFileUrl(taskId);
  link.download = fileName || '';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

interface SaveFilePickerWindow extends Window {
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
  }) => Promise<{
    createWritable: () => Promise<{
      write: (data: Blob) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
}

export async function saveFileToFinder(taskId: string, suggestedName?: string): Promise<void> {
  const pickerWindow = window as SaveFilePickerWindow;
  if (!pickerWindow.showSaveFilePicker) {
    triggerBrowserDownload(taskId, suggestedName);
    return;
  }

  const fileUrl = getFileUrl(taskId);
  const handle = await pickerWindow.showSaveFilePicker({
    suggestedName: suggestedName || 'download'
  });

  const response = await fetch(fileUrl);
  if (!response.ok) {
    throw new Error(`Download failed with status ${response.status}`);
  }
  const blob = await response.blob();
  const writable = await handle.createWritable();
  await writable.write(blob);
  await writable.close();
}