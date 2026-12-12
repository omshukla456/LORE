import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Layers, LogIn, Paintbrush, Sparkles, Trophy } from 'lucide-react';
import { useLore } from '../context/LoreContext';
import { PRESET_THEMES } from '../data/themes';
import { PinCard } from '../components/common/PinCard';

const SHOWCASE_THEMES = ['midnight-sakura', 'cyberpunk', 'dark-academia', 'cosmic', 'manga'] as const;

export const LandingPage: React.FC = () => {
  const { state, authUser, getMediaById, otherProfiles } = useLore();
  const [previewThemeId, setPreviewThemeId] = useState<string>('midnight-sakura');

  const activeTheme =
    PRESET_THEMES.find((t) => t.id === previewThemeId) ?? PRESET_THEMES[0];

  const showcaseIds = [
    'anime-16498',
    'wiki-interstellar--film-',
    'wiki-elden-ring',
    'album-1499385848',
    'anime-113415',
    'wiki-red-dead-redemption-2',
  ];
  const showcaseMedia = showcaseIds
    .map((id) => getMediaById(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F5F5F7] overflow-x-hidden">
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[520px] opacity-60"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% -5%, rgba(157,124,255,0.22), transparent 70%), radial-gradient(ellipse 40% 40% at 85% 15%, rgba(232,160,191,0.14), transparent 65%)',
        }}
      />

      <header className="relative z-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#9D7CFF] to-[#E8A0BF] font-display font-bold text-[#09090B]">
            L
          </div>
          <div>
            <span className="font-display text-xl font-bold tracking-tight">LORE</span>
            <span className="hidden sm:inline ml-2 text-xs text-[#A1A1AA]">
              Everything that makes you, you.
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2.5">
          <Link
            to="/discover"
            className="rounded-full border border-[#27272F] bg-[#111116] px-4 py-2 text-xs sm:text-sm font-medium text-[#F5F5F7] hover:border-[#9D7CFF]/60"
          >
            Discover ({state.media.length})
          </Link>
          <Link
            to={authUser ? '/library' : '/auth'}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#9D7CFF] px-4 py-2 text-xs sm:text-sm font-semibold text-[#09090B] hover:bg-[#8A64FF]"
          >
            {!authUser && <LogIn className="h-3.5 w-3.5" />}
            {authUser ? 'My Library' : 'Sign In'}
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#27272F] bg-[#111116]/90 px-3.5 py-1.5 text-xs text-[#A1A1AA]">
              <Sparkles className="h-3.5 w-3.5 text-[#9D7CFF]" />
              <span>Your Universal Taste Pinboard</span>
            </div>

            <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight leading-[1.04]">
              Pin everything you love.
            </h1>

            <p className="text-base sm:text-lg text-[#A1A1AA] leading-relaxed">
              Collect anime, movies, albums, games, books, and sports in a clean visual pinboard—then customize your own shareable profile.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/discover"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#9D7CFF] to-[#E8A0BF] px-6 py-3.5 text-sm font-semibold text-[#09090B] shadow-[0_10px_35px_rgba(157,124,255,0.28)]"
              >
                Explore Pinboard <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-full border border-[#27272F] bg-[#111116] px-6 py-3.5 text-sm font-medium text-[#F5F5F7] hover:border-[#9D7CFF]/60"
              >
                <Compass className="h-4 w-4 text-[#E8A0BF]" />
                Sign In with Google
              </Link>
            </div>
          </div>

          {/* Pinterest Masonry Preview */}
          <div className="lg:col-span-7 columns-2 sm:columns-3 gap-4">
            {showcaseMedia.map((media) => (
              <PinCard key={media.id} media={media} />
            ))}
          </div>
        </div>
      </section>

      {/* Theme Switcher Preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 border-t border-[#27272F]/60">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <h2 className="font-display text-2xl sm:text-3xl font-bold">
            Customize your profile in 12 visual themes.
          </h2>
          <div className="flex flex-wrap gap-2">
            {SHOWCASE_THEMES.map((id) => {
              const t = PRESET_THEMES.find((x) => x.id === id)!;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPreviewThemeId(id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium border ${
                    previewThemeId === id
                      ? 'border-[#9D7CFF] bg-[#9D7CFF]/20 text-[#F5F5F7]'
                      : 'border-[#27272F] bg-[#111116] text-[#A1A1AA]'
                  }`}
                >
                  {t.name}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="rounded-3xl border p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
          style={{
            backgroundColor: activeTheme.config.backgroundColor,
            backgroundImage: activeTheme.config.backgroundGradient,
            borderColor: `${activeTheme.config.accentColor}45`,
          }}
        >
          <div>
            <p className="font-display text-2xl font-bold">{activeTheme.name}</p>
            <p className="mt-1 text-sm text-[#A1A1AA]">{activeTheme.vibe}</p>
          </div>
          <Link
            to="/studio"
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-[#09090B] w-fit"
            style={{ backgroundColor: activeTheme.config.accentColor }}
          >
            <Paintbrush className="h-4 w-4" /> Customize Profile
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 border-t border-[#27272F]/60 grid grid-cols-1 md:grid-cols-3 gap-5">
        <Link to="/library" className="rounded-3xl border border-[#27272F] bg-[#111116] p-6 hover:border-[#9D7CFF]/60">
          <Layers className="h-6 w-6 text-[#9D7CFF]" />
          <h3 className="mt-3 font-display text-lg font-bold">Universal Media Library</h3>
          <p className="mt-1 text-xs sm:text-sm text-[#A1A1AA]">
            Save anything with one click and view it in Masonry, List, Gallery, Table, or Shelf layouts.
          </p>
        </Link>
        <Link to="/rankings" className="rounded-3xl border border-[#27272F] bg-[#111116] p-6 hover:border-[#9D7CFF]/60">
          <Trophy className="h-6 w-6 text-[#FBBF24]" />
          <h3 className="mt-3 font-display text-lg font-bold">Rankings & Tier Lists</h3>
          <p className="mt-1 text-xs sm:text-sm text-[#A1A1AA]">
            Drag-and-drop podium Top 5s and S–F tier lists with shareable cards.
          </p>
        </Link>
        <Link to={`/u/${otherProfiles[0]?.username ?? 'ren_akira'}`} className="rounded-3xl border border-[#27272F] bg-[#111116] p-6 hover:border-[#9D7CFF]/60">
          <Sparkles className="h-6 w-6 text-[#E8A0BF]" />
          <h3 className="mt-3 font-display text-lg font-bold">Custom Public Profiles</h3>
          <p className="mt-1 text-xs sm:text-sm text-[#A1A1AA]">
            Explore real exhibitions like lore.app/ren_akira and build your own.
          </p>
        </Link>
      </section>
    </div>
  );
};
