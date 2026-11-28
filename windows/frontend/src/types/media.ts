export type MediaKind = 'video' | 'playlist';

export interface MediaItem {
  id: string;
  url: string;
  title: string;
  channel: string;
  thumbnail: string;
  duration: string;
  publishedDate: string;
}

export interface MediaInfo {
  kind: MediaKind;
  url: string;
  title: string;
  channel: string;
  thumbnail: string;
  duration: string;
  publishedDate: string;
  items: MediaItem[];
}

export type DownloadStatus =
'queued' |
'downloading' |
'converting' |
'remuxing' |
'zipping' |
'completed' |
'failed';

export interface DownloadTask {
  id: string;
  title: string;
  status: DownloadStatus;
  progress: number;
  speed: string;
  detail?: string;
  fileName?: string;
}

export interface FormatOption {
  label: string;
  description: string;
  format: 'mp3' | 'mp4';
  quality: string;
}

export interface TrimRange {
  startTime?: string;
  endTime?: string;
}