import React, { useEffect, useMemo, useState } from 'react';
import { Globe, Heart, Loader2, Plus, Search, Star, X } from 'lucide-react';
import { useLore } from '../../context/LoreContext';
import { CompletionStatus, MediaCategory, MediaItem, Visibility } from '../../types/lore';
import { CATEGORY_META, STATUS_LABELS } from '../../utils/taste';
import { MediaArtwork } from '../common/MediaArtwork';
import { matchesLocalCriteria, searchUniversalWeb } from '../../services/liveSearch';

export const AddToLibraryModal: React.FC = () => {
  const {
    state,
    currentUser,
    addModalOpen,
    addModalMediaId,
    closeAddModal,
    getMediaById,
    getLibraryEntry,
    importLiveMedia,
    upsertLibraryEntry,
    addCustomMedia,
  } = useLore();

  const [query, setQuery] = useState('');
  const [searchCat, setSearchCat] = useState<MediaCategory | 'all'>('all');
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [creatingCustom, setCreatingCustom] = useState(false);

  const [liveResults, setLiveResults] = useState<MediaItem[]>([]);
  const [searchingLive, setSearchingLive] = useState(false);

  // Entry fields
  const [rating, setRating] = useState(9);
  const [status, setStatus] = useState<CompletionStatus>('completed');
  const [isFavourite, setIsFavourite] = useState(false);
  const [notes, setNotes] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [collectionIds, setCollectionIds] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<Visibility>('public');

  // Custom item fields
  const [customTitle, setCustomTitle] = useState('');
  const [customCreator, setCustomCreator] = useState('');
  const [customCategory, setCustomCategory] = useState<MediaCategory>('custom');
  const [customImageUrl, setCustomImageUrl] = useState('');

  useEffect(() => {
    if (!addModalOpen) return;
    setCreatingCustom(false);
    setQuery('');
    setSearchCat('all');
    setLiveResults([]);
    const targetId = addModalMediaId ?? state.media[0]?.id ?? null;
    setSelectedMediaId(targetId);
  }, [addModalOpen, addModalMediaId, state.media]);

  // Automatic debounced live web search when typing inside Add Modal
  useEffect(() => {
    if (!addModalOpen || addModalMediaId || creatingCustom) return;
    const q = query.trim();
    if (q.length < 2) {
      setLiveResults([]);
      setSearchingLive(false);
      return;
    }

    const controller = new AbortController();
    setSearchingLive(true);
    const timer = setTimeout(async () => {
      try {
        const res = await searchUniversalWeb(
          { query: q, category: searchCat },
          controller.signal
        );
        if (!controller.signal.aborted) {
          setLiveResults(res);
          setSearchingLive(false);
        }
      } catch {
        if (!controller.signal.aborted) setSearchingLive(false);
      }
    }, 340);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [addModalOpen, addModalMediaId, creatingCustom, query, searchCat]);

  useEffect(() => {
    if (!selectedMediaId) return;
    const existing = getLibraryEntry(selectedMediaId);
    const media = getMediaById(selectedMediaId);
    if (existing) {
      setRating(existing.personalRating);
      setStatus(existing.status);
      setIsFavourite(existing.isFavourite);
      setNotes(existing.notes);
      setTagsInput(existing.tags.join(', '));
      setCollectionIds(existing.collectionIds);
      setVisibility(existing.visibility);
    } else {
      setRating(8.5);
      setStatus(media ? CATEGORY_META[media.category].statuses[0] : 'completed');
      setIsFavourite(false);
      setNotes('');
      setTagsInput('');
      setCollectionIds([]);
      setVisibility(state.settings.defaultCollectionVisibility);
    }
  }, [selectedMediaId, getLibraryEntry, getMediaById, state.settings.defaultCollectionVisibility]);

  const filteredMedia = useMemo(() => {
    const local = state.media
      .filter((m) => matchesLocalCriteria(m, { query, category: searchCat }))
      .slice(0, 12);
    return local;
  }, [query, searchCat, state.media]);

  const myCollections = useMemo(
    () => state.collections.filter((c) => c.authorUsername === currentUser.username),
    [state.collections, currentUser.username]
  );

  if (!addModalOpen) return null;

  const selectedMedia = selectedMediaId ? getMediaById(selectedMediaId) : undefined;
  const availableStatuses = selectedMedia
    ? CATEGORY_META[selectedMedia.category].statuses
    : CATEGORY_META.custom.statuses;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingCustom) {
      if (!customTitle.trim()) return;
      const created = addCustomMedia({
        title: customTitle.trim(),
        subtitle: customCreator.trim() || 'Personal Universe Entry',
        category: customCategory,
        year: new Date().getFullYear(),
        creator: customCreator.trim() || currentUser.displayName,
        synopsis: notes.trim() || 'Custom entry added to your Universal Library.',
        genres: ['Curated'],
        tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
        imageUrl: customImageUrl.trim() || undefined,
        accentColor: '#9D7CFF',
        secondaryColor: '#191920',
      });
      upsertLibraryEntry({
        mediaId: created.id,
        personalRating: rating,
        status,
        isFavourite,
        notes,
        tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
        collectionIds,
        visibility,
      });
      closeAddModal();
      return;
    }

    if (!selectedMediaId) return;
    upsertLibraryEntry({
      mediaId: selectedMediaId,
      personalRating: rating,
      status,
      isFavourite,
      notes,
      tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
      collectionIds,
      visibility,
    });
    closeAddModal();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Add or edit library entry"
    >
      <div className="w-full max-w-2xl rounded-3xl border border-[#27272F] bg-[#111116] shadow-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between border-b border-[#27272F] px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F5F5F7]">
              {creatingCustom ? 'Create Custom Media Entry' : 'Save to Universal Library'}
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Search local pins + live internet datasets (Anime, Movies, Songs, Games, Books, Athletes & more).
            </p>
          </div>
          <button
            type="button"
            onClick={closeAddModal}
            className="rounded-xl p-2 text-[#A1A1AA] hover:bg-[#191920] hover:text-[#F5F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {!addModalMediaId && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA]" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Type anything to search across local & web datasets..."
                    className="w-full rounded-xl border border-[#27272F] bg-[#09090B] pl-10 pr-8 py-2.5 text-sm text-[#F5F5F7] focus:border-[#9D7CFF] focus:outline-none"
                  />
                  {searchingLive && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-[#9D7CFF]" />
                  )}
                </div>
                <select
                  value={searchCat}
                  onChange={(e) => setSearchCat(e.target.value as MediaCategory | 'all')}
                  aria-label="Filter category"
                  className="rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-2.5 text-xs text-[#F5F5F7]"
                >
                  <option value="all">All Categories</option>
                  {Object.entries(CATEGORY_META).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setCreatingCustom((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#27272F] bg-[#191920] px-3 py-2.5 text-xs font-medium text-[#F5F5F7]"
                >
                  <Plus className="h-3.5 w-3.5 text-[#E8A0BF]" />
                  {creatingCustom ? 'Search' : 'Custom'}
                </button>
              </div>

              {!creatingCustom && (
                <div className="space-y-3">
                  {liveResults.length > 0 && (
                    <div>
                      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#4ADE80] mb-1.5">
                        <Globe className="h-3 w-3" /> Live Universal Web Matches ({liveResults.length})
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-36 overflow-y-auto pr-1">
                        {liveResults.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              const saved = importLiveMedia(m);
                              setSelectedMediaId(saved.id);
                            }}
                            className={`flex items-center gap-2 rounded-xl border p-1.5 text-left transition-colors ${
                              selectedMediaId === m.id
                                ? 'border-[#4ADE80] bg-[#4ADE80]/20'
                                : 'border-[#4ADE80]/30 bg-[#4ADE80]/10 hover:border-[#4ADE80]'
                            }`}
                          >
                            <MediaArtwork media={m} aspect="square" size="xs" showTitleOverlay={false} className="w-10 rounded-lg shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-medium truncate">{m.title}</p>
                              <p className="text-[10px] text-[#A1A1AA] truncate">{CATEGORY_META[m.category].label}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-40 overflow-y-auto pr-1">
                    {filteredMedia.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedMediaId(m.id)}
                        className={`flex items-center gap-2 rounded-xl border p-1.5 text-left transition-all ${
                          selectedMediaId === m.id
                            ? 'border-[#9D7CFF] bg-[#9D7CFF]/15'
                            : 'border-[#27272F] bg-[#191920]/60 hover:border-[#3F3F4A]'
                        }`}
                      >
                        <MediaArtwork media={m} aspect="square" size="xs" showTitleOverlay={false} className="w-10 rounded-lg shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#F5F5F7] truncate">{m.title}</p>
                          <p className="text-[10px] text-[#A1A1AA] truncate">{CATEGORY_META[m.category].label}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {creatingCustom ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-[#27272F] bg-[#09090B] p-4">
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Title *</label>
                <input
                  required
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#27272F] bg-[#111116] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Creator / Artist</label>
                <input
                  value={customCreator}
                  onChange={(e) => setCustomCreator(e.target.value)}
                  className="w-full rounded-xl border border-[#27272F] bg-[#111116] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Category</label>
                <select
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value as MediaCategory)}
                  className="w-full rounded-xl border border-[#27272F] bg-[#111116] px-3 py-2 text-sm"
                >
                  {Object.entries(CATEGORY_META).map(([key, meta]) => (
                    <option key={key} value={key}>{meta.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Cover Image URL (optional)</label>
                <input
                  value={customImageUrl}
                  onChange={(e) => setCustomImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-[#27272F] bg-[#111116] px-3 py-2 text-sm"
                />
              </div>
            </div>
          ) : (
            selectedMedia && (
              <div className="flex items-center gap-4 rounded-2xl border border-[#27272F] bg-[#09090B] p-3.5">
                <MediaArtwork media={selectedMedia} size="xs" showTitleOverlay={false} className="w-14 rounded-xl shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9D7CFF]">
                    {CATEGORY_META[selectedMedia.category].label} • {selectedMedia.year}
                  </span>
                  <h3 className="font-display text-base font-bold truncate">{selectedMedia.title}</h3>
                  <p className="text-xs text-[#A1A1AA] truncate">{selectedMedia.creator}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsFavourite((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium ${
                    isFavourite
                      ? 'border-[#E8A0BF] bg-[#E8A0BF]/15 text-[#E8A0BF]'
                      : 'border-[#27272F] bg-[#191920] text-[#A1A1AA]'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${isFavourite ? 'fill-current' : ''}`} />
                  {isFavourite ? 'Favourited' : 'Favourite'}
                </button>
              </div>
            )
          )}

          {/* Status + Rating */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-2">Status</label>
              <div className="flex flex-wrap gap-1.5">
                {availableStatuses.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatus(st)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border ${
                      status === st
                        ? 'border-[#9D7CFF] bg-[#9D7CFF]/20 text-[#F5F5F7]'
                        : 'border-[#27272F] bg-[#191920] text-[#A1A1AA]'
                    }`}
                  >
                    {STATUS_LABELS[st]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-medium text-[#A1A1AA]">Personal Rating</label>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-[#FBBF24]">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {rating.toFixed(1)} / 10
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={0.1}
                value={rating}
                onChange={(e) => setRating(parseFloat(e.target.value))}
                className="w-full accent-[#9D7CFF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Personal Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Thoughts, memories, rewatch notes..."
                className="w-full rounded-xl border border-[#27272F] bg-[#09090B] p-3 text-sm"
              />
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Tags</label>
                <input
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="masterpiece, late night..."
                  className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Visibility</label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as Visibility)}
                  className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-2 text-sm"
                >
                  <option value="public">Public</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="private">Private</option>
                </select>
              </div>
            </div>
          </div>

          {myCollections.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-2">Collections</label>
              <div className="flex flex-wrap gap-2">
                {myCollections.map((col) => {
                  const active = collectionIds.includes(col.id);
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() =>
                        setCollectionIds((prev) =>
                          prev.includes(col.id) ? prev.filter((id) => id !== col.id) : [...prev, col.id]
                        )
                      }
                      className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                        active
                          ? 'border-[#9D7CFF] bg-[#9D7CFF]/20 text-[#F5F5F7]'
                          : 'border-[#27272F] bg-[#191920] text-[#A1A1AA]'
                      }`}
                    >
                      {col.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#27272F]">
            <button
              type="button"
              onClick={closeAddModal}
              className="rounded-xl border border-[#27272F] bg-[#191920] px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#9D7CFF] px-5 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#8A64FF]"
            >
              Save to Library
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
