import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Disc3,
  FolderPlus,
  Gamepad2,
  Heart,
  Loader2,
  MessageSquarePlus,
  Plus,
  Star,
  ThumbsUp,
  Trophy,
} from 'lucide-react';
import { useLore } from '../context/LoreContext';
import { MediaArtwork } from '../components/common/MediaArtwork';
import { MediaCard } from '../components/common/MediaCard';
import { formatCategoryLabel, STATUS_LABELS } from '../utils/taste';
import { resolveMediaById } from '../services/liveSearch';

export const MediaDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    state,
    currentUser,
    getMediaById,
    getLibraryEntry,
    importLiveMedia,
    openAddModal,
    toggleFavourite,
    upsertLibraryEntry,
    addReview,
    toggleReviewLike,
    updateCollection,
    pushToast,
  } = useLore();

  const media = id ? getMediaById(id) : undefined;
  const entry = media ? getLibraryEntry(media.id) : undefined;

  const [resolving, setResolving] = useState(false);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewRating, setReviewRating] = useState(9.5);
  const [collectionMenuOpen, setCollectionMenuOpen] = useState(false);

  useEffect(() => {
    if (!id || media) return;
    let active = true;
    setResolving(true);
    resolveMediaById(id).then((resolved) => {
      if (!active) return;
      if (resolved) importLiveMedia(resolved);
      setResolving(false);
    });
    return () => {
      active = false;
    };
  }, [id, media, importLiveMedia]);

  if (resolving) {
    return (
      <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-[#9D7CFF]" />
        <p className="text-xs text-[#A1A1AA]">Fetching details from universal catalog...</p>
      </div>
    );
  }

  if (!media) {
    return (
      <div className="rounded-3xl border border-[#27272F] bg-[#111116] p-12 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Title not found</h1>
        <Link to="/discover" className="inline-flex items-center gap-2 text-sm text-[#9D7CFF] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to Discover
        </Link>
      </div>
    );
  }

  const friendsWhoLove = state.profiles.filter(
    (p) => p.username !== currentUser.username && p.favouriteMediaIds.includes(media.id)
  );
  const mediaReviews = state.reviews.filter((r) => r.mediaId === media.id);
  const related = state.media
    .filter((m) => m.id !== media.id && (m.category === media.category || m.genres.some((g) => media.genres.includes(g))))
    .slice(0, 4);
  const rankingsFeaturing = state.rankings.filter((r) =>
    r.items.some((i) => i.mediaId === media.id)
  );
  const myCollections = state.collections.filter((c) => c.authorUsername === currentUser.username);

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBody.trim()) return;
    addReview(media.id, reviewRating, reviewTitle.trim() || 'Personal Impression', reviewBody.trim());
    setReviewTitle('');
    setReviewBody('');
  };

  return (
    <div className="space-y-10">
      <div>
        <Link
          to="/discover"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F7]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Discover
        </Link>
      </div>

      {/* Cinematic Full-Width Header */}
      <section
        className="relative rounded-3xl border overflow-hidden p-6 sm:p-10"
        style={{
          backgroundColor: '#111116',
          borderColor: `${media.accentColor}45`,
          backgroundImage: `radial-gradient(circle at 80% 20%, ${media.accentColor}38, transparent 55%), radial-gradient(circle at 10% 90%, ${media.secondaryColor}45, transparent 55%)`,
        }}
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-4 lg:col-span-3">
            <div className="rounded-2xl overflow-hidden border border-white/15 shadow-2xl max-w-[260px]">
              <MediaArtwork media={media} aspect="poster" size="lg" />
            </div>
          </div>

          <div className="md:col-span-8 lg:col-span-9 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider"
                style={{
                  backgroundColor: `${media.accentColor}28`,
                  border: `1px solid ${media.accentColor}65`,
                }}
              >
                {formatCategoryLabel(media.category)}
              </span>
              <span className="text-xs text-[#A1A1AA]">{media.year}</span>
              {media.metadata?.durationOrLength && (
                <span className="text-xs text-[#A1A1AA]">• {media.metadata.durationOrLength}</span>
              )}
            </div>

            <div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
                {media.title}
              </h1>
              <p className="mt-1 text-sm sm:text-base text-[#A1A1AA]">
                {media.subtitle} — {media.creator}
              </p>
            </div>

            {/* Ratings row */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="rounded-2xl border border-white/10 bg-black/40 backdrop-blur-md px-4 py-2.5">
                <p className="text-[10px] uppercase tracking-wider text-[#A1A1AA]">Community Rating</p>
                <p className="flex items-center gap-1.5 font-display text-xl font-bold text-[#FBBF24]">
                  <Star className="h-4 w-4 fill-current" />
                  {media.communityRating.toFixed(1)}
                  <span className="text-xs font-normal text-[#A1A1AA]">
                    ({media.ratingCount.toLocaleString()})
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/40 backdrop-blur-md px-4 py-2.5">
                <p className="text-[10px] uppercase tracking-wider text-[#A1A1AA]">Your Rating</p>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    value={entry?.personalRating ?? 0}
                    onChange={(e) => {
                      const val = Math.min(10, Math.max(0, parseFloat(e.target.value) || 0));
                      upsertLibraryEntry({ mediaId: media.id, personalRating: val });
                    }}
                    className="w-16 bg-transparent font-display text-xl font-bold text-[#F5F5F7] focus:outline-none"
                  />
                  <span className="text-xs text-[#A1A1AA]">/ 10</span>
                </div>
              </div>

              {entry && (
                <div className="rounded-2xl border border-[#4ADE80]/30 bg-[#4ADE80]/10 px-4 py-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-[#4ADE80]">In Library</p>
                  <p className="text-sm font-semibold">{STATUS_LABELS[entry.status]}</p>
                </div>
              )}
            </div>

            <p className="text-sm sm:text-base text-[#F5F5F7]/90 leading-relaxed max-w-3xl">
              {media.synopsis}
            </p>

            {/* Genres & Tags */}
            <div className="flex flex-wrap gap-2">
              {media.genres.map((g) => (
                <span
                  key={g}
                  className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium"
                >
                  {g}
                </span>
              ))}
              {media.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-[#27272F] bg-[#09090B]/70 px-3 py-1 text-xs text-[#A1A1AA]"
                >
                  #{t}
                </span>
              ))}
            </div>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => openAddModal(media.id)}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-[#09090B]"
                style={{ backgroundColor: media.accentColor }}
              >
                {entry ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {entry ? 'Update Library Entry' : 'Add to Library'}
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setCollectionMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/45 px-4 py-2.5 text-sm font-medium hover:bg-black/70"
                >
                  <FolderPlus className="h-4 w-4" />
                  Add to Collection
                </button>
                {collectionMenuOpen && (
                  <div className="absolute left-0 mt-2 w-64 rounded-2xl border border-[#27272F] bg-[#111116] p-2 shadow-2xl z-30">
                    {myCollections.map((col) => {
                      const included = col.mediaIds.includes(media.id);
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => {
                            const nextIds = included
                              ? col.mediaIds.filter((x) => x !== media.id)
                              : [...col.mediaIds, media.id];
                            updateCollection(col.id, { mediaIds: nextIds });
                            pushToast(
                              included ? `Removed from "${col.title}"` : `Added to "${col.title}"`
                            );
                          }}
                          className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs hover:bg-[#191920]"
                        >
                          <span className="truncate">{col.title}</span>
                          {included && <Check className="h-3.5 w-3.5 text-[#4ADE80]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => toggleFavourite(media.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                  entry?.isFavourite
                    ? 'border-[#E8A0BF] bg-[#E8A0BF]/20 text-[#E8A0BF]'
                    : 'border-white/15 bg-black/45 text-[#F5F5F7] hover:bg-black/70'
                }`}
              >
                <Heart className={`h-4 w-4 ${entry?.isFavourite ? 'fill-current' : ''}`} />
                {entry?.isFavourite ? 'Favourited' : 'Favourite'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Category-specific metadata + Friends + Rankings */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {/* Music Tracklist or Game Platforms */}
          {media.metadata?.tracks && (
            <div className="rounded-3xl border border-[#27272F] bg-[#111116] p-6">
              <div className="flex items-center gap-2 mb-4">
                <Disc3 className="h-5 w-5" style={{ color: media.accentColor }} />
                <h2 className="font-display text-lg font-bold">Album Tracklist</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {media.metadata.tracks.map((track, idx) => (
                  <div
                    key={track}
                    className="flex items-center gap-3 rounded-xl bg-[#191920]/70 px-3.5 py-2.5 text-sm"
                  >
                    <span className="text-xs font-mono text-[#A1A1AA] w-5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="truncate">{track}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {media.metadata?.platforms && (
            <div className="rounded-3xl border border-[#27272F] bg-[#111116] p-6">
              <div className="flex items-center gap-2 mb-3">
                <Gamepad2 className="h-5 w-5" style={{ color: media.accentColor }} />
                <h2 className="font-display text-lg font-bold">Platforms & Studio</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {media.metadata.platforms.map((p) => (
                  <span
                    key={p}
                    className="rounded-xl border border-[#27272F] bg-[#191920] px-3.5 py-1.5 text-xs font-medium"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Write a Review + Community Reviews */}
          <div className="rounded-3xl border border-[#27272F] bg-[#111116] p-6 space-y-6">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="h-5 w-5 text-[#9D7CFF]" />
              <h2 className="font-display text-xl font-bold">Community Reviews ({mediaReviews.length})</h2>
            </div>

            <form onSubmit={handleReviewSubmit} className="rounded-2xl border border-[#27272F] bg-[#09090B] p-4 space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Headline for your review..."
                  className="flex-1 rounded-xl border border-[#27272F] bg-[#111116] px-3.5 py-2 text-sm text-[#F5F5F7] focus:border-[#9D7CFF] focus:outline-none"
                />
                <div className="flex items-center gap-2 rounded-xl border border-[#27272F] bg-[#111116] px-3 py-2">
                  <Star className="h-3.5 w-3.5 text-[#FBBF24] fill-current" />
                  <input
                    type="number"
                    min={1}
                    max={10}
                    step={0.1}
                    value={reviewRating}
                    onChange={(e) => setReviewRating(parseFloat(e.target.value) || 8)}
                    className="w-12 bg-transparent text-sm font-semibold focus:outline-none"
                  />
                </div>
              </div>
              <textarea
                rows={3}
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                placeholder={`Write your thoughts on ${media.title}...`}
                className="w-full rounded-xl border border-[#27272F] bg-[#111116] p-3 text-sm text-[#F5F5F7] focus:border-[#9D7CFF] focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="rounded-xl bg-[#9D7CFF] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#8A64FF]"
                >
                  Publish Review
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {mediaReviews.length === 0 ? (
                <p className="text-sm text-[#A1A1AA]">No reviews yet—be the first curator to weigh in.</p>
              ) : (
                mediaReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl border border-[#27272F] bg-[#191920]/60 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <Link to={`/u/${rev.authorUsername}`} className="flex items-center gap-2.5">
                        <div
                          className="h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold text-[#09090B]"
                          style={{ backgroundImage: rev.authorGradient }}
                        >
                          {rev.authorDisplayName[0]}
                        </div>
                        <span className="text-xs font-semibold hover:text-[#9D7CFF]">
                          {rev.authorDisplayName} (@{rev.authorUsername})
                        </span>
                      </Link>
                      <span className="text-xs font-bold text-[#FBBF24]">★ {rev.rating.toFixed(1)}</span>
                    </div>
                    <h3 className="font-display font-semibold text-sm">{rev.title}</h3>
                    <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">{rev.body}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[#A1A1AA]">{rev.createdAt}</span>
                      <button
                        type="button"
                        onClick={() => toggleReviewLike(rev.id)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs ${
                          rev.likedByMe
                            ? 'bg-[#9D7CFF]/20 text-[#9D7CFF]'
                            : 'text-[#A1A1AA] hover:text-[#F5F5F7]'
                        }`}
                      >
                        <ThumbsUp className="h-3 w-3" /> {rev.likes}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          {/* Friends who enjoy this */}
          <div className="rounded-3xl border border-[#27272F] bg-[#111116] p-6 space-y-4">
            <h2 className="font-display text-base font-bold">Curators Who Love This</h2>
            {friendsWhoLove.length === 0 ? (
              <p className="text-xs text-[#A1A1AA]">None of your followed curators have pinned this yet.</p>
            ) : (
              <div className="space-y-2.5">
                {friendsWhoLove.map((p) => (
                  <Link
                    key={p.id}
                    to={`/u/${p.username}`}
                    className="flex items-center gap-3 rounded-2xl border border-[#27272F] bg-[#191920]/70 p-2.5 hover:border-[#9D7CFF]/50"
                  >
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-[#09090B]"
                      style={{ backgroundImage: p.avatarGradient }}
                    >
                      {p.avatarEmoji}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{p.displayName}</p>
                      <p className="text-[11px] text-[#A1A1AA] truncate">@{p.username}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Rankings featuring this item */}
          <div className="rounded-3xl border border-[#27272F] bg-[#111116] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#FBBF24]" />
              <h2 className="font-display text-base font-bold">Featured in Rankings</h2>
            </div>
            {rankingsFeaturing.length === 0 ? (
              <p className="text-xs text-[#A1A1AA]">Not featured in a public ranking yet.</p>
            ) : (
              <div className="space-y-2.5">
                {rankingsFeaturing.map((r) => {
                  const pos = r.items.find((i) => i.mediaId === media.id);
                  return (
                    <Link
                      key={r.id}
                      to="/rankings"
                      className="block rounded-2xl border border-[#27272F] bg-[#191920]/60 p-3 hover:border-[#9D7CFF]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#9D7CFF]">#{pos?.rank}</span>
                        <span className="text-[11px] text-[#A1A1AA]">@{r.authorUsername}</span>
                      </div>
                      <p className="mt-1 text-xs font-semibold">{r.title}</p>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Recommendations */}
      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold">Related Recommendations</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {related.map((m) => (
              <MediaCard key={m.id} media={m} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
