import React, { useState } from 'react';
import { FolderPlus, X } from 'lucide-react';
import { useLore } from '../../context/LoreContext';
import { CollectionLayout, MediaCategory, Visibility } from '../../types/lore';
import { CATEGORY_META } from '../../utils/taste';

export const QuickCollectionModal: React.FC = () => {
  const { state, quickCollectionOpen, setQuickCollectionOpen, createCollection } = useLore();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MediaCategory | 'mixed'>('mixed');
  const [layout, setLayout] = useState<CollectionLayout>('editorial');
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [selectedIds, setSelectedIds] = useState<string[]>(['aot', 'interstellar']);
  const [tags, setTags] = useState('Curated, Identity');

  if (!quickCollectionOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createCollection({
      title: title.trim(),
      description: description.trim() || 'A curated corner of my personal universe.',
      category,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      coverMediaId: selectedIds[0] ?? state.media[0].id,
      mediaIds: selectedIds,
      layout,
      visibility,
    });
    setTitle('');
    setDescription('');
    setQuickCollectionOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Create collection"
    >
      <div className="w-full max-w-xl rounded-3xl border border-[#27272F] bg-[#111116] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#27272F] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <FolderPlus className="h-5 w-5 text-[#9D7CFF]" />
            <h2 className="font-display text-lg font-bold text-[#F5F5F7]">New Collection</h2>
          </div>
          <button
            type="button"
            onClick={() => setQuickCollectionOpen(false)}
            className="rounded-xl p-1.5 text-[#A1A1AA] hover:bg-[#191920] hover:text-[#F5F5F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Collection Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Comfort Characters, Albums for Rainy Nights..."
              className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F5F5F7] focus:border-[#9D7CFF] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell visitors the mood or story behind this curation..."
              className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3.5 py-2 text-sm text-[#F5F5F7] focus:border-[#9D7CFF] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MediaCategory | 'mixed')}
                className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-2 text-sm text-[#F5F5F7]"
              >
                <option value="mixed">Mixed Universe</option>
                {Object.entries(CATEGORY_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Layout</label>
              <select
                value={layout}
                onChange={(e) => setLayout(e.target.value as CollectionLayout)}
                className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-2 text-sm text-[#F5F5F7]"
              >
                <option value="editorial">Editorial</option>
                <option value="grid">Poster Grid</option>
                <option value="ranked">Ranked</option>
                <option value="list">Compact List</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Visibility</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as Visibility)}
                className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-2 text-sm text-[#F5F5F7]"
              >
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="private">Private</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Tags</label>
            <input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3.5 py-2 text-sm text-[#F5F5F7]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-2">
              Pick Initial Titles ({selectedIds.length} selected)
            </label>
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
              {state.media.map((m) => {
                const active = selectedIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setSelectedIds((prev) =>
                        prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                      )
                    }
                    className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                      active
                        ? 'border-[#9D7CFF] bg-[#9D7CFF]/20 text-[#F5F5F7]'
                        : 'border-[#27272F] bg-[#191920] text-[#A1A1AA] hover:text-[#F5F5F7]'
                    }`}
                  >
                    {m.title}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#27272F]">
            <button
              type="button"
              onClick={() => setQuickCollectionOpen(false)}
              className="rounded-xl border border-[#27272F] bg-[#191920] px-4 py-2 text-sm text-[#F5F5F7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#9D7CFF] px-5 py-2 text-sm font-semibold text-[#09090B] hover:bg-[#8B64FF]"
            >
              Create Collection
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
