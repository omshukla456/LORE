import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckSquare,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  Plus,
  Search,
  Sparkles,
  Star,
  Table as TableIcon,
  Trash2,
} from 'lucide-react';
import { useLore } from '../context/LoreContext';
import { CompletionStatus, MediaCategory } from '../types/lore';
import { CATEGORY_META, formatCategoryLabel, STATUS_LABELS } from '../utils/taste';
import { MediaArtwork } from '../components/common/MediaArtwork';
import { PinCard } from '../components/common/PinCard';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { matchesLocalCriteria } from '../services/liveSearch';

type ViewMode = 'masonry' | 'list' | 'gallery' | 'table' | 'shelf';
type SortMode = 'recent' | 'rating' | 'title';

export const LibraryPage: React.FC = () => {
  const {
    state,
    getMediaById,
    openAddModal,
    bulkUpdateLibraryStatus,
    bulkDeleteLibrary,
  } = useLore();

  const [viewMode, setViewMode] = useState<ViewMode>('masonry');
  const [categoryFilter, setCategoryFilter] = useState<MediaCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<CompletionStatus | 'all' | 'favourites'>('all');
  const [sortBy, setSortBy] = useState<SortMode>('recent');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>([]);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const enrichedEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.library
      .map((entry) => ({ entry, media: getMediaById(entry.mediaId) }))
      .filter((item): item is { entry: typeof item.entry; media: NonNullable<typeof item.media> } => {
        if (!item.media) return false;
        if (categoryFilter !== 'all' && item.media.category !== categoryFilter) return false;
        if (statusFilter === 'favourites' && !item.entry.isFavourite) return false;
        if (statusFilter !== 'all' && statusFilter !== 'favourites' && item.entry.status !== statusFilter) {
          return false;
        }
        if (
          q &&
          !matchesLocalCriteria(item.media, { query: q }) &&
          !item.entry.notes.toLowerCase().includes(q) &&
          !item.entry.tags.some((t) => t.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return b.entry.personalRating - a.entry.personalRating;
        if (sortBy === 'title') return a.media.title.localeCompare(b.media.title);
        return b.entry.dateAdded.localeCompare(a.entry.dateAdded);
      });
  }, [state.library, getMediaById, categoryFilter, statusFilter, sortBy, searchQuery]);

  const toggleSelect = (mediaId: string) => {
    setSelectedMediaIds((prev) =>
      prev.includes(mediaId) ? prev.filter((id) => id !== mediaId) : [...prev, mediaId]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9D7CFF]">
            Saved Board
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-4xl font-bold">
            My Universal Library
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            {enrichedEntries.length} saved {enrichedEntries.length === 1 ? 'pin' : 'pins'} — rate, organize, and build your taste identity.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openAddModal()}
          className="inline-flex items-center gap-2 rounded-full bg-[#9D7CFF] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#8A64FF] w-fit"
        >
          <Plus className="h-4 w-4" /> Save New Pin
        </button>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold shrink-0 transition-colors ${
            categoryFilter === 'all'
              ? 'bg-[#F5F5F7] text-[#09090B]'
              : 'border border-[#27272F] bg-[#111116] text-[#A1A1AA] hover:text-[#F5F5F7]'
          }`}
        >
          All Categories
        </button>
        {(Object.keys(CATEGORY_META) as MediaCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold shrink-0 transition-colors ${
              categoryFilter === cat
                ? 'bg-[#F5F5F7] text-[#09090B]'
                : 'border border-[#27272F] bg-[#111116] text-[#A1A1AA] hover:text-[#F5F5F7]'
            }`}
          >
            {CATEGORY_META[cat].plural}
          </button>
        ))}
      </div>

      {/* Controls Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-[#27272F] bg-[#111116] p-3.5">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA]" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search my saved pins..."
              className="w-full rounded-full border border-[#27272F] bg-[#09090B] pl-9 pr-4 py-2 text-xs sm:text-sm text-[#F5F5F7] focus:border-[#9D7CFF] focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as CompletionStatus | 'all' | 'favourites')}
            aria-label="Filter by status"
            className="rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-2 text-xs text-[#F5F5F7]"
          >
            <option value="all">All Statuses</option>
            <option value="favourites">★ Favourites Only</option>
            {(Object.keys(STATUS_LABELS) as CompletionStatus[]).map((st) => (
              <option key={st} value={st}>
                {STATUS_LABELS[st]}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
            aria-label="Sort library"
            className="rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-2 text-xs text-[#F5F5F7]"
          >
            <option value="recent">Sort: Date Added</option>
            <option value="rating">Sort: My Rating</option>
            <option value="title">Sort: A–Z</option>
          </select>
        </div>

        {/* 5 View Mode Switcher */}
        <div className="flex items-center gap-1 rounded-xl border border-[#27272F] bg-[#09090B] p-1 w-fit">
          {[
            { id: 'masonry', label: 'Masonry', icon: LayoutGrid },
            { id: 'list', label: 'List', icon: List },
            { id: 'gallery', label: 'Gallery', icon: ImageIcon },
            { id: 'table', label: 'Table', icon: TableIcon },
            { id: 'shelf', label: 'Shelf', icon: Layers },
          ].map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setViewMode(v.id as ViewMode)}
                title={v.label}
                aria-label={v.label}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === v.id ? 'bg-[#191920] text-[#F5F5F7]' : 'text-[#A1A1AA] hover:text-[#F5F5F7]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">{v.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedMediaIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#9D7CFF]/40 bg-[#9D7CFF]/10 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <CheckSquare className="h-4 w-4 text-[#9D7CFF]" />
            <span>{selectedMediaIds.length} selected</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                bulkUpdateLibraryStatus(selectedMediaIds, 'completed');
                setSelectedMediaIds([]);
              }}
              className="rounded-lg border border-[#27272F] bg-[#111116] px-3 py-1.5 text-xs font-medium"
            >
              Mark Completed
            </button>
            <button
              type="button"
              onClick={() => {
                bulkUpdateLibraryStatus(selectedMediaIds, 'plan_to_watch');
                setSelectedMediaIds([]);
              }}
              className="rounded-lg border border-[#27272F] bg-[#111116] px-3 py-1.5 text-xs font-medium"
            >
              Move to Watchlist
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-red-500/20 border border-red-500/40 px-3 py-1.5 text-xs font-medium text-red-300"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
            <button
              type="button"
              onClick={() => setSelectedMediaIds([])}
              className="text-xs text-[#A1A1AA] px-2"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {enrichedEntries.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#27272F] bg-[#111116]/60 p-12 text-center space-y-4">
          <Sparkles className="h-8 w-8 text-[#9D7CFF] mx-auto" />
          <div>
            <h2 className="font-display text-lg font-bold">Your board is ready for new pins</h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Explore the Discover pinboard or add a custom title right now.
            </p>
          </div>
          <div className="flex justify-center gap-3">
            <Link
              to="/discover"
              className="rounded-full border border-[#27272F] bg-[#191920] px-4 py-2 text-xs font-medium"
            >
              Browse Discover
            </Link>
            <button
              type="button"
              onClick={() => openAddModal()}
              className="inline-flex items-center gap-2 rounded-full bg-[#9D7CFF] px-4 py-2 text-xs font-semibold text-[#09090B]"
            >
              <Plus className="h-4 w-4" /> Save Pin
            </button>
          </div>
        </div>
      ) : viewMode === 'masonry' ? (
        <div className="columns-2 sm:columns-3 md:columns-4 lg:columns-5 gap-4">
          {enrichedEntries.map(({ entry, media }) => (
            <PinCard
              key={entry.id}
              media={media}
              statusBadge={STATUS_LABELS[entry.status]}
              ratingOverride={entry.personalRating}
            />
          ))}
        </div>
      ) : viewMode === 'list' ? (
        <div className="space-y-2">
          {enrichedEntries.map(({ entry, media }) => (
            <div
              key={entry.id}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[#27272F] bg-[#111116] p-3 hover:border-[#9D7CFF]/40"
            >
              <div className="flex items-center gap-3 min-w-0">
                <input
                  type="checkbox"
                  checked={selectedMediaIds.includes(media.id)}
                  onChange={() => toggleSelect(media.id)}
                  className="accent-[#9D7CFF]"
                />
                <Link to={`/media/${media.id}`} className="flex items-center gap-3 min-w-0">
                  <MediaArtwork media={media} aspect="square" size="xs" showTitleOverlay={false} className="w-12 rounded-xl shrink-0" />
                  <div className="min-w-0">
                    <p className="font-display font-semibold text-sm truncate">{media.title}</p>
                    <p className="text-xs text-[#A1A1AA] truncate">
                      {formatCategoryLabel(media.category)} · {media.creator}
                    </p>
                  </div>
                </Link>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline-flex rounded-full bg-[#191920] border border-[#27272F] px-2.5 py-1 text-[11px] text-[#A1A1AA]">
                  {STATUS_LABELS[entry.status]}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FBBF24] w-12 justify-end">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {entry.personalRating > 0 ? entry.personalRating.toFixed(1) : '—'}
                </span>
                <button
                  type="button"
                  onClick={() => openAddModal(media.id)}
                  className="rounded-lg border border-[#27272F] bg-[#191920] px-2.5 py-1.5 text-xs"
                >
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : viewMode === 'gallery' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {enrichedEntries.map(({ entry, media }) => (
            <div key={entry.id} className="rounded-3xl border border-[#27272F] bg-[#111116] overflow-hidden flex flex-col">
              <Link to={`/media/${media.id}`}>
                <MediaArtwork media={media} aspect="wide" size="lg" />
              </Link>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <p className="text-xs text-[#A1A1AA] line-clamp-2">{entry.notes || media.synopsis}</p>
                <div className="flex items-center justify-between pt-2 border-t border-[#27272F]">
                  <span className="text-[11px] text-[#9D7CFF] font-medium">{STATUS_LABELS[entry.status]}</span>
                  <button
                    type="button"
                    onClick={() => openAddModal(media.id)}
                    className="text-xs font-medium text-[#9D7CFF] hover:underline"
                  >
                    Manage
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : viewMode === 'table' ? (
        <div className="overflow-x-auto rounded-2xl border border-[#27272F] bg-[#111116]">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-[#27272F] bg-[#191920]/70 text-[11px] uppercase tracking-wider text-[#A1A1AA]">
              <tr>
                <th className="p-3.5">Title</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Rating</th>
                <th className="p-3.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272F]/60">
              {enrichedEntries.map(({ entry, media }) => (
                <tr key={entry.id} className="hover:bg-[#191920]/40">
                  <td className="p-3.5 font-medium">
                    <Link to={`/media/${media.id}`} className="hover:text-[#9D7CFF]">{media.title}</Link>
                  </td>
                  <td className="p-3.5 text-[#A1A1AA]">{formatCategoryLabel(media.category)}</td>
                  <td className="p-3.5">{STATUS_LABELS[entry.status]}</td>
                  <td className="p-3.5 font-semibold text-[#FBBF24]">
                    {entry.personalRating > 0 ? `${entry.personalRating.toFixed(1)}/10` : '—'}
                  </td>
                  <td className="p-3.5">
                    <button type="button" onClick={() => openAddModal(media.id)} className="text-xs text-[#9D7CFF] hover:underline">
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-8">
          {(['completed', 'watching', 'playing', 'reading', 'listening', 'plan_to_watch'] as CompletionStatus[]).map(
            (shelfStatus) => {
              const items = enrichedEntries.filter((x) => x.entry.status === shelfStatus);
              if (!items.length) return null;
              return (
                <div key={shelfStatus} className="space-y-3">
                  <h2 className="font-display text-base font-bold">
                    {STATUS_LABELS[shelfStatus]} ({items.length})
                  </h2>
                  <div className="flex gap-3.5 overflow-x-auto pb-4 border-b-4 border-[#191920]">
                    {items.map(({ media }) => (
                      <Link
                        key={media.id}
                        to={`/media/${media.id}`}
                        className="w-32 sm:w-36 shrink-0 rounded-xl overflow-hidden border border-[#27272F] hover:-translate-y-1.5 transition-transform shadow-xl"
                      >
                        <MediaArtwork media={media} aspect="poster" size="sm" />
                      </Link>
                    ))}
                  </div>
                </div>
              );
            }
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Remove selected items?"
        description={`This removes ${selectedMediaIds.length} entries from your library.`}
        confirmLabel="Remove Items"
        onConfirm={() => {
          bulkDeleteLibrary(selectedMediaIds);
          setSelectedMediaIds([]);
          setConfirmDeleteOpen(false);
        }}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
};
