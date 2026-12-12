import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Laptop,
  Paintbrush,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Tablet,
  Undo2,
  User,
} from 'lucide-react';
import { useLore } from '../context/LoreContext';
import { DEFAULT_WIDGETS, PRESET_THEMES, WIDGET_CATALOG } from '../data/themes';
import { PortfolioConfig, PortfolioWidget, ThemeId } from '../types/lore';
import { PortfolioRenderer } from '../components/portfolio/PortfolioRenderer';

export const ProfileStudioPage: React.FC = () => {
  const { currentUser, updatePortfolioConfig, updateProfile, pushToast } = useLore();
  const navigate = useNavigate();

  const [draft, setDraft] = useState<PortfolioConfig>(currentUser.portfolioConfig);
  const [history, setHistory] = useState<PortfolioConfig[]>([]);
  const [future, setFuture] = useState<PortfolioConfig[]>([]);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [leftTab, setLeftTab] = useState<'themes' | 'widgets'>('themes');
  const [rightTab, setRightTab] = useState<'identity' | 'style'>('identity');

  // Full editable identity fields
  const [displayName, setDisplayName] = useState(currentUser.displayName);
  const [username, setUsername] = useState(currentUser.username);
  const [avatarEmoji, setAvatarEmoji] = useState(currentUser.avatarEmoji);
  const [avatarUrl, setAvatarUrl] = useState(currentUser.avatarUrl ?? '');
  const [bannerUrl, setBannerUrl] = useState(currentUser.bannerUrl ?? '');
  const [locationDraft, setLocationDraft] = useState(currentUser.location ?? '');
  const [bioDraft, setBioDraft] = useState(currentUser.bio);
  const [taglineDraft, setTaglineDraft] = useState(currentUser.tagline);
  const [instagram, setInstagram] = useState(currentUser.socialLinks.instagram ?? '');
  const [discord, setDiscord] = useState(currentUser.socialLinks.discord ?? '');
  const [spotify, setSpotify] = useState(currentUser.socialLinks.spotify ?? '');
  const [letterboxd, setLetterboxd] = useState(currentUser.socialLinks.letterboxd ?? '');
  const [anthemTitle, setAnthemTitle] = useState(currentUser.anthem?.title ?? '');
  const [anthemArtist, setAnthemArtist] = useState(currentUser.anthem?.artist ?? '');
  const [quoteText, setQuoteText] = useState(currentUser.quotes[0]?.text ?? '');
  const [quoteSource, setQuoteSource] = useState(currentUser.quotes[0]?.source ?? '');

  const commitDraft = (next: PortfolioConfig) => {
    setHistory((h) => [...h.slice(-14), draft]);
    setFuture([]);
    setDraft(next);
  };

  const applyTheme = (themeId: ThemeId) => {
    const preset = PRESET_THEMES.find((t) => t.id === themeId);
    if (!preset) return;
    commitDraft({
      ...preset.config,
      widgets: draft.widgets,
    });
    pushToast(`Applied "${preset.name}" theme`);
  };

  const undo = () => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setFuture((f) => [draft, ...f]);
    setHistory((h) => h.slice(0, -1));
    setDraft(prev);
  };

  const redo = () => {
    if (!future.length) return;
    const next = future[0];
    setHistory((h) => [...h, draft]);
    setFuture((f) => f.slice(1));
    setDraft(next);
  };

  const resetStudio = () => {
    const cosmic = PRESET_THEMES.find((t) => t.id === 'cosmic') ?? PRESET_THEMES[0];
    commitDraft({ ...cosmic.config, widgets: DEFAULT_WIDGETS });
    pushToast('Reset studio to default Cosmic preset');
  };

  const buildPreviewProfile = () => ({
    ...currentUser,
    displayName: displayName.trim() || currentUser.displayName,
    username: username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') || currentUser.username,
    avatarEmoji: avatarEmoji || '✦',
    avatarUrl: avatarUrl.trim() || undefined,
    bannerUrl: bannerUrl.trim() || undefined,
    location: locationDraft.trim(),
    bio: bioDraft,
    tagline: taglineDraft,
    socialLinks: {
      instagram: instagram.trim() || undefined,
      discord: discord.trim() || undefined,
      spotify: spotify.trim() || undefined,
      letterboxd: letterboxd.trim() || undefined,
    },
    anthem: anthemTitle.trim()
      ? {
          title: anthemTitle.trim(),
          artist: anthemArtist.trim() || 'Artist',
          duration: currentUser.anthem?.duration || '3:45',
          accentColor: draft.accentColor,
        }
      : undefined,
    quotes: quoteText.trim()
      ? [{ text: quoteText.trim(), source: quoteSource.trim() || 'Personal Quote' }]
      : [],
    portfolioConfig: draft,
  });

  const handlePublish = () => {
    const nextProfile = buildPreviewProfile();
    updatePortfolioConfig(draft);
    updateProfile(nextProfile);
    pushToast('Profile Published!', `lore.app/${nextProfile.username} is live.`, 'accent');
  };

  const moveWidget = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draft.widgets.length) return;
    const next = [...draft.widgets];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    commitDraft({ ...draft, widgets: next });
  };

  const toggleWidgetVisibility = (id: string) => {
    commitDraft({
      ...draft,
      widgets: draft.widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)),
    });
  };

  const addWidget = (type: PortfolioWidget['type'], title: string, span: 'full' | 'half') => {
    const newW: PortfolioWidget = {
      id: `w-${Date.now()}`,
      type,
      title,
      visible: true,
      span,
    };
    commitDraft({ ...draft, widgets: [newW, ...draft.widgets] });
    pushToast(`Added "${title}" widget`);
  };

  return (
    <div className="space-y-5">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#27272F] bg-[#111116] px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#9D7CFF]/15 text-[#9D7CFF]">
            <Paintbrush className="h-4 w-4" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold">Customize Profile Studio</h1>
            <p className="text-[11px] text-[#A1A1AA]">
              Edit identity, avatar, banner, 12 themes, and modular widgets for lore.app/{username || currentUser.username}
            </p>
          </div>
        </div>

        {/* Viewport Switcher */}
        <div className="flex items-center gap-1 rounded-xl border border-[#27272F] bg-[#09090B] p-1">
          {[
            { id: 'desktop', icon: Laptop, label: 'Desktop' },
            { id: 'tablet', icon: Tablet, label: 'Tablet' },
            { id: 'mobile', icon: Smartphone, label: 'Mobile' },
          ].map((d) => {
            const Icon = d.icon;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setPreviewDevice(d.id as typeof previewDevice)}
                title={d.label}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  previewDevice === d.id
                    ? 'bg-[#191920] text-[#F5F5F7]'
                    : 'text-[#A1A1AA] hover:text-[#F5F5F7]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{d.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!history.length}
            onClick={undo}
            title="Undo"
            className="rounded-xl border border-[#27272F] bg-[#191920] p-2 text-xs disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!future.length}
            onClick={redo}
            title="Redo"
            className="rounded-xl border border-[#27272F] bg-[#191920] p-2 text-xs disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetStudio}
            title="Reset"
            className="rounded-xl border border-[#27272F] bg-[#191920] p-2 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              updatePortfolioConfig(draft);
              pushToast('Draft saved');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#27272F] bg-[#191920] px-3 py-2 text-xs font-medium"
          >
            <Save className="h-3.5 w-3.5" /> Save Draft
          </button>
          <button
            type="button"
            onClick={handlePublish}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#9D7CFF] to-[#E8A0BF] px-4 py-2 text-xs font-semibold text-[#09090B]"
          >
            <Check className="h-3.5 w-3.5" /> Publish
          </button>
          <button
            type="button"
            onClick={() => {
              handlePublish();
              navigate('/portfolio');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#9D7CFF]/40 bg-[#9D7CFF]/10 px-3 py-2 text-xs font-medium text-[#F5F5F7]"
          >
            <Eye className="h-3.5 w-3.5" /> View Live
          </button>
        </div>
      </div>

      {/* Three-Panel Studio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL: Theme Marketplace + Widgets */}
        <aside className="xl:col-span-3 rounded-3xl border border-[#27272F] bg-[#111116] p-4 space-y-4 max-h-[82vh] overflow-y-auto">
          <div className="flex rounded-xl bg-[#09090B] p-1 border border-[#27272F]">
            <button
              type="button"
              onClick={() => setLeftTab('themes')}
              className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                leftTab === 'themes' ? 'bg-[#191920] text-[#F5F5F7]' : 'text-[#A1A1AA]'
              }`}
            >
              Themes (12)
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('widgets')}
              className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                leftTab === 'widgets' ? 'bg-[#191920] text-[#F5F5F7]' : 'text-[#A1A1AA]'
              }`}
            >
              Widgets
            </button>
          </div>

          {leftTab === 'themes' ? (
            <div className="space-y-2.5">
              {PRESET_THEMES.map((theme) => {
                const active = draft.themeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => applyTheme(theme.id)}
                    className={`w-full rounded-2xl border p-3 text-left transition-all ${
                      active ? 'border-[#9D7CFF] ring-1 ring-[#9D7CFF]' : 'border-[#27272F] hover:border-[#3F3F4A]'
                    }`}
                    style={{ backgroundImage: theme.previewGradient }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-xs text-[#F5F5F7]">{theme.name}</span>
                      <div className="flex items-center gap-1">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: theme.config.accentColor }} />
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: theme.config.secondaryAccent }} />
                      </div>
                    </div>
                    <p className="mt-1 text-[10px] text-[#A1A1AA] line-clamp-1">{theme.subtitle}</p>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA] mb-2">
                  Active Sections
                </p>
                <div className="space-y-1.5">
                  {draft.widgets.map((w, idx) => (
                    <div
                      key={w.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-2"
                    >
                      <span className={`text-xs truncate ${w.visible ? 'text-[#F5F5F7]' : 'text-[#A1A1AA] line-through'}`}>
                        {w.title}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button type="button" onClick={() => moveWidget(idx, -1)} className="p-1 text-[#A1A1AA] hover:text-[#F5F5F7]">
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button type="button" onClick={() => moveWidget(idx, 1)} className="p-1 text-[#A1A1AA] hover:text-[#F5F5F7]">
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button type="button" onClick={() => toggleWidgetVisibility(w.id)} className="p-1 text-[#A1A1AA] hover:text-[#F5F5F7]">
                          {w.visible ? <Eye className="h-3 w-3 text-[#4ADE80]" /> : <EyeOff className="h-3 w-3" />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA] mb-2">
                  Add Widget
                </p>
                <div className="space-y-1.5">
                  {WIDGET_CATALOG.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => addWidget(item.type, item.title, item.defaultSpan)}
                      className="w-full flex items-center justify-between rounded-xl border border-[#27272F] bg-[#191920]/60 px-3 py-2 text-left hover:border-[#9D7CFF]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">{item.title}</p>
                        <p className="text-[10px] text-[#A1A1AA] truncate">{item.description}</p>
                      </div>
                      <Plus className="h-3.5 w-3.5 text-[#9D7CFF] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* CENTER PANEL: Live Portfolio Preview */}
        <section className="xl:col-span-6 flex justify-center">
          <div
            className={`w-full transition-all duration-300 ${
              previewDevice === 'mobile'
                ? 'max-w-[390px]'
                : previewDevice === 'tablet'
                ? 'max-w-[768px]'
                : 'max-w-full'
            }`}
          >
            <PortfolioRenderer
              profile={buildPreviewProfile()}
              configOverride={draft}
              isPreview
              previewDevice={previewDevice}
            />
          </div>
        </section>

        {/* RIGHT PANEL: Identity & Styling Controls */}
        <aside className="xl:col-span-3 rounded-3xl border border-[#27272F] bg-[#111116] p-4 space-y-4 max-h-[82vh] overflow-y-auto">
          <div className="flex rounded-xl bg-[#09090B] p-1 border border-[#27272F]">
            <button
              type="button"
              onClick={() => setRightTab('identity')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold ${
                rightTab === 'identity' ? 'bg-[#191920] text-[#F5F5F7]' : 'text-[#A1A1AA]'
              }`}
            >
              <User className="h-3.5 w-3.5" /> Identity
            </button>
            <button
              type="button"
              onClick={() => setRightTab('style')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold ${
                rightTab === 'style' ? 'bg-[#191920] text-[#F5F5F7]' : 'text-[#A1A1AA]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> Appearance
            </button>
          </div>

          {rightTab === 'identity' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">Display Name</label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">Username</label>
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">Emoji</label>
                  <input
                    value={avatarEmoji}
                    onChange={(e) => setAvatarEmoji(e.target.value)}
                    className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-1.5 text-xs text-center"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">Location</label>
                  <input
                    value={locationDraft}
                    onChange={(e) => setLocationDraft(e.target.value)}
                    placeholder="Tokyo / London"
                    className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">Avatar Photo URL</label>
                <input
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://... (overrides emoji)"
                  className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-1.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">Custom Banner Image URL</label>
                <input
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  placeholder="https://... (optional header photo)"
                  className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-1.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">Tagline</label>
                <input
                  value={taglineDraft}
                  onChange={(e) => setTaglineDraft(e.target.value)}
                  className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-1.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">Biography</label>
                <textarea
                  rows={2}
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  className="w-full rounded-xl border border-[#27272F] bg-[#09090B] p-2.5 text-xs"
                />
              </div>

              <div className="pt-2 border-t border-[#27272F] space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Personal Anthem & Quote
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={anthemTitle}
                    onChange={(e) => setAnthemTitle(e.target.value)}
                    placeholder="Song title"
                    className="rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={anthemArtist}
                    onChange={(e) => setAnthemArtist(e.target.value)}
                    placeholder="Artist"
                    className="rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-1.5 text-xs"
                  />
                </div>
                <input
                  value={quoteText}
                  onChange={(e) => setQuoteText(e.target.value)}
                  placeholder="Favourite quote..."
                  className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-1.5 text-xs"
                />
                <input
                  value={quoteSource}
                  onChange={(e) => setQuoteSource(e.target.value)}
                  placeholder="Quote source (e.g. Interstellar)"
                  className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-1.5 text-xs"
                />
              </div>

              <div className="pt-2 border-t border-[#27272F] space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Social Links
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    placeholder="Instagram"
                    className="rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={discord}
                    onChange={(e) => setDiscord(e.target.value)}
                    placeholder="Discord"
                    className="rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={spotify}
                    onChange={(e) => setSpotify(e.target.value)}
                    placeholder="Spotify"
                    className="rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={letterboxd}
                    onChange={(e) => setLetterboxd(e.target.value)}
                    placeholder="Letterboxd"
                    className="rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] text-[#A1A1AA] mb-1">Background</label>
                  <input
                    type="color"
                    value={draft.backgroundColor}
                    onChange={(e) =>
                      commitDraft({ ...draft, themeId: 'custom', backgroundColor: e.target.value })
                    }
                    className="h-8 w-full rounded-lg border border-[#27272F] bg-[#09090B] p-0.5"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#A1A1AA] mb-1">Accent 1</label>
                  <input
                    type="color"
                    value={draft.accentColor}
                    onChange={(e) =>
                      commitDraft({ ...draft, themeId: 'custom', accentColor: e.target.value })
                    }
                    className="h-8 w-full rounded-lg border border-[#27272F] bg-[#09090B] p-0.5"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#A1A1AA] mb-1">Accent 2</label>
                  <input
                    type="color"
                    value={draft.secondaryAccent}
                    onChange={(e) =>
                      commitDraft({ ...draft, themeId: 'custom', secondaryAccent: e.target.value })
                    }
                    className="h-8 w-full rounded-lg border border-[#27272F] bg-[#09090B] p-0.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">Typography</label>
                <select
                  value={draft.typography}
                  onChange={(e) =>
                    commitDraft({
                      ...draft,
                      typography: e.target.value as PortfolioConfig['typography'],
                    })
                  }
                  className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-2 text-xs"
                >
                  <option value="modern">Space Grotesk (Modern)</option>
                  <option value="editorial">Playfair Display (Editorial)</option>
                  <option value="mono">JetBrains Mono (Technical)</option>
                  <option value="classic">Classic Serif</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">Banner Atmosphere</label>
                <select
                  value={draft.bannerStyle}
                  onChange={(e) =>
                    commitDraft({
                      ...draft,
                      bannerStyle: e.target.value as PortfolioConfig['bannerStyle'],
                    })
                  }
                  className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3 py-2 text-xs"
                >
                  <option value="aurora">Aurora Glow</option>
                  <option value="sakura">Sakura Dusk</option>
                  <option value="cyber">Cyber Grid</option>
                  <option value="noir">Archival Noir</option>
                  <option value="forest">Emerald Canopy</option>
                  <option value="cinema">Cinema 35mm</option>
                  <option value="minimal">Minimalist Clean</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">Card Style</label>
                  <select
                    value={draft.cardStyle}
                    onChange={(e) =>
                      commitDraft({
                        ...draft,
                        cardStyle: e.target.value as PortfolioConfig['cardStyle'],
                      })
                    }
                    className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-2 text-xs"
                  >
                    <option value="glass">Subtle Glass</option>
                    <option value="solid">Solid Elevated</option>
                    <option value="bordered">Accent Border</option>
                    <option value="minimal">Minimal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">Corners</label>
                  <select
                    value={draft.borderRadius}
                    onChange={(e) =>
                      commitDraft({
                        ...draft,
                        borderRadius: e.target.value as PortfolioConfig['borderRadius'],
                      })
                    }
                    className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-2 text-xs"
                  >
                    <option value="sharp">Sharp</option>
                    <option value="rounded">Rounded</option>
                    <option value="pill">Soft Pill</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">Layout</label>
                  <select
                    value={draft.layoutStructure}
                    onChange={(e) =>
                      commitDraft({
                        ...draft,
                        layoutStructure: e.target.value as PortfolioConfig['layoutStructure'],
                      })
                    }
                    className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-2 text-xs"
                  >
                    <option value="bento">Bento Grid</option>
                    <option value="editorial">Editorial Column</option>
                    <option value="showcase">Showcase</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">Pattern</label>
                  <select
                    value={draft.backgroundPattern}
                    onChange={(e) =>
                      commitDraft({
                        ...draft,
                        backgroundPattern: e.target.value as PortfolioConfig['backgroundPattern'],
                      })
                    }
                    className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-2.5 py-2 text-xs"
                  >
                    <option value="none">Clean</option>
                    <option value="grain">Film Grain</option>
                    <option value="stars">Starfield</option>
                    <option value="halftone">Manga Tone</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[#A1A1AA]">Surface Opacity</span>
                  <span>{draft.surfaceOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={45}
                  max={100}
                  value={draft.surfaceOpacity}
                  onChange={(e) =>
                    commitDraft({ ...draft, surfaceOpacity: Number(e.target.value) })
                  }
                  className="w-full accent-[#9D7CFF]"
                />
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center justify-between text-xs cursor-pointer">
                  <span className="text-[#A1A1AA]">Hover Animations</span>
                  <input
                    type="checkbox"
                    checked={draft.animationsEnabled}
                    onChange={(e) =>
                      commitDraft({ ...draft, animationsEnabled: e.target.checked })
                    }
                    className="accent-[#9D7CFF]"
                  />
                </label>
                <label className="flex items-center justify-between text-xs cursor-pointer">
                  <span className="text-[#A1A1AA]">Decorative Motifs</span>
                  <input
                    type="checkbox"
                    checked={draft.decorativeElements}
                    onChange={(e) =>
                      commitDraft({ ...draft, decorativeElements: e.target.checked })
                    }
                    className="accent-[#9D7CFF]"
                  />
                </label>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
