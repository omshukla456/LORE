export type MediaCategory =
  | 'anime'
  | 'movie'
  | 'tv'
  | 'album'
  | 'music_track'
  | 'artist'
  | 'game'
  | 'book'
  | 'manga'
  | 'sports_team'
  | 'athlete'
  | 'character'
  | 'custom';

export type CompletionStatus =
  | 'watching'
  | 'completed'
  | 'plan_to_watch'
  | 'playing'
  | 'reading'
  | 'listening'
  | 'paused'
  | 'dropped';

export type Visibility = 'public' | 'private' | 'unlisted';

export interface MediaMetadata {
  durationOrLength?: string;
  studioOrLabel?: string;
  platforms?: string[];
  tracks?: string[];
  originCountry?: string;
  releaseStatus?: string;
}

export interface MediaItem {
  id: string;
  title: string;
  subtitle: string;
  category: MediaCategory;
  year: number | string;
  creator: string;
  synopsis: string;
  genres: string[];
  tags: string[];
  communityRating: number;
  ratingCount: number;
  imageUrl?: string;
  bannerUrl?: string;
  accentColor: string;
  secondaryColor: string;
  era?: string;
  metadata?: MediaMetadata;
}

export interface LibraryEntry {
  id: string;
  mediaId: string;
  personalRating: number;
  isFavourite: boolean;
  status: CompletionStatus;
  notes: string;
  review: string;
  tags: string[];
  dateAdded: string;
  collectionIds: string[];
  visibility: Visibility;
}

export interface RankingPosition {
  mediaId: string;
  rank: number;
  note: string;
}

export interface RankingList {
  id: string;
  title: string;
  description: string;
  category: MediaCategory | 'mixed';
  maxItems: number;
  items: RankingPosition[];
  honourableMentions: string[];
  coverMediaId: string;
  visibility: Visibility;
  authorUsername: string;
  likes: number;
  likedByMe?: boolean;
  createdAt: string;
}

export interface TierRow {
  id: string;
  label: string;
  color: string;
  mediaIds: string[];
}

export interface TierList {
  id: string;
  title: string;
  description: string;
  category: MediaCategory | 'mixed';
  tiers: TierRow[];
  unrankedIds: string[];
  visibility: Visibility;
  authorUsername: string;
  likes: number;
  createdAt: string;
}

export type CollectionLayout = 'grid' | 'list' | 'ranked' | 'editorial';

export interface Collection {
  id: string;
  title: string;
  description: string;
  category: MediaCategory | 'mixed';
  tags: string[];
  coverMediaId: string;
  mediaIds: string[];
  layout: CollectionLayout;
  visibility: Visibility;
  authorUsername: string;
  bookmarks: number;
  bookmarkedByMe?: boolean;
  likes: number;
  likedByMe?: boolean;
  createdAt: string;
}

export type ThemeId =
  | 'midnight-sakura'
  | 'cyberpunk'
  | 'arctic-ghost'
  | 'dark-academia'
  | 'retro-arcade'
  | 'cinematic-noir'
  | 'cosmic'
  | 'minimalist'
  | 'emerald-forest'
  | 'y2k'
  | 'manga'
  | 'custom';

export type WidgetType =
  | 'about'
  | 'favourite_anime'
  | 'favourite_movies'
  | 'favourite_games'
  | 'music_showcase'
  | 'top_rankings'
  | 'tier_lists'
  | 'image_gallery'
  | 'quote_block'
  | 'currently_obsessed'
  | 'collection_showcase'
  | 'social_links'
  | 'personal_stats'
  | 'custom_text'
  | 'featured_character'
  | 'achievement_showcase';

export interface PortfolioWidget {
  id: string;
  type: WidgetType;
  title: string;
  visible: boolean;
  span: 'full' | 'half';
  customContent?: string;
}

export interface PortfolioConfig {
  themeId: ThemeId;
  backgroundColor: string;
  backgroundGradient: string;
  backgroundPattern: 'none' | 'grain' | 'stars' | 'halftone' | 'grid';
  bannerStyle: 'aurora' | 'cinema' | 'sakura' | 'cyber' | 'noir' | 'forest' | 'minimal';
  typography: 'modern' | 'editorial' | 'mono' | 'classic';
  accentColor: string;
  secondaryAccent: string;
  cardStyle: 'glass' | 'solid' | 'bordered' | 'minimal';
  borderRadius: 'sharp' | 'rounded' | 'pill';
  widgetSpacing: 'compact' | 'comfortable' | 'spacious';
  layoutStructure: 'bento' | 'editorial' | 'showcase';
  surfaceOpacity: number;
  animationsEnabled: boolean;
  decorativeElements: boolean;
  widgets: PortfolioWidget[];
}

export interface GuestbookEntry {
  id: string;
  authorUsername: string;
  authorDisplayName: string;
  authorColor: string;
  message: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarEmoji: string;
  avatarUrl?: string;
  bannerUrl?: string;
  avatarGradient: string;
  bio: string;
  tagline: string;
  location?: string;
  interests: string[];
  socialLinks: {
    instagram?: string;
    discord?: string;
    spotify?: string;
    letterboxd?: string;
  };
  anthem?: {
    title: string;
    artist: string;
    duration: string;
    accentColor: string;
  };
  quotes: { text: string; source: string }[];
  milestones: { year: string; title: string; detail: string }[];
  achievements: { id: string; title: string; icon: string; tier: 'gold' | 'violet' | 'emerald' }[];
  favouriteMediaIds: string[];
  currentlyMediaIds: string[];
  featuredCharacterId?: string;
  followersCount: number;
  followingCount: number;
  isFollowing?: boolean;
  portfolioConfig: PortfolioConfig;
  guestbook: GuestbookEntry[];
}

export interface ReviewItem {
  id: string;
  mediaId: string;
  authorUsername: string;
  authorDisplayName: string;
  authorGradient: string;
  rating: number;
  title: string;
  body: string;
  likes: number;
  likedByMe?: boolean;
  createdAt: string;
}

export interface UserSettings {
  email: string;
  profileVisibility: Visibility;
  defaultCollectionVisibility: Visibility;
  defaultRankingVisibility: Visibility;
  reducedMotion: boolean;
}
