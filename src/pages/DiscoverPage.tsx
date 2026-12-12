import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Globe,
  Info,
  Loader2,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useLore } from '../context/LoreContext';
import { MediaCategory, MediaItem } from '../types/lore';
import { CATEGORY_META } from '../utils/taste';
import { PinCard } from '../components/common/PinCard';
import {
  EraFilter,
  matchesLocalCriteria,
  searchUniversalWeb,
} from '../services/liveSearch';

type SortOrder = 'popular' | 'rating' | 'newest';

export const DiscoverPage: React.FC = () => {
  const { state, currentUser, openAddModal, importLiveMedia } = useLore();
  const [params] = useSearchParams();

  const [category, setCategory] = useState<MediaCategory | 'all'>('all');
  const [query, setQuery] = useState(() => params.get('q') ?? '');
  const [era, setEra] = useState<EraFilter>('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortOrder>('popular');
  const [liveItems, setLiveItems] = useState<MediaItem[]>([]);
  const [searchingWeb, setSearchingWeb] = useState(false);
  const [showGuide, setShowGuide] = useState(() => {
    try {
      return window.localStorage.getItem('lore_hide_guide') !== '1';
    } catch {
      return true;
    }
  });

  // Sync URL query param if navigated from Ctrl+K
  useEffect(() => {
    const urlQ = params.get('q');
    if (urlQ !== null) setQuery(urlQ);
  }, [params]);

  // Automatic debounced live universal web search when typing 2+ chars
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setLiveItems([]);
      setSearchingWeb(false);
      return;
    }

    const controller = new AbortController();
    setSearchingWeb(true);
    const timer = setTimeout(async () => {
      try {
        const res = await searchUniversalWeb(
          { query: q, category, minRating, era },
          controller.signal
        );
        if (!controller.signal.aborted) {
          setLiveItems(res);
          setSearchingWeb(false);
        }
      } catch {
        if (!controller.signal.aborted) setSearchingWeb(false);
      }
    }, 380);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, category, minRating, era]);

  const filteredCatalog = useMemo(() => {
    const localMatches = state.media.filter((m) =>
      matchesLocalCriteria(m, { query, category, minRating, era })
    );

    const seen = new Set(localMatches.map((m) => `${m.title.toLowerCase()}::${m.category}`));
    const merged = [...localMatches];

    if (query.trim().length >= 2) {
      liveItems.forEach((item) => {
        const key = `${item.title.toLowerCase()}::${item.category}`;
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(item);
        }
      });
    }

    return merged.sort((a, b) => {
      if (sortBy === 'rating') return b.communityRating - a.communityRating;
      if (sortBy === 'newest') {
        const ya = typeof a.year === 'number' ? a.year : parseInt(String(a.year), 10) || 0;
        const yb = typeof b.year === 'number' ? b.year : parseInt(String(b.year), 10) || 0;
        return yb - ya;
      }
      return b.ratingCount - a.ratingCount;
    });
  }, [state.media, liveItems, query, category, minRating, era, sortBy]);

  const dismissGuide = () => {
    setShowGuide(false);
    try {
      window.localStorage.setItem('lore_hide_guide', '1');
    } catch {}
  };

  return (
    <div className="space-y-6">
      {showGuide && (
        <div className="rounded-2xl border border-[#9D7CFF]/30 bg-gradient-to-r from-[#9D7CFF]/12 via-[#111116] to-[#E8A0BF]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-[#9D7CFF] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#F5F5F7]">
                Universal Search across {state.media.length}+ pins & live internet datasets
              </p>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Type anything—movies, anime, songs, albums, games, books, athletes, or niche topics—and click <strong>Save</strong> to pin it to your Library or feature it at <strong>lore.app/{currentUser.username}</strong>.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/studio"
              className="rounded-xl bg-[#9D7CFF] px-3 py-1.5 text-xs font-semibold text-[#09090B]"
            >
              Customize Profile
            </Link>
            <button
              type="button"
              onClick={dismissGuide}
              aria-label="Dismiss welcome guide"
              className="rounded-lg p-1.5 text-[#A1A1AA] hover:text-[#F5F5F7]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Search & Criteria Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Discover & Universal Search
            </h1>
            <p className="mt-0.5 text-sm text-[#A1A1AA]">
              Search across our catalog and live web datasets (AniList, iTunes, TVMaze, Open Library & Wikipedia).
            </p>
          </div>

          <div className="relative w-full lg:w-96">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search anything (e.g. 'Blade Runner', 'Daft Punk', 'Messi')..."
              className="w-full rounded-full border border-[#27272F] bg-[#111116] pl-10 pr-10 py-2.5 text-sm text-[#F5F5F7] focus:border-[#9D7CFF] focus:outline-none"
            />
            {searchingWeb ? (
              <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-[#9D7CFF]" />
            ) : query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-[#F5F5F7]"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Flexible Criteria Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#27272F] bg-[#111116] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={era}
              onChange={(e) => setEra(e.target.value as EraFilter)}
              aria-label="Filter by era"
              className="rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-1.5 text-xs text-[#F5F5F7]"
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
              aria-label="Filter by minimum rating"
              className="rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-1.5 text-xs text-[#F5F5F7]"
            >
              <option value={0}>Any Rating</option>
              <option value={8}>8.0+ Rating</option>
              <option value={9}>9.0+ Rating</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOrder)}
              aria-label="Sort results"
              className="rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-1.5 text-xs text-[#F5F5F7]"
            >
              <option value="popular">Sort: Popular</option>
              <option value="rating">Sort: Highest Rated</option>
              <option value="newest">Sort: Newest</option>
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
            {query.trim().length >= 2 && (
              <span className="inline-flex items-center gap-1 text-[#4ADE80]">
                <Globe className="h-3.5 w-3.5" />
                {searchingWeb ? 'Searching live datasets...' : `${liveItems.length} live web matches included`}
              </span>
            )}
            <span>Showing {filteredCatalog.length} pins</span>
          </div>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setCategory('all')}
          className={`rounded-full px-4 py-2 text-xs font-semibold shrink-0 transition-colors ${
            category === 'all'
              ? 'bg-[#F5F5F7] text-[#09090B]'
              : 'bg-[#111116] border border-[#27272F] text-[#A1A1AA] hover:text-[#F5F5F7]'
          }`}
        >
          All Categories ({state.media.length})
        </button>
        {(Object.keys(CATEGORY_META) as MediaCategory[]).map((cat) => {
          const count = state.media.filter((m) => m.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-4 py-2 text-xs font-semibold shrink-0 transition-colors ${
                category === cat
                  ? 'bg-[#F5F5F7] text-[#09090B]'
                  : 'bg-[#111116] border border-[#27272F] text-[#A1A1AA] hover:text-[#F5F5F7]'
              }`}
            >
              {CATEGORY_META[cat].plural} {count > 0 ? `(${count})` : ''}
            </button>
          );
        })}
      </div>

      {/* True Pinterest Masonry Waterfall Grid */}
      {filteredCatalog.length === 0 && !searchingWeb ? (
        <div className="rounded-3xl border border-dashed border-[#27272F] p-12 text-center space-y-4">
          <Sparkles className="h-8 w-8 text-[#9D7CFF] mx-auto" />
          <div>
            <p className="text-base font-semibold">No exact matches for “{query}”</p>
            <p className="text-sm text-[#A1A1AA] mt-1">
              Try relaxing the era/rating filters or create a custom pin for anything you love.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openAddModal()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#9D7CFF] px-5 py-2.5 text-xs font-semibold text-[#09090B]"
          >
            <Plus className="h-4 w-4" /> Create Custom Pin <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <section className="columns-2 sm:columns-3 md:columns-4 lg:columns-5 gap-4">
          {filteredCatalog.map((m) => (
            <PinCard key={m.id} media={m} />
          ))}
        </section>
      )}

      {/* Always-available fallback bar when searching */}
      {query.trim().length >= 2 && (
        <div className="rounded-2xl border border-[#27272F] bg-[#111116] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#A1A1AA]">
            Didn’t find the exact niche item for <strong className="text-[#F5F5F7]">“{query}”</strong>? Add it directly as your own custom universal library entry.
          </p>
          <button
            type="button"
            onClick={() => {
              const custom = importLiveMedia({
                id: `custom-${Date.now()}`,
                title: query.trim(),
                subtitle: 'Custom Universal Entry',
                category: category === 'all' ? 'custom' : category,
                year: new Date().getFullYear(),
                creator: currentUser.displayName,
                synopsis: `Personal entry for ${query.trim()}.`,
                genres: ['Custom'],
                tags: ['Universal Search'],
                communityRating: 9.0,
                ratingCount: 1,
                accentColor: '#9D7CFF',
                secondaryColor: '#191920',
              });
              openAddModal(custom.id);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#9D7CFF] px-4 py-2 text-xs font-semibold text-[#09090B] shrink-0"
          >
            <Plus className="h-3.5 w-3.5" /> Save “{query.trim()}” to Library
          </button>
        </div>
      )}
    </div>
  );
};
