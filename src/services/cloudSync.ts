import { supabase } from '../lib/supabase';
import { Collection, LibraryEntry, MediaItem, RankingList, UserProfile } from '../types/lore';
import { DEFAULT_WIDGETS, PRESET_THEMES } from '../data/themes';

export async function fetchCloudProfile(userId: string): Promise<Partial<UserProfile> | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return null;

  const defaultCfg = PRESET_THEMES[6].config;
  const rawCfg = data.portfolio_config && Object.keys(data.portfolio_config).length
    ? data.portfolio_config
    : { ...defaultCfg, widgets: DEFAULT_WIDGETS };

  return {
    id: data.id,
    username: data.username,
    displayName: data.display_name,
    avatarEmoji: data.avatar_emoji || '✦',
    avatarUrl: data.avatar_url || undefined,
    bannerUrl: data.banner_url || undefined,
    bio: data.bio || '',
    tagline: data.tagline || 'Curating everything that makes me, me.',
    location: data.location || '',
    interests: data.interests || ['Anime', 'Movies', 'Music', 'Games'],
    socialLinks: data.social_links || {},
    anthem: data.anthem || undefined,
    quotes: data.quotes || [],
    portfolioConfig: {
      ...defaultCfg,
      ...rawCfg,
      widgets: rawCfg.widgets?.length ? rawCfg.widgets : DEFAULT_WIDGETS,
    },
  };
}

export async function fetchPublicProfileByUsername(
  username: string
): Promise<Partial<UserProfile> | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('username', username)
    .eq('visibility', 'public')
    .maybeSingle();

  if (error || !data) return null;
  const defaultCfg = PRESET_THEMES[6].config;
  const rawCfg = data.portfolio_config && Object.keys(data.portfolio_config).length
    ? data.portfolio_config
    : { ...defaultCfg, widgets: DEFAULT_WIDGETS };

  return {
    id: data.id,
    username: data.username,
    displayName: data.display_name,
    avatarEmoji: data.avatar_emoji || '✦',
    avatarUrl: data.avatar_url || undefined,
    bannerUrl: data.banner_url || undefined,
    bio: data.bio || '',
    tagline: data.tagline || '',
    location: data.location || '',
    interests: data.interests || [],
    socialLinks: data.social_links || {},
    anthem: data.anthem || undefined,
    quotes: data.quotes || [],
    portfolioConfig: {
      ...defaultCfg,
      ...rawCfg,
      widgets: rawCfg.widgets?.length ? rawCfg.widgets : DEFAULT_WIDGETS,
    },
  };
}

export async function saveCloudProfile(userId: string, profile: UserProfile) {
  if (!supabase) return { error: null };
  return supabase.from('profiles').upsert({
    id: userId,
    username: profile.username,
    display_name: profile.displayName,
    avatar_emoji: profile.avatarEmoji,
    avatar_url: profile.avatarUrl || null,
    banner_url: profile.bannerUrl || null,
    bio: profile.bio,
    tagline: profile.tagline,
    location: profile.location || '',
    interests: profile.interests,
    social_links: profile.socialLinks,
    anthem: profile.anthem || null,
    quotes: profile.quotes,
    portfolio_config: profile.portfolioConfig,
    updated_at: new Date().toISOString(),
  });
}

export async function fetchCloudLibrary(userId: string): Promise<{
  entries: LibraryEntry[];
  importedMedia: MediaItem[];
}> {
  if (!supabase) return { entries: [], importedMedia: [] };
  const { data, error } = await supabase
    .from('library_entries')
    .select('*')
    .eq('user_id', userId)
    .order('date_added', { ascending: false });

  if (error || !data) return { entries: [], importedMedia: [] };

  const entries: LibraryEntry[] = [];
  const importedMedia: MediaItem[] = [];

  for (const row of data) {
    if (row.media_snapshot) {
      importedMedia.push(row.media_snapshot as MediaItem);
    }
    entries.push({
      id: row.id,
      mediaId: row.media_id,
      personalRating: Number(row.personal_rating ?? 0),
      isFavourite: Boolean(row.is_favourite),
      status: row.status,
      notes: row.notes || '',
      review: row.review || '',
      tags: row.tags || [],
      dateAdded: row.date_added,
      collectionIds: row.collection_ids || [],
      visibility: row.visibility || 'public',
    });
  }

  return { entries, importedMedia };
}

export async function saveCloudLibraryEntry(
  userId: string,
  entry: LibraryEntry,
  mediaSnapshot: MediaItem
) {
  if (!supabase) return;
  await supabase.from('library_entries').upsert(
    {
      id: entry.id,
      user_id: userId,
      media_id: entry.mediaId,
      media_snapshot: mediaSnapshot,
      personal_rating: entry.personalRating,
      is_favourite: entry.isFavourite,
      status: entry.status,
      notes: entry.notes,
      review: entry.review,
      tags: entry.tags,
      collection_ids: entry.collectionIds,
      visibility: entry.visibility,
      date_added: entry.dateAdded,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,media_id' }
  );
}

export async function deleteCloudLibraryEntry(userId: string, mediaId: string) {
  if (!supabase) return;
  await supabase
    .from('library_entries')
    .delete()
    .eq('user_id', userId)
    .eq('media_id', mediaId);
}

export async function saveCloudCollection(userId: string, col: Collection) {
  if (!supabase) return;
  await supabase.from('collections').upsert({
    id: col.id,
    user_id: userId,
    title: col.title,
    description: col.description,
    category: col.category,
    tags: col.tags,
    cover_media_id: col.coverMediaId,
    media_ids: col.mediaIds,
    layout: col.layout,
    visibility: col.visibility,
  });
}

export async function saveCloudRanking(userId: string, ranking: RankingList) {
  if (!supabase) return;
  await supabase.from('rankings').upsert({
    id: ranking.id,
    user_id: userId,
    title: ranking.title,
    description: ranking.description,
    category: ranking.category,
    max_items: ranking.maxItems,
    items: ranking.items,
    honourable_mentions: ranking.honourableMentions,
    cover_media_id: ranking.coverMediaId,
    visibility: ranking.visibility,
  });
}
