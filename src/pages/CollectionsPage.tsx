import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  FolderPlus,
  Heart,
  LayoutGrid,
  List,
  Newspaper,
  Share2,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import { useLore } from '../context/LoreContext';
import { CollectionLayout, Visibility } from '../types/lore';
import { MediaArtwork } from '../components/common/MediaArtwork';
import { MediaCard } from '../components/common/MediaCard';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export const CollectionsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    state,
    currentUser,
    getMediaById,
    setQuickCollectionOpen,
    toggleCollectionBookmark,
    toggleCollectionLike,
    updateCollection,
    deleteCollection,
    pushToast,
  } = useLore();

  const [filterMode, setFilterMode] = useState<'all' | 'mine' | 'bookmarked'>('all');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const selectedCollection = id
    ? state.collections.find((c) => c.id === id)
    : undefined;

  const filteredCollections = useMemo(() => {
    return state.collections.filter((c) => {
      if (filterMode === 'mine') return c.authorUsername === currentUser.username;
      if (filterMode === 'bookmarked') return c.bookmarkedByMe;
      return true;
    });
  }, [state.collections, filterMode, currentUser.username]);

  if (id && selectedCollection) {
    const items = selectedCollection.mediaIds
      .map((mId) => getMediaById(mId))
      .filter((m): m is NonNullable<typeof m> => Boolean(m));
    const coverMedia = getMediaById(selectedCollection.coverMediaId) ?? items[0] ?? state.media[0];
    const isOwner = selectedCollection.authorUsername === currentUser.username;

    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <Link
            to="/collections"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F7]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All Collections
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(`https://lore.app/collections/${selectedCollection.id}`);
                pushToast('Collection link copied', undefined, 'success');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#27272F] bg-[#111116] px-3 py-1.5 text-xs"
            >
              <Share2 className="h-3.5 w-3.5" /> Share
            </button>
            {isOwner && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            )}
          </div>
        </div>

        {/* Hero */}
        <section
          className="rounded-3xl border border-[#27272F] p-6 sm:p-8 flex flex-col md:flex-row gap-6 items-start md:items-center"
          style={{
            backgroundColor: '#111116',
            backgroundImage: coverMedia
              ? `radial-gradient(circle at 80% 20%, ${coverMedia.accentColor}30, transparent 55%)`
              : undefined,
          }}
        >
          {coverMedia && (
            <div className="w-28 sm:w-36 rounded-2xl overflow-hidden border border-white/10 shrink-0 shadow-2xl">
              <MediaArtwork media={coverMedia} aspect="poster" size="sm" />
            </div>
          )}
          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#9D7CFF]/15 border border-[#9D7CFF]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#9D7CFF]">
                {selectedCollection.visibility}
              </span>
              <span className="text-xs text-[#A1A1AA]">
                curated by @{selectedCollection.authorUsername}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-bold">{selectedCollection.title}</h1>
            <p className="text-sm text-[#A1A1AA] max-w-2xl">{selectedCollection.description}</p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => toggleCollectionLike(selectedCollection.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                  selectedCollection.likedByMe
                    ? 'border-[#E8A0BF] bg-[#E8A0BF]/15 text-[#E8A0BF]'
                    : 'border-[#27272F] bg-[#191920]'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${selectedCollection.likedByMe ? 'fill-current' : ''}`} />
                {selectedCollection.likes}
              </button>
              <button
                type="button"
                onClick={() => toggleCollectionBookmark(selectedCollection.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                  selectedCollection.bookmarkedByMe
                    ? 'border-[#9D7CFF] bg-[#9D7CFF]/15 text-[#9D7CFF]'
                    : 'border-[#27272F] bg-[#191920]'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${selectedCollection.bookmarkedByMe ? 'fill-current' : ''}`} />
                {selectedCollection.bookmarks}
              </button>

              {isOwner && (
                <select
                  value={selectedCollection.visibility}
                  onChange={(e) =>
                    updateCollection(selectedCollection.id, {
                      visibility: e.target.value as Visibility,
                    })
                  }
                  className="rounded-xl border border-[#27272F] bg-[#191920] px-2.5 py-1.5 text-xs"
                >
                  <option value="public">Public</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="private">Private</option>
                </select>
              )}
            </div>
          </div>
        </section>

        {/* Layout Switcher */}
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-[#A1A1AA]">{items.length} curated items</p>
          <div className="flex items-center gap-1 rounded-xl border border-[#27272F] bg-[#111116] p-1">
            {[
              { id: 'grid', label: 'Grid', icon: LayoutGrid },
              { id: 'list', label: 'List', icon: List },
              { id: 'ranked', label: 'Ranked', icon: Trophy },
              { id: 'editorial', label: 'Editorial', icon: Newspaper },
            ].map((l) => {
              const Icon = l.icon;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() =>
                    updateCollection(selectedCollection.id, { layout: l.id as CollectionLayout })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                    selectedCollection.layout === l.id
                      ? 'bg-[#191920] text-[#F5F5F7]'
                      : 'text-[#A1A1AA] hover:text-[#F5F5F7]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{l.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Collection Items Layout */}
        {selectedCollection.layout === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {items.map((m) => (
              <MediaCard key={m.id} media={m} />
            ))}
          </div>
        ) : selectedCollection.layout === 'ranked' ? (
          <div className="space-y-3">
            {items.map((m, idx) => (
              <Link
                key={m.id}
                to={`/media/${m.id}`}
                className="flex items-center gap-4 rounded-2xl border border-[#27272F] bg-[#111116] p-3.5 hover:border-[#9D7CFF]"
              >
                <span className="font-display text-xl font-bold text-[#9D7CFF] w-8 text-center">
                  #{idx + 1}
                </span>
                <MediaArtwork media={m} aspect="square" size="xs" showTitleOverlay={false} className="w-12 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="font-display font-semibold text-sm">{m.title}</p>
                  <p className="text-xs text-[#A1A1AA] truncate">{m.synopsis}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : selectedCollection.layout === 'editorial' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {items.map((m) => (
              <Link
                key={m.id}
                to={`/media/${m.id}`}
                className="group rounded-3xl border border-[#27272F] bg-[#111116] p-4 flex gap-4 hover:border-[#9D7CFF]/60"
              >
                <div className="w-24 shrink-0 rounded-xl overflow-hidden">
                  <MediaArtwork media={m} aspect="poster" size="xs" />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#E8A0BF] font-semibold">
                    {m.genres.join(' · ')}
                  </span>
                  <h3 className="font-display text-lg font-bold group-hover:text-[#9D7CFF]">{m.title}</h3>
                  <p className="text-xs text-[#A1A1AA] line-clamp-3 leading-relaxed">{m.synopsis}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {items.map((m) => (
              <Link
                key={m.id}
                to={`/media/${m.id}`}
                className="flex items-center justify-between rounded-xl border border-[#27272F] bg-[#111116] px-4 py-3 hover:border-[#9D7CFF]"
              >
                <span className="font-medium text-sm">{m.title}</span>
                <span className="text-xs text-[#A1A1AA]">{m.creator} • {m.year}</span>
              </Link>
            ))}
          </div>
        )}

        <ConfirmDialog
          open={confirmDelete}
          title="Delete collection?"
          description={`Are you sure you want to permanently delete "${selectedCollection.title}"?`}
          confirmLabel="Delete Collection"
          onConfirm={() => {
            deleteCollection(selectedCollection.id);
            setConfirmDelete(false);
            navigate('/collections');
          }}
          onCancel={() => setConfirmDelete(false)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E8A0BF]">
            Thematic Exhibitions
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-4xl font-bold">Collections</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Organize worlds by mood, nostalgia, era, or aesthetic—from midnight albums to villain eras.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setQuickCollectionOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#9D7CFF] px-4 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#8A64FF] w-fit"
        >
          <FolderPlus className="h-4 w-4" /> Create Collection
        </button>
      </div>

      {/* Filter pills */}
      <div className="flex items-center gap-2">
        {[
          { id: 'all', label: 'All Featured' },
          { id: 'mine', label: 'My Collections' },
          { id: 'bookmarked', label: 'Bookmarked' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilterMode(f.id as typeof filterMode)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium border transition-colors ${
              filterMode === f.id
                ? 'border-[#9D7CFF] bg-[#9D7CFF]/20 text-[#F5F5F7]'
                : 'border-[#27272F] bg-[#111116] text-[#A1A1AA]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Collections Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredCollections.map((col) => {
          const cover = getMediaById(col.coverMediaId) ?? state.media[0];
          const previews = col.mediaIds
            .slice(0, 3)
            .map((mId) => getMediaById(mId))
            .filter((m): m is NonNullable<typeof m> => Boolean(m));

          return (
            <div
              key={col.id}
              className="group rounded-3xl border border-[#27272F] bg-[#111116] overflow-hidden flex flex-col hover:border-[#9D7CFF]/60 transition-all"
            >
              <Link to={`/collections/${col.id}`} className="relative h-44 p-4 flex items-end overflow-hidden">
                <div
                  className="absolute inset-0 opacity-75"
                  style={{
                    background: cover
                      ? `radial-gradient(circle at 75% 25%, ${cover.accentColor}55, transparent 60%), linear-gradient(135deg, #191920 0%, #09090B 100%)`
                      : '#191920',
                  }}
                />
                <div className="relative z-10 flex items-end justify-between w-full gap-3">
                  <div className="flex -space-x-3">
                    {previews.map((p) => (
                      <div
                        key={p.id}
                        className="w-16 rounded-xl overflow-hidden border-2 border-[#111116] shadow-xl"
                      >
                        <MediaArtwork media={p} aspect="poster" size="xs" showTitleOverlay={false} />
                      </div>
                    ))}
                  </div>
                  <span className="rounded-full bg-black/60 backdrop-blur-md px-2.5 py-1 text-[10px] font-medium text-[#F5F5F7]">
                    {col.mediaIds.length} items
                  </span>
                </div>
              </Link>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
                    <span>@{col.authorUsername}</span>
                    <span className="capitalize">{col.layout}</span>
                  </div>
                  <Link to={`/collections/${col.id}`}>
                    <h2 className="mt-1 font-display text-lg font-bold group-hover:text-[#9D7CFF] transition-colors">
                      {col.title}
                    </h2>
                  </Link>
                  <p className="mt-1.5 text-xs text-[#A1A1AA] line-clamp-2">{col.description}</p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#27272F]/70">
                  <div className="flex flex-wrap gap-1">
                    {col.tags.slice(0, 2).map((t) => (
                      <span
                        key={t}
                        className="rounded-md bg-[#191920] px-2 py-0.5 text-[10px] text-[#A1A1AA]"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleCollectionLike(col.id)}
                      className={`inline-flex items-center gap-1 text-xs ${
                        col.likedByMe ? 'text-[#E8A0BF]' : 'text-[#A1A1AA]'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${col.likedByMe ? 'fill-current' : ''}`} />
                      {col.likes}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCollectionBookmark(col.id)}
                      className={`inline-flex items-center gap-1 text-xs ${
                        col.bookmarkedByMe ? 'text-[#9D7CFF]' : 'text-[#A1A1AA]'
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${col.bookmarkedByMe ? 'fill-current' : ''}`} />
                      {col.bookmarks}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
