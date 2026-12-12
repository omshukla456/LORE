import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Heart, Plus, Star } from 'lucide-react';
import { MediaItem } from '../../types/lore';
import { useLore } from '../../context/LoreContext';
import { formatCategoryLabel } from '../../utils/taste';

interface PinCardProps {
  media: MediaItem;
  statusBadge?: string;
  ratingOverride?: number;
}

export const PinCard: React.FC<PinCardProps> = ({
  media,
  statusBadge,
  ratingOverride,
}) => {
  const { getLibraryEntry, toggleFavourite, openAddModal, importLiveMedia } = useLore();
  const [imgFailed, setImgFailed] = useState(false);
  const entry = getLibraryEntry(media.id);

  const ensureRegistered = () => {
    importLiveMedia(media);
  };

  // Authentic varied Pinterest aspect ratios by category
  const aspectClass =
    media.category === 'album' || media.category === 'music_track' || media.category === 'artist'
      ? 'aspect-square'
      : media.category === 'game' || media.category === 'sports_team' || media.category === 'custom'
      ? 'aspect-[4/5]'
      : 'aspect-[2/3]';

  const score = ratingOverride && ratingOverride > 0 ? ratingOverride : media.communityRating;

  return (
    <article className="break-inside-avoid mb-4 group">
      <div
        className={`relative overflow-hidden rounded-2xl border border-[#27272F] bg-[#111116] ${aspectClass} transition-all duration-300 group-hover:border-[#9D7CFF]/60 group-hover:shadow-[0_14px_34px_rgba(0,0,0,0.65)]`}
        style={{
          backgroundImage: `radial-gradient(circle at 25% 20%, ${media.accentColor}40 0%, transparent 60%), linear-gradient(160deg, #181820 0%, #09090B 100%)`,
        }}
      >
        <Link to={`/media/${media.id}`} onClick={ensureRegistered} className="block h-full w-full">
          {media.imageUrl && !imgFailed ? (
            <img
              src={media.imageUrl}
              alt={media.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center p-4 text-center">
              <span className="font-display text-sm font-bold text-[#F5F5F7]/75">
                {media.title}
              </span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25 opacity-70 group-hover:opacity-95 transition-opacity" />
        </Link>

        {/* Top Row: Rating pill + Pinterest Save button */}
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-black/70 backdrop-blur-md px-2.5 py-1 text-[11px] font-semibold text-[#F5F5F7] border border-white/10">
            <Star className="h-3 w-3 text-[#FBBF24] fill-[#FBBF24]" />
            {score.toFixed(1)}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              ensureRegistered();
              openAddModal(media.id);
            }}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold shadow-lg transition-all ${
              entry
                ? 'bg-[#4ADE80] text-[#09090B]'
                : 'bg-[#9D7CFF] text-[#09090B] opacity-95 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-[#8A64FF]'
            }`}
          >
            {entry ? (
              <>
                <Check className="h-3 w-3" /> Saved
              </>
            ) : (
              <>
                <Plus className="h-3 w-3" /> Save
              </>
            )}
          </button>
        </div>

        {/* Bottom Overlay: Category / Status + Quick Heart */}
        <div className="absolute bottom-2.5 inset-x-2.5 flex items-center justify-between gap-2">
          <span className="rounded-full bg-black/70 backdrop-blur-md border border-white/10 px-2.5 py-0.5 text-[10px] font-medium text-[#F5F5F7] truncate">
            {statusBadge || formatCategoryLabel(media.category)}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              ensureRegistered();
              toggleFavourite(media.id);
            }}
            aria-label={`Favourite ${media.title}`}
            className={`flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md border transition-colors ${
              entry?.isFavourite
                ? 'border-[#E8A0BF] bg-[#E8A0BF]/25 text-[#E8A0BF]'
                : 'border-white/15 bg-black/60 text-white/80 hover:text-white'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${entry?.isFavourite ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Clean Readable Pinterest Caption Underneath */}
      <Link to={`/media/${media.id}`} onClick={ensureRegistered} className="block mt-2 px-1">
        <h3 className="text-sm font-semibold text-[#F5F5F7] leading-snug line-clamp-2 group-hover:text-[#9D7CFF] transition-colors">
          {media.title}
        </h3>
        <p className="mt-0.5 text-xs text-[#A1A1AA] truncate">
          {media.creator} · {media.year}
        </p>
      </Link>
    </article>
  );
};
