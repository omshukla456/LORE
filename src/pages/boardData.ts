import { INITIAL_MEDIA } from '../data/mockData';
import type { MediaItem } from '../types/lore';

export const skies = ['Dusk', 'Lagoon', 'Peach', 'Eclipse'];
export const badges = ['', '❤️', '🔥', '👑', '🎧', '🦋', '🌙', '🍒', '⚡'];
export const layouts = ['Spotlight', 'Grid', 'Polaroid'];
export const limit = 12;
export const catalog = new Map(INITIAL_MEDIA.map((m) => [m.id, m]));

// Only bundled artwork may load in a visitor's browser. Never resolve links
// against the visitor's own library or serialize a complete library entry.
export function pinFor(media: MediaItem) {
  return {
    id: catalog.has(media.id) ? media.id : '',
    title: media.title.slice(0, 90),
    caption: '',
    badge: '',
  };
}
export type Pin = ReturnType<typeof pinFor>;
export type BoardData = {
  author: string;
  title: string;
  bio: string;
  sky: string;
  layout: string;
  pins: Pin[];
};
const validText = (s: unknown, n: number) =>
  typeof s === 'string' && s.length <= n;
export function parseBoard(raw: string): BoardData | null {
  try {
    const b = JSON.parse(raw);
    if (
      !validText(b.author, 48) ||
      !validText(b.title, 48) ||
      !validText(b.bio, 140) ||
      !skies.includes(b.sky) ||
      !layouts.includes(b.layout) ||
      !Array.isArray(b.pins) ||
      b.pins.length > limit ||
      !b.pins.every(
        (p: Pin) =>
          validText(p.id, 200) &&
          validText(p.title, 90) &&
          validText(p.caption, 100) &&
          badges.includes(p.badge),
      )
    )
      return null;
    return b;
  } catch {
    return null;
  }
}

export function shareURL(board: BoardData) {
  const bytes = new TextEncoder().encode(JSON.stringify(board));
  return (
    location.origin +
    '/b#v1.' +
    btoa(String.fromCharCode(...bytes))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '')
  );
}
export function readLink(hash: string) {
  if (!hash.startsWith('#v1.') || hash.length > 32000) return null;
  try {
    const raw = atob(hash.slice(4).replaceAll('-', '+').replaceAll('_', '/'));
    return parseBoard(
      new TextDecoder('utf-8', { fatal: true }).decode(
        Uint8Array.from(raw, (c) => c.charCodeAt(0)),
      ),
    );
  } catch {
    return null;
  }
}
