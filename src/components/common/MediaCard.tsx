import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Plus, Star, Check } from 'lucide-react';
import { MediaItem } from '../../types/lore';
import { MediaArtwork } from './MediaArtwork';
import { useLore } from '../../context/LoreContext';
import { STATUS_LABELS } from '../../utils/taste';

interface MediaCardProps {
  media: MediaItem;
  compact?: boolean;
  showStatusBadge?: boolean;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  media,
  compact = false,
  showStatusBadge = true,
}) => {
  const { getLibraryEntry, toggleFavourite, openAddModal } = useLore();
  const entry = getLibraryEntry(media.id);

  return (
    <div className="group relative flex flex-col rounded-2xl border border-[#27272F] bg-[#111116] overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-[#9D7CFF]/50 hover:shadow-[0_14px_38px_rgba(0,0,0,0.65)]">
      <Link to={`/media/${media.id}`} className="relative block overflow-hidden">
        <MediaArtwork
          media={media}
          aspect="poster"
          size={compact ? 'sm' : 'md'}
          className="transition-transform duration-500 group-hover:scale-[1.03]"
        />

        {/* Top badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-1 rounded-full bg-black/65 backdrop-blur-md px-2 py-0.5 text-[11px] font-medium text-[#F5F5F7] border border-white/10">
            <Star className="h-3 w-3 text-[#FBBF24] fill-[#FBBF24]" />
            <span>{entry?.personalRating ? entry.personalRating.toFixed(1) : media.communityRating.toFixed(1)}</span>
          </div>

          {showStatusBadge && entry && (
            <span className="rounded-full bg-[#9D7CFF]/20 backdrop-blur-md border border-[#9D7CFF]/40 px-2 py-0.5 text-[10px] font-medium text-[#F5F5F7]">
              {STATUS_LABELS[entry.status]}
            </span>
          )}
        </div>
      </Link>

      {/* Quick actions bar */}
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-[#111116] border-t border-[#27272F]/70">
        <Link to={`/media/${media.id}`} className="min-w-0 flex-1">
          <p className="text-xs font-medium text-[#F5F5F7] truncate group-hover:text-[#9D7CFF] transition-colors">
            {media.title}
          </p>
          <p className="text-[11px] text-[#A1A1AA] truncate">{media.creator}</p>
        </Link>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => toggleFavourite(media.id)}
            aria-label={`Toggle favourite for ${media.title}`}
            className={`p-1.5 rounded-lg border transition-colors ${
              entry?.isFavourite
                ? 'border-[#E8A0BF]/50 bg-[#E8A0BF]/15 text-[#E8A0BF]'
                : 'border-transparent text-[#A1A1AA] hover:text-[#F5F5F7] hover:bg-[#191920]'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${entry?.isFavourite ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => openAddModal(media.id)}
            aria-label={entry ? `Edit ${media.title} in library` : `Add ${media.title} to library`}
            className={`p-1.5 rounded-lg border transition-colors ${
              entry
                ? 'border-[#4ADE80]/40 bg-[#4ADE80]/10 text-[#4ADE80]'
                : 'border-[#27272F] bg-[#191920] text-[#F5F5F7] hover:border-[#9D7CFF]'
            }`}
          >
            {entry ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
