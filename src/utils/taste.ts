import { CompletionStatus, LibraryEntry, MediaCategory, MediaItem, UserProfile } from '../types/lore';

export const CATEGORY_META: Record<
  MediaCategory,
  { label: string; plural: string; statuses: CompletionStatus[]; color: string }
> = {
  anime: {
    label: 'Anime',
    plural: 'Anime',
    statuses: ['watching', 'completed', 'plan_to_watch', 'paused', 'dropped'],
    color: '#9D7CFF',
  },
  movie: {
    label: 'Movie',
    plural: 'Movies',
    statuses: ['completed', 'plan_to_watch', 'watching', 'dropped'],
    color: '#F59E0B',
  },
  tv: {
    label: 'TV Show',
    plural: 'TV Shows',
    statuses: ['watching', 'completed', 'plan_to_watch', 'paused', 'dropped'],
    color: '#EC4899',
  },
  album: {
    label: 'Album',
    plural: 'Albums',
    statuses: ['listening', 'completed', 'plan_to_watch'],
    color: '#E8A0BF',
  },
  music_track: {
    label: 'Track',
    plural: 'Songs',
    statuses: ['listening', 'completed', 'plan_to_watch'],
    color: '#F472B6',
  },
  artist: {
    label: 'Artist',
    plural: 'Artists',
    statuses: ['listening', 'completed'],
    color: '#FB7185',
  },
  game: {
    label: 'Game',
    plural: 'Video Games',
    statuses: ['playing', 'completed', 'plan_to_watch', 'paused', 'dropped'],
    color: '#38BDF8',
  },
  book: {
    label: 'Book',
    plural: 'Books',
    statuses: ['reading', 'completed', 'plan_to_watch', 'paused', 'dropped'],
    color: '#D97706',
  },
  manga: {
    label: 'Manga',
    plural: 'Manga',
    statuses: ['reading', 'completed', 'plan_to_watch', 'paused', 'dropped'],
    color: '#F4F4F5',
  },
  sports_team: {
    label: 'Sports Team',
    plural: 'Sports Teams',
    statuses: ['watching', 'completed'],
    color: '#4ADE80',
  },
  athlete: {
    label: 'Athlete',
    plural: 'Athletes',
    statuses: ['watching', 'completed'],
    color: '#22C55E',
  },
  character: {
    label: 'Character',
    plural: 'Characters',
    statuses: ['completed', 'watching'],
    color: '#A855F7',
  },
  custom: {
    label: 'Custom',
    plural: 'Custom',
    statuses: ['watching', 'playing', 'reading', 'listening', 'completed', 'plan_to_watch'],
    color: '#9D7CFF',
  },
};

export const STATUS_LABELS: Record<CompletionStatus, string> = {
  watching: 'Watching',
  completed: 'Completed',
  plan_to_watch: 'Up Next / Watchlist',
  playing: 'Playing',
  reading: 'Reading',
  listening: 'In Rotation',
  paused: 'On Hold',
  dropped: 'Dropped',
};

export function formatCategoryLabel(category: MediaCategory): string {
  return CATEGORY_META[category]?.label ?? 'Media';
}

export function calculateQuickOverlap(
  myLibrary: LibraryEntry[],
  myProfile: UserProfile,
  otherProfile: UserProfile,
  allMedia: MediaItem[]
): { score: number; sharedCount: number } {
  const mediaById = new Map(allMedia.map((m) => [m.id, m]));
  const myIds = new Set([...myLibrary.map((e) => e.mediaId), ...myProfile.favouriteMediaIds]);
  const theirIds = new Set([...otherProfile.favouriteMediaIds, ...otherProfile.currentlyMediaIds]);

  const sharedCount = Array.from(myIds).filter((id) => theirIds.has(id)).length;
  const myGenres = new Set<string>();
  myIds.forEach((id) => mediaById.get(id)?.genres.forEach((g) => myGenres.add(g)));
  const theirGenres = new Set<string>();
  theirIds.forEach((id) => mediaById.get(id)?.genres.forEach((g) => theirGenres.add(g)));

  const sharedGenres = Array.from(myGenres).filter((g) => theirGenres.has(g)).length;
  const score = Math.min(97, Math.max(52, 48 + sharedCount * 11 + sharedGenres * 5));
  return { score, sharedCount };
}
