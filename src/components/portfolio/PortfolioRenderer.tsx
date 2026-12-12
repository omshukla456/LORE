import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Disc3,
  ExternalLink,
  MapPin,
  MessageSquare,
  Paintbrush,
  Pause,
  Play,
  Quote,
  Share2,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { PortfolioConfig, PortfolioWidget, UserProfile } from '../../types/lore';
import { useLore } from '../../context/LoreContext';
import { MediaArtwork } from '../common/MediaArtwork';
import { calculateQuickOverlap, formatCategoryLabel } from '../../utils/taste';

interface PortfolioRendererProps {
  profile: UserProfile;
  configOverride?: PortfolioConfig;
  isPreview?: boolean;
  previewDevice?: 'desktop' | 'tablet' | 'mobile';
}

export const PortfolioRenderer: React.FC<PortfolioRendererProps> = ({
  profile,
  configOverride,
  isPreview = false,
  previewDevice = 'desktop',
}) => {
  const {
    state,
    currentUser,
    getMediaById,
    toggleFollowUser,
    addGuestbookMessage,
    pushToast,
  } = useLore();

  const cfg = configOverride ?? profile.portfolioConfig;
  const isMe = profile.username === currentUser.username;
  const [playingAnthem, setPlayingAnthem] = useState(false);
  const [guestMessage, setGuestMessage] = useState('');

  const overlap = !isMe
    ? calculateQuickOverlap(state.library, currentUser, profile, state.media)
    : null;

  const fontClass =
    cfg.typography === 'editorial'
      ? 'font-editorial'
      : cfg.typography === 'mono'
      ? 'font-mono-code'
      : cfg.typography === 'classic'
      ? 'font-serif'
      : 'font-display';

  const radiusClass =
    cfg.borderRadius === 'sharp'
      ? 'rounded-lg'
      : cfg.borderRadius === 'pill'
      ? 'rounded-[2rem]'
      : 'rounded-2xl';

  const spacingGap =
    cfg.widgetSpacing === 'compact'
      ? 'gap-3'
      : cfg.widgetSpacing === 'spacious'
      ? 'gap-6'
      : 'gap-4';

  const patternClass =
    cfg.backgroundPattern === 'grain'
      ? 'lore-grain'
      : cfg.backgroundPattern === 'stars'
      ? 'lore-stars'
      : cfg.backgroundPattern === 'halftone'
      ? 'lore-halftone'
      : '';

  const cardSurfaceStyle: React.CSSProperties = {
    backgroundColor:
      cfg.cardStyle === 'solid'
        ? `rgba(22, 22, 29, ${cfg.surfaceOpacity / 100})`
        : cfg.cardStyle === 'minimal'
        ? 'transparent'
        : `rgba(17, 17, 22, ${cfg.surfaceOpacity / 100})`,
    borderColor:
      cfg.cardStyle === 'bordered'
        ? `${cfg.accentColor}55`
        : cfg.cardStyle === 'minimal'
        ? 'rgba(255,255,255,0.08)'
        : 'rgba(255,255,255,0.1)',
    backdropFilter: cfg.cardStyle === 'glass' ? 'blur(14px)' : undefined,
  };

  const bannerGradient = (() => {
    switch (cfg.bannerStyle) {
      case 'sakura':
        return `linear-gradient(135deg, ${cfg.accentColor}45 0%, ${cfg.secondaryAccent}35 50%, #09090B 100%)`;
      case 'cyber':
        return `linear-gradient(120deg, #061224 0%, ${cfg.accentColor}40 50%, ${cfg.secondaryAccent}45 100%)`;
      case 'noir':
        return `linear-gradient(135deg, #1E1E22 0%, #09090B 100%)`;
      case 'forest':
        return `linear-gradient(135deg, #072215 0%, ${cfg.accentColor}30 60%, #09090B 100%)`;
      case 'cinema':
        return `linear-gradient(180deg, #1A1A20 0%, #09090B 100%)`;
      case 'minimal':
        return `linear-gradient(180deg, #111116 0%, #09090B 100%)`;
      default:
        return `radial-gradient(circle at 20% 20%, ${cfg.accentColor}55, transparent 55%), radial-gradient(circle at 80% 30%, ${cfg.secondaryAccent}45, transparent 55%), linear-gradient(135deg, #12121A 0%, #09090B 100%)`;
    }
  })();

  const favMedia = profile.favouriteMediaIds
    .map((id) => getMediaById(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  const currentMedia = profile.currentlyMediaIds
    .map((id) => getMediaById(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  const userRankings = state.rankings.filter((r) => r.authorUsername === profile.username);
  const userCollections = state.collections.filter((c) => c.authorUsername === profile.username);
  const featuredChar = profile.featuredCharacterId
    ? getMediaById(profile.featuredCharacterId)
    : undefined;

  const isCompactDevice = previewDevice === 'mobile';

  const renderWidget = (widget: PortfolioWidget) => {
    if (!widget.visible) return null;

    const spanClass =
      isCompactDevice || cfg.layoutStructure === 'editorial'
        ? 'col-span-1'
        : widget.span === 'full'
        ? 'md:col-span-2'
        : 'col-span-1';

    const wrap = (content: React.ReactNode) => (
      <div
        key={widget.id}
        style={cardSurfaceStyle}
        className={`${spanClass} ${radiusClass} border p-5 transition-all duration-300 ${
          cfg.animationsEnabled ? 'hover:-translate-y-0.5' : ''
        }`}
      >
        <div className="flex items-center justify-between mb-3.5">
          <h3
            className={`${fontClass} text-sm sm:text-base font-bold tracking-tight`}
            style={{ color: cfg.accentColor }}
          >
            {widget.title}
          </h3>
          {cfg.decorativeElements && (
            <Sparkles className="h-3.5 w-3.5 opacity-60" style={{ color: cfg.secondaryAccent }} />
          )}
        </div>
        {content}
      </div>
    );

    switch (widget.type) {
      case 'about':
        return wrap(
          <div className="space-y-3">
            <p className="text-sm text-[#F5F5F7]/90 leading-relaxed">{profile.bio}</p>
            <div className="flex flex-wrap gap-1.5">
              {profile.interests.map((i) => (
                <span
                  key={i}
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-medium border"
                  style={{
                    borderColor: `${cfg.accentColor}40`,
                    backgroundColor: `${cfg.accentColor}15`,
                  }}
                >
                  {i}
                </span>
              ))}
            </div>
          </div>
        );

      case 'currently_obsessed':
        return wrap(
          <div className="grid grid-cols-2 gap-2.5">
            {currentMedia.slice(0, 4).map((m) => (
              <Link
                key={m.id}
                to={isPreview ? '#' : `/media/${m.id}`}
                className="flex items-center gap-2.5 rounded-xl bg-black/30 p-2 border border-white/10 hover:border-white/25"
              >
                <MediaArtwork media={m} aspect="square" size="xs" showTitleOverlay={false} className="w-10 rounded-lg shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{m.title}</p>
                  <p className="text-[10px] text-[#A1A1AA] truncate">{formatCategoryLabel(m.category)}</p>
                </div>
              </Link>
            ))}
          </div>
        );

      case 'favourite_anime':
      case 'favourite_movies':
      case 'favourite_games': {
        const targetCat =
          widget.type === 'favourite_anime'
            ? ['anime', 'manga']
            : widget.type === 'favourite_movies'
            ? ['movie', 'tv']
            : ['game'];
        const list = favMedia.filter((m) => targetCat.includes(m.category));
        const fallback = list.length ? list : favMedia.slice(0, 3);
        return wrap(
          <div className="grid grid-cols-3 gap-2.5">
            {fallback.slice(0, 3).map((m) => (
              <Link key={m.id} to={isPreview ? '#' : `/media/${m.id}`} className="group block overflow-hidden rounded-xl border border-white/10">
                <MediaArtwork media={m} aspect="poster" size="xs" />
              </Link>
            ))}
          </div>
        );
      }

      case 'music_showcase': {
        const musicItems = favMedia.filter((m) =>
          ['album', 'music_track', 'artist'].includes(m.category)
        );
        return wrap(
          <div className="space-y-3">
            {profile.anthem && (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-black/35 border border-white/10 p-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Disc3
                    className={`h-8 w-8 shrink-0 ${playingAnthem ? 'animate-spin' : ''}`}
                    style={{ color: cfg.accentColor }}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{profile.anthem.title}</p>
                    <p className="text-[11px] text-[#A1A1AA] truncate">
                      {profile.anthem.artist} • {profile.anthem.duration}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPlayingAnthem((p) => !p)}
                  aria-label="Toggle personal anthem preview"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#09090B] shrink-0"
                  style={{ backgroundColor: cfg.accentColor }}
                >
                  {playingAnthem ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
              </div>
            )}
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {(musicItems.length ? musicItems : favMedia.slice(0, 2)).map((m) => (
                <Link key={m.id} to={isPreview ? '#' : `/media/${m.id}`} className="w-20 shrink-0 rounded-xl overflow-hidden border border-white/10">
                  <MediaArtwork media={m} aspect="square" size="xs" />
                </Link>
              ))}
            </div>
          </div>
        );
      }

      case 'top_rankings':
        return wrap(
          userRankings.length === 0 ? (
            <p className="text-xs text-[#A1A1AA]">No public rankings pinned yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {userRankings.map((rank) => (
                <Link
                  key={rank.id}
                  to={isPreview ? '#' : '/rankings'}
                  className="rounded-xl bg-black/30 border border-white/10 p-3.5 hover:border-white/25"
                >
                  <p className="font-semibold text-sm">{rank.title}</p>
                  <div className="mt-2 space-y-1">
                    {rank.items.slice(0, 3).map((pos) => (
                      <p key={pos.mediaId} className="text-xs text-[#A1A1AA]">
                        <span className="font-bold mr-1.5" style={{ color: cfg.accentColor }}>
                          #{pos.rank}
                        </span>
                        {getMediaById(pos.mediaId)?.title}
                      </p>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          )
        );

      case 'tier_lists':
        return wrap(
          <div className="space-y-1.5">
            {state.tierLists[0]?.tiers.slice(0, 4).map((t) => (
              <div key={t.id} className="flex items-center gap-2 rounded-lg overflow-hidden bg-black/30 border border-white/10">
                <span
                  className="w-16 py-1.5 text-center text-[11px] font-bold text-[#09090B] shrink-0"
                  style={{ backgroundColor: t.color }}
                >
                  {t.label.split(' ')[0]}
                </span>
                <span className="text-xs text-[#A1A1AA] truncate px-2">
                  {t.mediaIds.map((id) => getMediaById(id)?.title).filter(Boolean).join(' · ') || '—'}
                </span>
              </div>
            ))}
          </div>
        );

      case 'collection_showcase':
        return wrap(
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(userCollections.length ? userCollections : state.collections.slice(0, 2)).map((col) => (
              <Link
                key={col.id}
                to={isPreview ? '#' : `/collections/${col.id}`}
                className="rounded-xl bg-black/30 border border-white/10 p-3.5 hover:border-white/25"
              >
                <p className="font-semibold text-sm">{col.title}</p>
                <p className="mt-1 text-xs text-[#A1A1AA] line-clamp-2">{col.description}</p>
                <p className="mt-2 text-[11px]" style={{ color: cfg.accentColor }}>
                  {col.mediaIds.length} items • {col.likes} likes
                </p>
              </Link>
            ))}
          </div>
        );

      case 'image_gallery':
        return wrap(
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {favMedia.slice(0, 6).map((m) => (
              <div key={m.id} className="rounded-xl overflow-hidden border border-white/10">
                <MediaArtwork media={m} aspect="poster" size="xs" />
              </div>
            ))}
          </div>
        );

      case 'quote_block':
        return wrap(
          <div className="space-y-3">
            {profile.quotes.map((q, i) => (
              <blockquote key={i} className="border-l-2 pl-3.5 py-0.5" style={{ borderColor: cfg.accentColor }}>
                <p className="text-sm italic text-[#F5F5F7]/90">“{q.text}”</p>
                <footer className="mt-1 text-[11px] text-[#A1A1AA]">— {q.source}</footer>
              </blockquote>
            ))}
          </div>
        );

      case 'featured_character':
        return wrap(
          featuredChar ? (
            <div className="flex items-center gap-3.5">
              <MediaArtwork media={featuredChar} aspect="poster" size="xs" className="w-16 rounded-xl shrink-0" />
              <div>
                <p className="font-semibold text-sm">{featuredChar.title}</p>
                <p className="text-xs text-[#A1A1AA]">{featuredChar.subtitle}</p>
                <p className="mt-1 text-xs text-[#F5F5F7]/80 line-clamp-2">{featuredChar.synopsis}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
              <Quote className="h-4 w-4" /> Signature character showcase.
            </div>
          )
        );

      case 'personal_stats':
        return wrap(
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-black/30 p-3 border border-white/10">
              <p className="font-display text-xl font-bold" style={{ color: cfg.accentColor }}>
                {isMe ? state.library.length : profile.favouriteMediaIds.length * 6}
              </p>
              <p className="text-[10px] text-[#A1A1AA]">Titles</p>
            </div>
            <div className="rounded-xl bg-black/30 p-3 border border-white/10">
              <p className="font-display text-xl font-bold">{userRankings.length || 1}</p>
              <p className="text-[10px] text-[#A1A1AA]">Rankings</p>
            </div>
            <div className="rounded-xl bg-black/30 p-3 border border-white/10">
              <p className="font-display text-xl font-bold text-[#4ADE80]">9.4</p>
              <p className="text-[10px] text-[#A1A1AA]">Avg Score</p>
            </div>
          </div>
        );

      case 'achievement_showcase':
        return wrap(
          <div className="flex flex-wrap gap-2">
            {profile.achievements.map((ach) => (
              <span
                key={ach.id}
                className="inline-flex items-center gap-1.5 rounded-xl bg-black/35 border border-white/15 px-3 py-1.5 text-xs font-medium"
              >
                <Award className="h-3.5 w-3.5" style={{ color: cfg.accentColor }} />
                {ach.title}
              </span>
            ))}
          </div>
        );

      case 'social_links':
        return wrap(
          <div className="flex flex-wrap gap-2">
            {Object.entries(profile.socialLinks)
              .filter(([, val]) => Boolean(val))
              .map(([net, val]) => (
                <span
                  key={net}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-black/35 border border-white/10 px-3 py-1.5 text-xs"
                >
                  <ExternalLink className="h-3 w-3" style={{ color: cfg.accentColor }} />
                  <span className="capitalize text-[#A1A1AA]">{net}:</span>
                  <span className="font-medium">{val}</span>
                </span>
              ))}
          </div>
        );

      case 'custom_text':
        return wrap(
          <p className="text-sm text-[#F5F5F7]/90 leading-relaxed">
            {widget.customContent || 'Welcome to my curated Universal Library exhibition.'}
          </p>
        );

      default:
        return null;
    }
  };

  return (
    <div
      className={`relative overflow-hidden ${radiusClass} border border-white/10 shadow-2xl transition-colors duration-300`}
      style={{
        backgroundColor: cfg.backgroundColor,
        backgroundImage: cfg.backgroundGradient === 'none' ? undefined : cfg.backgroundGradient,
      }}
    >
      {patternClass && <div className={`${patternClass} pointer-events-none absolute inset-0 opacity-70`} />}

      <div
        className="relative h-44 sm:h-52 p-5 sm:p-8 flex flex-col justify-between border-b border-white/10 overflow-hidden"
        style={{ backgroundImage: bannerGradient }}
      >
        {profile.bannerUrl && (
          <img
            src={profile.bannerUrl}
            alt={`${profile.displayName} banner`}
            className="absolute inset-0 h-full w-full object-cover opacity-70"
          />
        )}
        <div className="relative z-10 flex items-center justify-between">
          <span className="rounded-full bg-black/50 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-medium">
            lore.app/{profile.username}
          </span>
          <span
            className="rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#09090B]"
            style={{ backgroundColor: cfg.accentColor }}
          >
            {cfg.themeId.replace('-', ' ')}
          </span>
        </div>
      </div>

      <div className="relative z-10 px-5 sm:px-8 pb-8 -mt-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-end gap-4">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.displayName}
                className="h-20 w-20 sm:h-24 sm:w-24 rounded-3xl object-cover border-4 shadow-2xl shrink-0"
                style={{ borderColor: cfg.backgroundColor }}
              />
            ) : (
              <div
                className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-3xl text-3xl sm:text-4xl font-bold text-[#09090B] border-4 shadow-2xl shrink-0"
                style={{
                  backgroundImage: profile.avatarGradient,
                  borderColor: cfg.backgroundColor,
                }}
              >
                {profile.avatarEmoji}
              </div>
            )}
            <div className="pb-1">
              <h1 className={`${fontClass} text-2xl sm:text-3xl font-bold`}>{profile.displayName}</h1>
              <p className="text-xs sm:text-sm text-[#A1A1AA]">
                @{profile.username}
                {profile.location && (
                  <span className="inline-flex items-center gap-1 ml-2">
                    <MapPin className="h-3 w-3" /> {profile.location}
                  </span>
                )}
              </p>
              <p className="mt-1 text-xs sm:text-sm italic" style={{ color: cfg.accentColor }}>
                “{profile.tagline}”
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {overlap && (
              <span className="rounded-full border border-[#4ADE80]/40 bg-[#4ADE80]/15 px-3 py-1.5 text-xs font-semibold text-[#4ADE80]">
                {overlap.score}% Taste Overlap
              </span>
            )}
            {!isPreview && (
              <>
                {isMe ? (
                  <Link
                    to="/studio"
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[#09090B]"
                    style={{ backgroundColor: cfg.accentColor }}
                  >
                    <Paintbrush className="h-3.5 w-3.5" /> Customize Studio
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleFollowUser(profile.username)}
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[#09090B]"
                    style={{ backgroundColor: cfg.accentColor }}
                  >
                    {profile.isFollowing ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5" /> Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" /> Follow
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(`https://lore.app/${profile.username}`);
                    pushToast('Portfolio URL copied', `lore.app/${profile.username}`, 'success');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs"
                >
                  <Share2 className="h-3.5 w-3.5" /> Share
                </button>
              </>
            )}
          </div>
        </div>

        <div
          className={`grid ${
            isCompactDevice || cfg.layoutStructure === 'editorial'
              ? 'grid-cols-1'
              : 'grid-cols-1 md:grid-cols-2'
          } ${spacingGap}`}
        >
          {cfg.widgets.map((w) => renderWidget(w))}
        </div>

        {!isPreview && (
          <div style={cardSurfaceStyle} className={`${radiusClass} border p-5 space-y-4`}>
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" style={{ color: cfg.accentColor }} />
              <h3 className={`${fontClass} text-base font-bold`}>
                Universe Guestbook ({profile.guestbook.length})
              </h3>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!guestMessage.trim()) return;
                addGuestbookMessage(profile.username, guestMessage);
                setGuestMessage('');
              }}
              className="flex gap-2"
            >
              <input
                value={guestMessage}
                onChange={(e) => setGuestMessage(e.target.value)}
                placeholder={`Leave a note in ${profile.displayName}'s guestbook...`}
                className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 text-xs sm:text-sm text-[#F5F5F7] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl px-4 py-2 text-xs font-semibold text-[#09090B]"
                style={{ backgroundColor: cfg.accentColor }}
              >
                Sign
              </button>
            </form>

            <div className="space-y-2.5">
              {profile.guestbook.map((gb) => (
                <div
                  key={gb.id}
                  className="rounded-xl bg-black/30 border border-white/10 p-3 flex items-start justify-between gap-3"
                >
                  <div>
                    <Link
                      to={`/u/${gb.authorUsername}`}
                      className="text-xs font-semibold hover:underline"
                      style={{ color: gb.authorColor }}
                    >
                      {gb.authorDisplayName} (@{gb.authorUsername})
                    </Link>
                    <p className="mt-1 text-xs text-[#F5F5F7]/90">{gb.message}</p>
                  </div>
                  <span className="text-[10px] text-[#A1A1AA] shrink-0">{gb.createdAt}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
