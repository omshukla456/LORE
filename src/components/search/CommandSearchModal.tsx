import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  FolderKanban,
  Globe,
  Hash,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useLore } from '../../context/LoreContext';
import { MediaCategory, MediaItem } from '../../types/lore';
import { formatCategoryLabel } from '../../utils/taste';
import {
  EraFilter,
  matchesLocalCriteria,
  searchUniversalWeb,
} from '../../services/liveSearch';

type SearchScope =
  | 'all'
  | 'anime'
  | 'movie'
  | 'tv'
  | 'album'
  | 'music_track'
  | 'game'
  | 'book'
  | 'manga'
  | 'sports_team'
  | 'athlete'
  | 'character'
  | 'users'
  | 'collections'
  | 'rankings';

interface SearchEntry {
  id: string;
  title: string;
  subtitle: string;
  kind: 'media' | 'live' | 'user' | 'collection' | 'ranking' | 'tag';
  imageUrl?: string;
  rating?: number;
  mediaPayload?: MediaItem;
  href: string;
}

const TRENDING_SEARCHES = [
  'Attack on Titan',
  'Interstellar',
  'Elden Ring',
  'The Weeknd',
  'Lionel Messi',
  'Severance',
];

const SCOPE_OPTIONS: { id: SearchScope; label: string }[] = [
  { id: 'all', label: 'Everything' },
  { id: 'anime', label: 'Anime' },
  { id: 'movie', label: 'Movies' },
  { id: 'tv', label: 'TV Shows' },
  { id: 'album', label: 'Albums' },
  { id: 'music_track', label: 'Songs' },
  { id: 'game', label: 'Games' },
  { id: 'book', label: 'Books' },
  { id: 'manga', label: 'Manga' },
  { id: 'athlete', label: 'Athletes' },
  { id: 'sports_team', label: 'Teams' },
  { id: 'character', label: 'Characters' },
  { id: 'users', label: 'Creators' },
  { id: 'collections', label: 'Collections' },
  { id: 'rankings', label: 'Rankings' },
];

const MEDIA_SCOPES = new Set<string>([
  'anime',
  'movie',
  'tv',
  'album',
  'music_track',
  'game',
  'book',
  'manga',
  'sports_team',
  'athlete',
  'character',
]);

export const CommandSearchModal: React.FC = () => {
  const {
    state,
    searchOpen,
    setSearchOpen,
    addRecentSearch,
    importLiveMedia,
    openAddModal,
  } = useLore();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const [era, setEra] = useState<EraFilter>('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [liveResults, setLiveResults] = useState<MediaItem[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (searchOpen) {
      setQuery('');
      setLiveResults([]);
      setActiveIndex(0);
    }
  }, [searchOpen]);

  // Automatic debounced live universal web search across 7+ public APIs
  useEffect(() => {
    if (!searchOpen) return;
    const q = query.trim();
    const isMediaSearch = scope === 'all' || MEDIA_SCOPES.has(scope);
    if (!isMediaSearch || q.length < 2) {
      setLiveResults([]);
      setLiveLoading(false);
      return;
    }

    const controller = new AbortController();
    setLiveLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await searchUniversalWeb(
          {
            query: q,
            category: scope === 'all' ? 'all' : (scope as MediaCategory),
            minRating,
            era,
          },
          controller.signal
        );
        if (!controller.signal.aborted) {
          setLiveResults(res);
          setLiveLoading(false);
        }
      } catch {
        if (!controller.signal.aborted) setLiveLoading(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchOpen, query, scope, era, minRating]);

  const results = useMemo<SearchEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchEntry[] = [];
    const seenKeys = new Set<string>();

    const isMediaSearch = scope === 'all' || MEDIA_SCOPES.has(scope);

    if (isMediaSearch) {
      const catFilter: MediaCategory | 'all' =
        scope === 'all' ? 'all' : (scope as MediaCategory);

      state.media
        .filter((m) => matchesLocalCriteria(m, { query, category: catFilter, minRating, era }))
        .slice(0, q ? 8 : 5)
        .forEach((m) => {
          seenKeys.add(`${m.title.toLowerCase()}::${m.category}`);
          list.push({
            id: `m-${m.id}`,
            title: m.title,
            subtitle: `${formatCategoryLabel(m.category)} · ${m.creator} · ${m.year}`,
            kind: 'media',
            imageUrl: m.imageUrl,
            rating: m.communityRating,
            mediaPayload: m,
            href: `/media/${m.id}`,
          });
        });

      // Merge live web results that aren't already in local list
      liveResults.forEach((m) => {
        const key = `${m.title.toLowerCase()}::${m.category}`;
        if (seenKeys.has(key)) return;
        seenKeys.add(key);
        list.push({
          id: `live-${m.id}`,
          title: m.title,
          subtitle: `Web · ${formatCategoryLabel(m.category)} · ${m.creator}`,
          kind: 'live',
          imageUrl: m.imageUrl,
          rating: m.communityRating,
          mediaPayload: m,
          href: `/media/${m.id}`,
        });
      });
    }

    if (scope === 'all' || scope === 'users') {
      state.profiles
        .filter(
          (u) =>
            !q ||
            u.username.toLowerCase().includes(q) ||
            u.displayName.toLowerCase().includes(q) ||
            u.tagline.toLowerCase().includes(q)
        )
        .slice(0, 4)
        .forEach((u) =>
          list.push({
            id: `u-${u.username}`,
            title: u.displayName,
            subtitle: `@${u.username} · ${u.portfolioConfig.themeId.replace('-', ' ')}`,
            kind: 'user',
            imageUrl: u.avatarUrl,
            href: `/u/${u.username}`,
          })
        );
    }

    if (scope === 'all' || scope === 'collections') {
      state.collections
        .filter(
          (c) =>
            !q ||
            c.title.toLowerCase().includes(q) ||
            c.description.toLowerCase().includes(q) ||
            c.tags.some((t) => t.toLowerCase().includes(q))
        )
        .slice(0, 4)
        .forEach((c) =>
          list.push({
            id: `c-${c.id}`,
            title: c.title,
            subtitle: `Collection by @${c.authorUsername} · ${c.mediaIds.length} items`,
            kind: 'collection',
            href: `/collections/${c.id}`,
          })
        );
    }

    if (scope === 'all' || scope === 'rankings') {
      state.rankings
        .filter(
          (r) =>
            !q ||
            r.title.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q)
        )
        .slice(0, 4)
        .forEach((r) =>
          list.push({
            id: `r-${r.id}`,
            title: r.title,
            subtitle: `Ranking by @${r.authorUsername} · Top ${r.items.length}`,
            kind: 'ranking',
            href: `/rankings`,
          })
        );
    }

    if (scope === 'all' && q) {
      const allTags = Array.from(new Set(state.media.flatMap((m) => [...m.genres, ...m.tags])));
      allTags
        .filter((tag) => tag.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach((tag) =>
          list.push({
            id: `t-${tag}`,
            title: `#${tag}`,
            subtitle: 'Explore matching pins in Discover',
            kind: 'tag',
            href: `/discover?q=${encodeURIComponent(tag)}`,
          })
        );
    }

    return list;
  }, [query, scope, era, minRating, state.media, state.profiles, state.collections, state.rankings, liveResults]);

  useEffect(() => {
    setActiveIndex(0);
  }, [results.length, scope, query]);

  const handleSelect = (item: SearchEntry) => {
    if (item.mediaPayload) {
      importLiveMedia(item.mediaPayload);
    }
    if (query.trim()) addRecentSearch(query.trim());
    else addRecentSearch(item.title);
    setSearchOpen(false);
    navigate(item.href);
  };

  if (!searchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/75 backdrop-blur-md pt-[6vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Universal LORE search"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-3xl rounded-3xl border border-[#27272F] bg-[#111116] shadow-[0_25px_70px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setSearchOpen(false);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0));
          } else if (e.key === 'Enter' && results[activeIndex]) {
            e.preventDefault();
            handleSelect(results[activeIndex]);
          }
        }}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-[#27272F] px-5 py-4">
          <Search className="h-5 w-5 text-[#9D7CFF] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Universal search: movies, anime, songs, albums, games, books, athletes, creators, anything..."
            className="w-full bg-transparent text-sm sm:text-base text-[#F5F5F7] placeholder:text-[#A1A1AA]/60 focus:outline-none"
          />
          {liveLoading && <Loader2 className="h-4 w-4 animate-spin text-[#9D7CFF] shrink-0" />}
          <kbd className="hidden sm:inline-flex items-center rounded-lg border border-[#27272F] bg-[#191920] px-2 py-0.5 text-[10px] font-mono text-[#A1A1AA]">
            ESC
          </kbd>
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="rounded-lg p-1 text-[#A1A1AA] hover:text-[#F5F5F7]"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scope Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-[#27272F]/70 px-5 py-2.5 bg-[#09090B]/60">
          {SCOPE_OPTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setScope(s.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium shrink-0 transition-colors ${
                scope === s.id
                  ? 'bg-[#9D7CFF] text-[#09090B]'
                  : 'bg-[#191920] text-[#A1A1AA] hover:text-[#F5F5F7]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Flexible Search Criteria Bar (Era + Min Rating) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272F]/60 px-5 py-2 bg-[#0C0C10] text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Criteria:
            </span>
            <select
              value={era}
              onChange={(e) => setEra(e.target.value as EraFilter)}
              aria-label="Filter by era"
              className="rounded-lg border border-[#27272F] bg-[#191920] px-2.5 py-1 text-xs text-[#F5F5F7]"
            >
              <option value="all">Any Era</option>
              <option value="2020s">2020s</option>
              <option value="2010s">2010s</option>
              <option value="2000s">2000s</option>
              <option value="classic">Pre-2000 Classics</option>
            </select>
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              aria-label="Minimum rating"
              className="rounded-lg border border-[#27272F] bg-[#191920] px-2.5 py-1 text-xs text-[#F5F5F7]"
            >
              <option value={0}>Any Rating</option>
              <option value={8}>8.0+ Rating</option>
              <option value={9}>9.0+ Rating</option>
            </select>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-[#4ADE80]">
            <Globe className="h-3 w-3" /> Live Multi-Dataset Search Active
          </span>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-3 space-y-4">
          {!query.trim() && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 px-2 pt-1">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA] mb-2">
                  <Clock className="h-3 w-3" /> Recent
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {state.recentSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="rounded-lg border border-[#27272F] bg-[#191920] px-2.5 py-1 text-xs text-[#F5F5F7] hover:border-[#9D7CFF]"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA] mb-2">
                  <TrendingUp className="h-3 w-3 text-[#E8A0BF]" /> Try Searching Anything
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {TRENDING_SEARCHES.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="rounded-lg border border-[#27272F] bg-[#191920] px-2.5 py-1 text-xs text-[#F5F5F7] hover:border-[#E8A0BF]"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between px-2 mb-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                {query.trim()
                  ? `Results (${results.length}${liveLoading ? '+' : ''})`
                  : 'Quick Jump'}
              </p>
              {query.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    navigate(`/discover?q=${encodeURIComponent(query.trim())}`);
                  }}
                  className="text-[11px] font-medium text-[#9D7CFF] hover:underline"
                >
                  Open full results in Discover →
                </button>
              )}
            </div>

            {results.length === 0 && !liveLoading ? (
              <div className="rounded-2xl border border-dashed border-[#27272F] p-8 text-center space-y-3">
                <p className="text-sm text-[#A1A1AA]">
                  No direct matches for “{query}” under the current filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    openAddModal();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#9D7CFF] px-4 py-2 text-xs font-semibold text-[#09090B]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add “{query || 'Custom Item'}” to Library
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                {results.map((item, idx) => {
                  const Icon =
                    item.kind === 'user'
                      ? User
                      : item.kind === 'collection'
                      ? FolderKanban
                      : item.kind === 'ranking'
                      ? Trophy
                      : item.kind === 'tag'
                      ? Hash
                      : item.kind === 'live'
                      ? Globe
                      : Sparkles;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelect(item)}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                        activeIndex === idx ? 'bg-[#191920] text-[#F5F5F7]' : 'text-[#A1A1AA] hover:bg-[#191920]/60'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="h-10 w-8 rounded-lg object-cover border border-[#27272F] shrink-0"
                          />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#09090B] border border-[#27272F] shrink-0">
                            <Icon className="h-4 w-4 text-[#9D7CFF]" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#F5F5F7] truncate">{item.title}</p>
                          <p className="text-xs text-[#A1A1AA] truncate">{item.subtitle}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.rating && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#FBBF24]">
                            <Star className="h-3 w-3 fill-current" />
                            {item.rating.toFixed(1)}
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${
                            item.kind === 'live'
                              ? 'bg-[#4ADE80]/15 text-[#4ADE80]'
                              : 'bg-[#09090B] text-[#A1A1AA]'
                          }`}
                        >
                          {item.kind === 'live' ? 'Web' : item.kind}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
