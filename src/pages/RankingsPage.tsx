import React, { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Crown,
  Download,
  Eye,
  GripVertical,
  Heart,
  Layers,
  Plus,
  RotateCcw,
  Share2,
  Trash2,
  Trophy,
  Undo2,
  X,
} from 'lucide-react';
import { useLore } from '../context/LoreContext';
import { MediaArtwork } from '../components/common/MediaArtwork';
import { MediaCategory, RankingPosition, TierRow, Visibility } from '../types/lore';
import { CATEGORY_META } from '../utils/taste';

const SortableRankingRow: React.FC<{
  pos: RankingPosition;
  idx: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onNoteChange: (note: string) => void;
  onRemove: () => void;
}> = ({ pos, idx, total, onMoveUp, onMoveDown, onNoteChange, onRemove }) => {
  const { getMediaById } = useLore();
  const media = getMediaById(pos.mediaId);
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: pos.mediaId,
  });

  if (!media) return null;

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-[#27272F] bg-[#111116] p-3.5"
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag ${media.title}`}
          className="cursor-grab active:cursor-grabbing p-1.5 rounded-lg text-[#A1A1AA] hover:bg-[#191920] hover:text-[#F5F5F7]"
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl font-display font-bold text-sm shrink-0 ${
            idx === 0
              ? 'bg-[#FBBF24] text-[#09090B]'
              : idx === 1
              ? 'bg-[#E2E8F0] text-[#09090B]'
              : idx === 2
              ? 'bg-[#D97706] text-[#09090B]'
              : 'bg-[#191920] text-[#F5F5F7] border border-[#27272F]'
          }`}
        >
          #{idx + 1}
        </div>

        <MediaArtwork
          media={media}
          aspect="square"
          size="xs"
          showTitleOverlay={false}
          className="w-12 rounded-xl shrink-0"
        />

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <p className="font-display font-semibold text-sm truncate">{media.title}</p>
            <span className="text-[11px] text-[#A1A1AA] hidden sm:inline">• {media.year}</span>
          </div>
          <input
            value={pos.note}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder="Add your explanation for this rank..."
            className="w-full rounded-lg border border-[#27272F]/70 bg-[#09090B] px-2.5 py-1 text-xs text-[#A1A1AA] focus:text-[#F5F5F7] focus:border-[#9D7CFF] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center gap-1 self-end sm:self-center">
        <button
          type="button"
          disabled={idx === 0}
          onClick={onMoveUp}
          aria-label={`Move ${media.title} up`}
          className="rounded-lg border border-[#27272F] bg-[#191920] p-1.5 text-[#A1A1AA] hover:text-[#F5F5F7] disabled:opacity-30"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={idx === total - 1}
          onClick={onMoveDown}
          aria-label={`Move ${media.title} down`}
          className="rounded-lg border border-[#27272F] bg-[#191920] p-1.5 text-[#A1A1AA] hover:text-[#F5F5F7] disabled:opacity-30"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${media.title}`}
          className="rounded-lg border border-[#27272F] bg-[#191920] p-1.5 text-red-400 hover:bg-red-500/10"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

export const RankingsPage: React.FC = () => {
  const {
    state,
    currentUser,
    getMediaById,
    createRanking,
    updateRanking,
    toggleRankingLike,
    updateTierList,
    pushToast,
  } = useLore();

  const [tab, setTab] = useState<'rankings' | 'tierlist'>('rankings');
  const [selectedRankingId, setSelectedRankingId] = useState(state.rankings[0]?.id ?? '');
  const [creatingRanking, setCreatingRanking] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSize, setNewSize] = useState<number>(5);
  const [newCat, setNewCat] = useState<MediaCategory | 'mixed'>('mixed');
  const [addItemSelect, setAddItemSelect] = useState(state.media[0]?.id ?? '');
  const [shareCardOpen, setShareCardOpen] = useState(false);

  // Tier list state
  const activeTierList = state.tierLists[0];
  const [tierHistory, setTierHistory] = useState<TierRow[][]>([]);
  const [tierPreviewMode, setTierPreviewMode] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const activeRanking =
    state.rankings.find((r) => r.id === selectedRankingId) ?? state.rankings[0];

  const handleDragEnd = (event: DragEndEvent) => {
    if (!activeRanking) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = activeRanking.items.findIndex((i) => i.mediaId === active.id);
    const newIndex = activeRanking.items.findIndex((i) => i.mediaId === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(activeRanking.items, oldIndex, newIndex).map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));
    updateRanking(activeRanking.id, { items: reordered });
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    if (!activeRanking) return;
    const target = idx + dir;
    if (target < 0 || target >= activeRanking.items.length) return;
    const reordered = arrayMove(activeRanking.items, idx, target).map((item, i) => ({
      ...item,
      rank: i + 1,
    }));
    updateRanking(activeRanking.id, { items: reordered });
  };

  const handleCreateRanking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const seedItems = state.media
      .filter((m) => newCat === 'mixed' || m.category === newCat)
      .slice(0, Math.min(3, newSize))
      .map((m, i) => ({ mediaId: m.id, rank: i + 1, note: '' }));

    const created = createRanking({
      title: newTitle.trim(),
      description: 'Custom curated ranking built in LORE Ranking Studio.',
      category: newCat,
      maxItems: newSize,
      items: seedItems,
      honourableMentions: [],
      coverMediaId: seedItems[0]?.mediaId ?? state.media[0].id,
      visibility: 'public',
    });
    setSelectedRankingId(created.id);
    setCreatingRanking(false);
    setNewTitle('');
  };

  // Tier list helpers
  const assignToTier = (mediaId: string, targetTierId: string | 'unranked') => {
    if (!activeTierList) return;
    setTierHistory((h) => [...h.slice(-9), activeTierList.tiers]);

    const cleanedTiers = activeTierList.tiers.map((t) => ({
      ...t,
      mediaIds: t.mediaIds.filter((id) => id !== mediaId),
    }));
    let nextUnranked = activeTierList.unrankedIds.filter((id) => id !== mediaId);

    if (targetTierId === 'unranked') {
      nextUnranked = [...nextUnranked, mediaId];
    } else {
      const idx = cleanedTiers.findIndex((t) => t.id === targetTierId);
      if (idx >= 0) cleanedTiers[idx].mediaIds.push(mediaId);
    }

    updateTierList(activeTierList.id, { tiers: cleanedTiers, unrankedIds: nextUnranked });
  };

  const undoTier = () => {
    if (!activeTierList || tierHistory.length === 0) return;
    const prevTiers = tierHistory[tierHistory.length - 1];
    const allPlaced = new Set(prevTiers.flatMap((t) => t.mediaIds));
    const allKnown = state.media.slice(0, 16).map((m) => m.id);
    updateTierList(activeTierList.id, {
      tiers: prevTiers,
      unrankedIds: allKnown.filter((id) => !allPlaced.has(id)),
    });
    setTierHistory((h) => h.slice(0, -1));
    pushToast('Tier change undone');
  };

  const resetTiers = () => {
    if (!activeTierList) return;
    setTierHistory((h) => [...h.slice(-9), activeTierList.tiers]);
    const cleared = activeTierList.tiers.map((t) => ({ ...t, mediaIds: [] }));
    const allIds = state.media.slice(0, 14).map((m) => m.id);
    updateTierList(activeTierList.id, { tiers: cleared, unrankedIds: allIds });
    pushToast('Tier list reset to unranked tray');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9D7CFF]">
            Signature Feature
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-4xl font-bold">Ranking Studio</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Build podium Top 5/10/25 lists and shareable S–F tier matrices with drag-and-drop or keyboard controls.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#27272F] bg-[#111116] p-1 w-fit">
          <button
            type="button"
            onClick={() => setTab('rankings')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'rankings' ? 'bg-[#9D7CFF] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#F5F5F7]'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Podium Rankings
          </button>
          <button
            type="button"
            onClick={() => setTab('tierlist')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'tierlist' ? 'bg-[#E8A0BF] text-[#09090B]' : 'text-[#A1A1AA] hover:text-[#F5F5F7]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Tier-List Builder
          </button>
        </div>
      </div>

      {tab === 'rankings' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sidebar list of rankings */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">Saved Rankings</h2>
              <button
                type="button"
                onClick={() => setCreatingRanking((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl bg-[#9D7CFF] px-3 py-1.5 text-xs font-semibold text-[#09090B]"
              >
                <Plus className="h-3.5 w-3.5" /> New List
              </button>
            </div>

            {creatingRanking && (
              <form
                onSubmit={handleCreateRanking}
                className="rounded-2xl border border-[#9D7CFF]/40 bg-[#111116] p-4 space-y-3"
              >
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Top 10 Anime Openings..."
                  className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-2 text-xs text-[#F5F5F7]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newSize}
                    onChange={(e) => setNewSize(Number(e.target.value))}
                    className="rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-2 text-xs text-[#F5F5F7]"
                  >
                    <option value={5}>Top 5</option>
                    <option value={10}>Top 10</option>
                    <option value={25}>Top 25</option>
                  </select>
                  <select
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value as MediaCategory | 'mixed')}
                    className="rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-2 text-xs text-[#F5F5F7]"
                  >
                    <option value="mixed">Mixed</option>
                    {Object.entries(CATEGORY_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#9D7CFF] py-2 text-xs font-semibold text-[#09090B]"
                >
                  Create Ranking
                </button>
              </form>
            )}

            <div className="space-y-2.5">
              {state.rankings.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRankingId(r.id)}
                  className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                    activeRanking?.id === r.id
                      ? 'border-[#9D7CFF] bg-[#9D7CFF]/10'
                      : 'border-[#27272F] bg-[#111116] hover:border-[#3F3F4A]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
                    <span>@{r.authorUsername}</span>
                    <span className="capitalize">{r.visibility}</span>
                  </div>
                  <p className="mt-1 font-display font-semibold text-sm">{r.title}</p>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    {r.items.length} / Top {r.maxItems} • {r.likes} likes
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Active Ranking Canvas */}
          {activeRanking && (
            <div className="lg:col-span-8 space-y-6">
              <div className="rounded-3xl border border-[#27272F] bg-[#111116] p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9D7CFF]">
                      Top {activeRanking.maxItems} • {activeRanking.visibility}
                    </span>
                    <h2 className="mt-1 font-display text-2xl font-bold">{activeRanking.title}</h2>
                    <p className="mt-1 text-xs sm:text-sm text-[#A1A1AA]">
                      {activeRanking.description}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleRankingLike(activeRanking.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium ${
                        activeRanking.likedByMe
                          ? 'border-[#E8A0BF] bg-[#E8A0BF]/15 text-[#E8A0BF]'
                          : 'border-[#27272F] bg-[#191920]'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${activeRanking.likedByMe ? 'fill-current' : ''}`} />
                      {activeRanking.likes}
                    </button>
                    <select
                      value={activeRanking.visibility}
                      onChange={(e) =>
                        updateRanking(activeRanking.id, {
                          visibility: e.target.value as Visibility,
                        })
                      }
                      className="rounded-xl border border-[#27272F] bg-[#191920] px-2.5 py-2 text-xs"
                    >
                      <option value="public">Public</option>
                      <option value="unlisted">Unlisted</option>
                      <option value="private">Private</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setShareCardOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#9D7CFF] px-3.5 py-2 text-xs font-semibold text-[#09090B]"
                    >
                      <Share2 className="h-3.5 w-3.5" /> Export Card
                    </button>
                  </div>
                </div>

                {/* Top 3 Podium */}
                {activeRanking.items.length >= 3 && (
                  <div className="grid grid-cols-3 gap-3 items-end pt-4 pb-2 border-y border-[#27272F]/70">
                    {[1, 0, 2].map((podiumOrder) => {
                      const pos = activeRanking.items[podiumOrder];
                      const m = pos ? getMediaById(pos.mediaId) : undefined;
                      if (!pos || !m) return null;
                      const isFirst = podiumOrder === 0;
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col items-center text-center ${
                            isFirst ? 'order-2 -mt-4' : podiumOrder === 1 ? 'order-1' : 'order-3'
                          }`}
                        >
                          {isFirst && <Crown className="h-5 w-5 text-[#FBBF24] mb-1" />}
                          <div
                            className={`w-full max-w-[130px] rounded-2xl overflow-hidden border-2 shadow-xl ${
                              isFirst
                                ? 'border-[#FBBF24]'
                                : podiumOrder === 1
                                ? 'border-[#CBD5E1]'
                                : 'border-[#D97706]'
                            }`}
                          >
                            <MediaArtwork media={m} aspect="poster" size="xs" />
                          </div>
                          <span className="mt-2 font-display text-xs font-bold">
                            #{pos.rank} {m.title}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Add item to ranking */}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={addItemSelect}
                    onChange={(e) => setAddItemSelect(e.target.value)}
                    className="flex-1 min-w-[180px] rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-2 text-xs text-[#F5F5F7]"
                  >
                    {state.media.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} ({CATEGORY_META[m.category].label})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeRanking.items.some((i) => i.mediaId === addItemSelect)) {
                        pushToast('Already in this ranking');
                        return;
                      }
                      const next = [
                        ...activeRanking.items,
                        { mediaId: addItemSelect, rank: activeRanking.items.length + 1, note: '' },
                      ];
                      updateRanking(activeRanking.id, { items: next });
                      pushToast('Added to ranking', undefined, 'success');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#27272F] bg-[#191920] px-3.5 py-2 text-xs font-medium hover:border-[#9D7CFF]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Position
                  </button>
                </div>

                {/* Draggable Sortable List */}
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={activeRanking.items.map((i) => i.mediaId)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-2.5">
                      {activeRanking.items.map((pos, idx) => (
                        <SortableRankingRow
                          key={pos.mediaId}
                          pos={pos}
                          idx={idx}
                          total={activeRanking.items.length}
                          onMoveUp={() => moveItem(idx, -1)}
                          onMoveDown={() => moveItem(idx, 1)}
                          onNoteChange={(note) => {
                            const updated = activeRanking.items.map((item) =>
                              item.mediaId === pos.mediaId ? { ...item, note } : item
                            );
                            updateRanking(activeRanking.id, { items: updated });
                          }}
                          onRemove={() => {
                            const updated = activeRanking.items
                              .filter((item) => item.mediaId !== pos.mediaId)
                              .map((item, i) => ({ ...item, rank: i + 1 }));
                            updateRanking(activeRanking.id, { items: updated });
                          }}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>

                {/* Honourable Mentions */}
                <div className="pt-3 border-t border-[#27272F]">
                  <p className="text-xs font-semibold text-[#A1A1AA] mb-2">Honourable Mentions</p>
                  <div className="flex flex-wrap gap-2">
                    {activeRanking.honourableMentions.map((id) => {
                      const m = getMediaById(id);
                      if (!m) return null;
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#27272F] bg-[#191920] px-3 py-1 text-xs"
                        >
                          {m.title}
                          <button
                            type="button"
                            onClick={() =>
                              updateRanking(activeRanking.id, {
                                honourableMentions: activeRanking.honourableMentions.filter(
                                  (x) => x !== id
                                ),
                              })
                            }
                            aria-label={`Remove ${m.title} from honourable mentions`}
                            className="text-[#A1A1AA] hover:text-red-400"
                          >
                            ×
                          </button>
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Interactive Tier-List Builder */
        activeTierList && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#27272F] bg-[#111116] p-4">
              <div>
                <h2 className="font-display text-xl font-bold">{activeTierList.title}</h2>
                <p className="text-xs text-[#A1A1AA]">{activeTierList.description}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={tierHistory.length === 0}
                  onClick={undoTier}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#27272F] bg-[#191920] px-3 py-2 text-xs font-medium disabled:opacity-40"
                >
                  <Undo2 className="h-3.5 w-3.5" /> Undo
                </button>
                <button
                  type="button"
                  onClick={resetTiers}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#27272F] bg-[#191920] px-3 py-2 text-xs font-medium"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
                <button
                  type="button"
                  onClick={() => setTierPreviewMode((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#27272F] bg-[#191920] px-3 py-2 text-xs font-medium"
                >
                  <Eye className="h-3.5 w-3.5" /> {tierPreviewMode ? 'Edit Mode' : 'Preview'}
                </button>
                <button
                  type="button"
                  onClick={() => setShareCardOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#E8A0BF] px-3.5 py-2 text-xs font-semibold text-[#09090B]"
                >
                  <Share2 className="h-3.5 w-3.5" /> Export Card
                </button>
              </div>
            </div>

            {/* Tiers */}
            <div className="space-y-2.5">
              {activeTierList.tiers.map((tier) => (
                <div
                  key={tier.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    const mediaId = e.dataTransfer.getData('text/plain');
                    if (mediaId) assignToTier(mediaId, tier.id);
                  }}
                  className="flex flex-col sm:flex-row rounded-2xl border border-[#27272F] bg-[#111116] overflow-hidden min-h-[88px]"
                >
                  {/* Editable Tier Header */}
                  <div
                    className="sm:w-40 p-3 flex sm:flex-col items-center justify-between sm:justify-center gap-2 shrink-0 text-[#09090B]"
                    style={{ backgroundColor: tier.color }}
                  >
                    {tierPreviewMode ? (
                      <span className="font-display font-bold text-sm text-center">{tier.label}</span>
                    ) : (
                      <>
                        <input
                          value={tier.label}
                          onChange={(e) => {
                            const updated = activeTierList.tiers.map((t) =>
                              t.id === tier.id ? { ...t, label: e.target.value } : t
                            );
                            updateTierList(activeTierList.id, { tiers: updated });
                          }}
                          className="w-full bg-black/15 rounded-lg px-2 py-1 text-xs font-bold text-center text-[#09090B] focus:outline-none"
                        />
                        <input
                          type="color"
                          value={tier.color}
                          onChange={(e) => {
                            const updated = activeTierList.tiers.map((t) =>
                              t.id === tier.id ? { ...t, color: e.target.value } : t
                            );
                            updateTierList(activeTierList.id, { tiers: updated });
                          }}
                          aria-label={`Tier ${tier.label} color`}
                          className="h-5 w-10 rounded cursor-pointer border-none bg-transparent"
                        />
                      </>
                    )}
                  </div>

                  {/* Placed Media Cards */}
                  <div className="flex-1 p-3 flex flex-wrap items-center gap-2.5 bg-[#09090B]/40">
                    {tier.mediaIds.length === 0 ? (
                      <span className="text-xs text-[#A1A1AA]/60">
                        Drag media cards here or use the quick tier selector below
                      </span>
                    ) : (
                      tier.mediaIds.map((mId) => {
                        const m = getMediaById(mId);
                        if (!m) return null;
                        return (
                          <div
                            key={mId}
                            draggable={!tierPreviewMode}
                            onDragStart={(e) => e.dataTransfer.setData('text/plain', mId)}
                            className="group relative w-20 rounded-xl overflow-hidden border border-[#27272F] bg-[#191920] cursor-grab"
                          >
                            <MediaArtwork media={m} aspect="poster" size="xs" />
                            {!tierPreviewMode && (
                              <button
                                type="button"
                                onClick={() => assignToTier(mId, 'unranked')}
                                aria-label={`Move ${m.title} back to tray`}
                                className="absolute top-1 right-1 rounded-full bg-black/75 p-1 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <X className="h-2.5 w-2.5" />
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Unranked Item Tray */}
            {!tierPreviewMode && (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const mediaId = e.dataTransfer.getData('text/plain');
                  if (mediaId) assignToTier(mediaId, 'unranked');
                }}
                className="rounded-3xl border border-[#27272F] bg-[#111116] p-5 space-y-3"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Unranked Tray ({activeTierList.unrankedIds.length}) — Drag or click a tier letter
                </p>
                <div className="flex flex-wrap gap-3">
                  {activeTierList.unrankedIds.map((mId) => {
                    const m = getMediaById(mId);
                    if (!m) return null;
                    return (
                      <div
                        key={mId}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', mId)}
                        className="w-28 rounded-2xl border border-[#27272F] bg-[#191920] p-1.5 space-y-1.5 cursor-grab"
                      >
                        <MediaArtwork media={m} aspect="poster" size="xs" className="rounded-xl" />
                        <div className="flex items-center justify-between gap-0.5">
                          {activeTierList.tiers.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => assignToTier(mId, t.id)}
                              title={`Assign to ${t.label}`}
                              className="flex-1 rounded text-[9px] font-bold py-0.5 text-[#09090B]"
                              style={{ backgroundColor: t.color }}
                            >
                              {t.label[0]}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )
      )}

      {/* Exportable Social Ranking Card Modal */}
      {shareCardOpen && activeRanking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl border border-[#27272F] bg-[#111116] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">Shareable Ranking Card</h3>
              <button
                type="button"
                onClick={() => setShareCardOpen(false)}
                className="p-1.5 text-[#A1A1AA] hover:text-[#F5F5F7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-3xl border border-[#9D7CFF]/40 bg-gradient-to-br from-[#191920] via-[#111116] to-[#09090B] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold tracking-widest text-[#9D7CFF]">
                  LORE • @{currentUser.username}
                </span>
                <Trophy className="h-4 w-4 text-[#FBBF24]" />
              </div>
              <h4 className="font-display text-xl font-bold">{activeRanking.title}</h4>
              <div className="space-y-2">
                {activeRanking.items.slice(0, 5).map((pos) => {
                  const m = getMediaById(pos.mediaId);
                  if (!m) return null;
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-xl bg-black/40 px-3 py-2 border border-white/10"
                    >
                      <span className="text-xs font-semibold">
                        <span className="text-[#9D7CFF] mr-2">#{pos.rank}</span>
                        {m.title}
                      </span>
                      <span className="text-[11px] text-[#A1A1AA]">{m.year}</span>
                    </div>
                  );
                })}
              </div>
              <p className="text-[10px] text-[#A1A1AA] text-center pt-1">
                lore.app/{currentUser.username}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`https://lore.app/${currentUser.username}/rankings/${activeRanking.id}`);
                  pushToast('Public link copied', undefined, 'success');
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#27272F] bg-[#191920] py-2.5 text-xs font-medium"
              >
                <Copy className="h-3.5 w-3.5" /> Copy Public Link
              </button>
              <button
                type="button"
                onClick={() => {
                  const svgText = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="420"><rect width="100%" height="100%" fill="#09090B"/><text x="36" y="54" fill="#9D7CFF" font-size="18" font-family="sans-serif">LORE • @${currentUser.username}</text><text x="36" y="96" fill="#F5F5F7" font-size="24" font-family="sans-serif">${activeRanking.title}</text></svg>`;
                  const blob = new Blob([svgText], { type: 'image/svg+xml' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `lore-ranking-${activeRanking.id}.svg`;
                  a.click();
                  URL.revokeObjectURL(url);
                  pushToast('Ranking card exported', undefined, 'success');
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#9D7CFF] py-2.5 text-xs font-semibold text-[#09090B]"
              >
                <Download className="h-3.5 w-3.5" /> Export Card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
