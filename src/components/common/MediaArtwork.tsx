import React, { useState } from 'react';
import { MediaItem } from '../../types/lore';
import { formatCategoryLabel } from '../../utils/taste';

interface MediaArtworkProps {
  media: MediaItem;
  aspect?: 'poster' | 'square' | 'wide';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showTitleOverlay?: boolean;
  className?: string;
}

export const MediaArtwork: React.FC<MediaArtworkProps> = ({
  media,
  aspect = 'poster',
  size = 'md',
  showTitleOverlay = true,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const aspectClass =
    aspect === 'square' ? 'aspect-square' : aspect === 'wide' ? 'aspect-video' : 'aspect-[2/3]';

  const photoSrc = aspect === 'wide' && media.bannerUrl ? media.bannerUrl : media.imageUrl;

  return (
    <div
      className={`relative overflow-hidden select-none bg-[#111116] ${aspectClass} ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 25% 20%, ${media.accentColor}44 0%, transparent 60%), linear-gradient(160deg, #181820 0%, #09090B 100%)`,
      }}
    >
      {photoSrc && !imgFailed ? (
        <img
          src={photoSrc}
          alt={media.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center p-4 text-center">
          <span className="font-display text-sm font-bold text-[#F5F5F7]/70 line-clamp-3">
            {media.title}
          </span>
        </div>
      )}

      {showTitleOverlay && (
        <>
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/30 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3 flex flex-col justify-end">
            {size !== 'xs' && (
              <span
                className="mb-1 inline-flex w-fit items-center rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider backdrop-blur-md"
                style={{
                  backgroundColor: `${media.accentColor}30`,
                  color: '#F5F5F7',
                  border: `1px solid ${media.accentColor}65`,
                }}
              >
                {formatCategoryLabel(media.category)}
              </span>
            )}
            <div
              className={`font-display font-bold leading-tight text-[#F5F5F7] line-clamp-2 drop-shadow ${
                size === 'xs' ? 'text-[10px]' : size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-lg' : 'text-sm'
              }`}
            >
              {media.title}
            </div>
            {size !== 'xs' && (
              <div className="mt-0.5 text-[10px] text-[#D4D4D8] truncate">
                {media.year} • {media.genres[0] ?? formatCategoryLabel(media.category)}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
