import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Collection,
  CompletionStatus,
  LibraryEntry,
  MediaItem,
  PortfolioConfig,
  RankingList,
  ReviewItem,
  TierList,
  UserProfile,
  UserSettings,
  Visibility,
} from '../types/lore';
import {
  DEFAULT_SETTINGS,
  INITIAL_COLLECTIONS,
  INITIAL_LIBRARY,
  INITIAL_MEDIA,
  INITIAL_PROFILES,
  INITIAL_RANKINGS,
  INITIAL_REVIEWS,
  INITIAL_TIER_LISTS,
} from '../data/mockData';
import { clearPersistedState } from '../services/api';
import { isSupabaseConfigured, signOutCloud, supabase } from '../lib/supabase';
import {
  deleteCloudLibraryEntry,
  fetchCloudLibrary,
  fetchCloudProfile,
  saveCloudCollection,
  saveCloudLibraryEntry,
  saveCloudProfile,
  saveCloudRanking,
} from '../services/cloudSync';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: 'default' | 'success' | 'accent';
}

interface PersistedLoreState {
  media: MediaItem[];
  library: LibraryEntry[];
  collections: Collection[];
  rankings: RankingList[];
  tierLists: TierList[];
  profiles: UserProfile[];
  reviews: ReviewItem[];
  settings: UserSettings;
  recentSearches: string[];
}

const DEFAULT_STATE: PersistedLoreState = {
  media: INITIAL_MEDIA,
  library: INITIAL_LIBRARY,
  collections: INITIAL_COLLECTIONS,
  rankings: INITIAL_RANKINGS,
  tierLists: INITIAL_TIER_LISTS,
  profiles: INITIAL_PROFILES,
  reviews: INITIAL_REVIEWS,
  settings: DEFAULT_SETTINGS,
  recentSearches: ['Attack on Titan', 'Interstellar', 'Elden Ring', 'After Hours'],
};

const STORAGE_KEY_V2 = 'lore_universal_library_v2';

function loadV2(): PersistedLoreState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_V2);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_STATE, ...parsed };
  } catch {
    return DEFAULT_STATE;
  }
}

interface LoreContextValue {
  state: PersistedLoreState;
  authUser: User | null;
  authLoading: boolean;
  isCloudConnected: boolean;
  currentUser: UserProfile;
  otherProfiles: UserProfile[];
  toasts: ToastMessage[];
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  addModalMediaId: string | null;
  addModalOpen: boolean;
  openAddModal: (mediaId?: string) => void;
  closeAddModal: () => void;
  quickCollectionOpen: boolean;
  setQuickCollectionOpen: (open: boolean) => void;
  pushToast: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  getMediaById: (id: string) => MediaItem | undefined;
  getLibraryEntry: (mediaId: string) => LibraryEntry | undefined;
  signOut: () => Promise<void>;

  // Library & Catalog
  importLiveMedia: (item: MediaItem) => MediaItem;
  upsertLibraryEntry: (entry: {
    mediaId: string;
    personalRating?: number;
    status?: CompletionStatus;
    isFavourite?: boolean;
    notes?: string;
    review?: string;
    tags?: string[];
    collectionIds?: string[];
    visibility?: Visibility;
  }) => void;
  removeLibraryEntry: (mediaId: string) => void;
  bulkUpdateLibraryStatus: (mediaIds: string[], status: CompletionStatus) => void;
  bulkDeleteLibrary: (mediaIds: string[]) => void;
  toggleFavourite: (mediaId: string) => void;
  addCustomMedia: (item: Omit<MediaItem, 'id' | 'communityRating' | 'ratingCount'>) => MediaItem;

  // Reviews
  addReview: (mediaId: string, rating: number, title: string, body: string) => void;
  toggleReviewLike: (reviewId: string) => void;

  // Collections
  createCollection: (col: Omit<Collection, 'id' | 'authorUsername' | 'bookmarks' | 'likes' | 'createdAt'>) => Collection;
  updateCollection: (id: string, patch: Partial<Collection>) => void;
  deleteCollection: (id: string) => void;
  toggleCollectionBookmark: (id: string) => void;
  toggleCollectionLike: (id: string) => void;

  // Rankings & Tiers
  createRanking: (ranking: Omit<RankingList, 'id' | 'authorUsername' | 'likes' | 'createdAt'>) => RankingList;
  updateRanking: (id: string, patch: Partial<RankingList>) => void;
  toggleRankingLike: (id: string) => void;
  updateTierList: (id: string, patch: Partial<TierList>) => void;

  // Profile & Studio
  updateProfile: (patch: Partial<UserProfile>) => void;
  updatePortfolioConfig: (config: PortfolioConfig) => void;
  addGuestbookMessage: (targetUsername: string, message: string) => void;
  toggleFollowUser: (username: string) => void;
  addRecentSearch: (term: string) => void;

  // Settings
  updateSettings: (patch: Partial<UserSettings>) => void;
  resetDemoUniverse: () => void;
}

const LoreContext = createContext<LoreContextValue | null>(null);

export const LoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedLoreState>(() => loadV2());
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalMediaId, setAddModalMediaId] = useState<string | null>(null);
  const [quickCollectionOpen, setQuickCollectionOpen] = useState(false);

  const pushToast = useCallback((title: string, description?: string, tone: ToastMessage['tone'] = 'default') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Hydrate real Supabase Auth session & cloud profile/library when configured
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    const hydrateSessionUser = async (user: User | null) => {
      setAuthUser(user);
      if (!user) {
        setAuthLoading(false);
        return;
      }

      const [cloudProfile, cloudLib] = await Promise.all([
        fetchCloudProfile(user.id),
        fetchCloudLibrary(user.id),
      ]);

      setState((prev) => {
        const nextMedia = [...prev.media];
        const existingIds = new Set(nextMedia.map((m) => m.id));
        cloudLib.importedMedia.forEach((m) => {
          if (!existingIds.has(m.id)) nextMedia.unshift(m);
        });

        const nextProfiles = [...prev.profiles];
        const baseMe = nextProfiles[0];
        nextProfiles[0] = {
          ...baseMe,
          ...(cloudProfile || {}),
          id: user.id,
          displayName:
            cloudProfile?.displayName ||
            (user.user_metadata?.full_name as string) ||
            baseMe.displayName,
          avatarUrl:
            cloudProfile?.avatarUrl ||
            (user.user_metadata?.avatar_url as string) ||
            baseMe.avatarUrl,
        };

        return {
          ...prev,
          media: nextMedia,
          profiles: nextProfiles,
          library: cloudLib.entries.length > 0 ? cloudLib.entries : prev.library,
          settings: {
            ...prev.settings,
            email: user.email || prev.settings.email,
          },
        };
      });
      setAuthLoading(false);
    };

    supabase.auth.getSession().then(({ data }) => {
      hydrateSessionUser(data.session?.user ?? null);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      hydrateSessionUser(session?.user ?? null);
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    if (state.settings.reducedMotion) {
      document.documentElement.classList.add('reduce-motion');
    } else {
      document.documentElement.classList.remove('reduce-motion');
    }
  }, [state.settings.reducedMotion]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentUser = state.profiles[0] ?? INITIAL_PROFILES[0];
  const otherProfiles = state.profiles.slice(1);

  const getMediaById = useCallback(
    (id: string) => state.media.find((m) => m.id === id),
    [state.media]
  );

  const getLibraryEntry = useCallback(
    (mediaId: string) => state.library.find((l) => l.mediaId === mediaId),
    [state.library]
  );

  const openAddModal = useCallback((mediaId?: string) => {
    setAddModalMediaId(mediaId ?? null);
    setAddModalOpen(true);
  }, []);

  const closeAddModal = useCallback(() => {
    setAddModalOpen(false);
    setAddModalMediaId(null);
  }, []);

  const signOut = useCallback(async () => {
    await signOutCloud();
    setAuthUser(null);
    pushToast('Signed out', 'You can sign back in anytime.');
  }, [pushToast]);

  const importLiveMedia = useCallback((item: MediaItem) => {
    setState((prev) => {
      if (prev.media.some((m) => m.id === item.id)) return prev;
      return { ...prev, media: [item, ...prev.media] };
    });
    return item;
  }, []);

  const upsertLibraryEntry = useCallback(
    (entry: {
      mediaId: string;
      personalRating?: number;
      status?: CompletionStatus;
      isFavourite?: boolean;
      notes?: string;
      review?: string;
      tags?: string[];
      collectionIds?: string[];
      visibility?: Visibility;
    }) => {
      const item = state.media.find((m) => m.id === entry.mediaId);
      let savedEntry: LibraryEntry | null = null;

      setState((prev) => {
        const idx = prev.library.findIndex((l) => l.mediaId === entry.mediaId);
        const nextLibrary = [...prev.library];
        if (idx >= 0) {
          savedEntry = { ...nextLibrary[idx], ...entry };
          nextLibrary[idx] = savedEntry;
        } else {
          savedEntry = {
            id: `lib-${Date.now()}`,
            mediaId: entry.mediaId,
            personalRating: entry.personalRating ?? 8.5,
            isFavourite: entry.isFavourite ?? false,
            status: entry.status ?? 'completed',
            notes: entry.notes ?? '',
            review: entry.review ?? '',
            tags: entry.tags ?? [],
            dateAdded: new Date().toISOString().slice(0, 10),
            collectionIds: entry.collectionIds ?? [],
            visibility: entry.visibility ?? prev.settings.defaultCollectionVisibility,
          };
          nextLibrary.unshift(savedEntry);
        }

        let nextCollections = prev.collections;
        if (entry.collectionIds) {
          nextCollections = prev.collections.map((col) => {
            const shouldInclude = entry.collectionIds!.includes(col.id);
            const hasMedia = col.mediaIds.includes(entry.mediaId);
            if (shouldInclude && !hasMedia) {
              return { ...col, mediaIds: [...col.mediaIds, entry.mediaId] };
            }
            if (!shouldInclude && hasMedia && col.authorUsername === prev.profiles[0].username) {
              return { ...col, mediaIds: col.mediaIds.filter((id) => id !== entry.mediaId) };
            }
            return col;
          });
        }

        const nextProfiles = [...prev.profiles];
        if (typeof entry.isFavourite === 'boolean') {
          const favs = new Set(nextProfiles[0].favouriteMediaIds);
          if (entry.isFavourite) favs.add(entry.mediaId);
          else favs.delete(entry.mediaId);
          nextProfiles[0] = { ...nextProfiles[0], favouriteMediaIds: Array.from(favs) };
        }

        return { ...prev, library: nextLibrary, collections: nextCollections, profiles: nextProfiles };
      });

      if (authUser && savedEntry && item) {
        saveCloudLibraryEntry(authUser.id, savedEntry, item);
      }

      pushToast(item ? `Saved "${item.title}"` : 'Library updated', undefined, 'success');
    },
    [state.media, authUser, pushToast]
  );

  const removeLibraryEntry = useCallback(
    (mediaId: string) => {
      setState((prev) => ({
        ...prev,
        library: prev.library.filter((l) => l.mediaId !== mediaId),
      }));
      if (authUser) deleteCloudLibraryEntry(authUser.id, mediaId);
      pushToast('Removed from library');
    },
    [authUser, pushToast]
  );

  const bulkUpdateLibraryStatus = useCallback(
    (mediaIds: string[], status: CompletionStatus) => {
      const set = new Set(mediaIds);
      setState((prev) => ({
        ...prev,
        library: prev.library.map((l) => (set.has(l.mediaId) ? { ...l, status } : l)),
      }));
      pushToast(`Updated ${mediaIds.length} entries`, undefined, 'success');
    },
    [pushToast]
  );

  const bulkDeleteLibrary = useCallback(
    (mediaIds: string[]) => {
      const set = new Set(mediaIds);
      setState((prev) => ({
        ...prev,
        library: prev.library.filter((l) => !set.has(l.mediaId)),
      }));
      if (authUser) {
        mediaIds.forEach((id) => deleteCloudLibraryEntry(authUser.id, id));
      }
      pushToast(`Removed ${mediaIds.length} entries`);
    },
    [authUser, pushToast]
  );

  const toggleFavourite = useCallback(
    (mediaId: string) => {
      const item = state.media.find((m) => m.id === mediaId);
      let updatedEntry: LibraryEntry | null = null;

      setState((prev) => {
        const existing = prev.library.find((l) => l.mediaId === mediaId);
        let nextLibrary = [...prev.library];
        let nowFav = true;

        if (existing) {
          nowFav = !existing.isFavourite;
          updatedEntry = { ...existing, isFavourite: nowFav };
          nextLibrary = nextLibrary.map((l) => (l.mediaId === mediaId ? updatedEntry! : l));
        } else {
          updatedEntry = {
            id: `lib-${Date.now()}`,
            mediaId,
            personalRating: 9.0,
            isFavourite: true,
            status: 'completed',
            notes: '',
            review: '',
            tags: ['Favourite'],
            dateAdded: new Date().toISOString().slice(0, 10),
            collectionIds: [],
            visibility: 'public',
          };
          nextLibrary.unshift(updatedEntry);
        }

        const nextProfiles = [...prev.profiles];
        const favs = new Set(nextProfiles[0].favouriteMediaIds);
        if (nowFav) favs.add(mediaId);
        else favs.delete(mediaId);
        nextProfiles[0] = { ...nextProfiles[0], favouriteMediaIds: Array.from(favs) };

        return { ...prev, library: nextLibrary, profiles: nextProfiles };
      });

      if (authUser && updatedEntry && item) {
        saveCloudLibraryEntry(authUser.id, updatedEntry, item);
      }
      if (item) pushToast('Favourites updated', item.title, 'accent');
    },
    [state.media, authUser, pushToast]
  );

  const addCustomMedia = useCallback(
    (item: Omit<MediaItem, 'id' | 'communityRating' | 'ratingCount'>) => {
      const created: MediaItem = {
        ...item,
        id: `custom-${Date.now()}`,
        communityRating: 9.0,
        ratingCount: 1,
      };
      setState((prev) => ({ ...prev, media: [created, ...prev.media] }));
      pushToast(`Added "${created.title}"`, undefined, 'success');
      return created;
    },
    [pushToast]
  );

  const addReview = useCallback(
    (mediaId: string, rating: number, title: string, body: string) => {
      const newReview: ReviewItem = {
        id: `rev-${Date.now()}`,
        mediaId,
        authorUsername: currentUser.username,
        authorDisplayName: currentUser.displayName,
        authorGradient: currentUser.avatarGradient,
        rating,
        title,
        body,
        likes: 0,
        createdAt: 'Just now',
      };
      setState((prev) => ({ ...prev, reviews: [newReview, ...prev.reviews] }));
      pushToast('Review published', undefined, 'success');
    },
    [currentUser, pushToast]
  );

  const toggleReviewLike = useCallback((reviewId: string) => {
    setState((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) =>
        r.id === reviewId
          ? { ...r, likedByMe: !r.likedByMe, likes: r.likedByMe ? r.likes - 1 : r.likes + 1 }
          : r
      ),
    }));
  }, []);

  const createCollection = useCallback(
    (col: Omit<Collection, 'id' | 'authorUsername' | 'bookmarks' | 'likes' | 'createdAt'>) => {
      const created: Collection = {
        ...col,
        id: `col-${Date.now()}`,
        authorUsername: currentUser.username,
        bookmarks: 0,
        likes: 0,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({ ...prev, collections: [created, ...prev.collections] }));
      if (authUser) saveCloudCollection(authUser.id, created);
      pushToast(`Collection "${created.title}" created`, undefined, 'success');
      return created;
    },
    [currentUser.username, authUser, pushToast]
  );

  const updateCollection = useCallback(
    (id: string, patch: Partial<Collection>) => {
      setState((prev) => {
        const nextCols = prev.collections.map((c) => (c.id === id ? { ...c, ...patch } : c));
        const updated = nextCols.find((c) => c.id === id);
        if (authUser && updated) saveCloudCollection(authUser.id, updated);
        return { ...prev, collections: nextCols };
      });
    },
    [authUser]
  );

  const deleteCollection = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        collections: prev.collections.filter((c) => c.id !== id),
      }));
      pushToast('Collection deleted');
    },
    [pushToast]
  );

  const toggleCollectionBookmark = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        collections: prev.collections.map((c) =>
          c.id === id
            ? {
                ...c,
                bookmarkedByMe: !c.bookmarkedByMe,
                bookmarks: c.bookmarkedByMe ? c.bookmarks - 1 : c.bookmarks + 1,
              }
            : c
        ),
      }));
      pushToast('Bookmark updated');
    },
    [pushToast]
  );

  const toggleCollectionLike = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      collections: prev.collections.map((c) =>
        c.id === id
          ? { ...c, likedByMe: !c.likedByMe, likes: c.likedByMe ? c.likes - 1 : c.likes + 1 }
          : c
      ),
    }));
  }, []);

  const createRanking = useCallback(
    (ranking: Omit<RankingList, 'id' | 'authorUsername' | 'likes' | 'createdAt'>) => {
      const created: RankingList = {
        ...ranking,
        id: `rank-${Date.now()}`,
        authorUsername: currentUser.username,
        likes: 0,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({ ...prev, rankings: [created, ...prev.rankings] }));
      if (authUser) saveCloudRanking(authUser.id, created);
      pushToast('Ranking published', created.title, 'success');
      return created;
    },
    [currentUser.username, authUser, pushToast]
  );

  const updateRanking = useCallback(
    (id: string, patch: Partial<RankingList>) => {
      setState((prev) => {
        const next = prev.rankings.map((r) => (r.id === id ? { ...r, ...patch } : r));
        const updated = next.find((r) => r.id === id);
        if (authUser && updated) saveCloudRanking(authUser.id, updated);
        return { ...prev, rankings: next };
      });
    },
    [authUser]
  );

  const toggleRankingLike = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      rankings: prev.rankings.map((r) =>
        r.id === id
          ? { ...r, likedByMe: !r.likedByMe, likes: r.likedByMe ? r.likes - 1 : r.likes + 1 }
          : r
      ),
    }));
  }, []);

  const updateTierList = useCallback((id: string, patch: Partial<TierList>) => {
    setState((prev) => ({
      ...prev,
      tierLists: prev.tierLists.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setState((prev) => {
        const nextProfiles = [...prev.profiles];
        const merged = { ...nextProfiles[0], ...patch };
        nextProfiles[0] = merged;
        if (authUser) saveCloudProfile(authUser.id, merged);
        return { ...prev, profiles: nextProfiles };
      });
      pushToast('Profile saved', authUser ? 'Synced to cloud & local storage.' : undefined, 'success');
    },
    [authUser, pushToast]
  );

  const updatePortfolioConfig = useCallback(
    (config: PortfolioConfig) => {
      setState((prev) => {
        const nextProfiles = [...prev.profiles];
        const merged = { ...nextProfiles[0], portfolioConfig: config };
        nextProfiles[0] = merged;
        if (authUser) saveCloudProfile(authUser.id, merged);
        return { ...prev, profiles: nextProfiles };
      });
    },
    [authUser]
  );

  const addGuestbookMessage = useCallback(
    (targetUsername: string, message: string) => {
      if (!message.trim()) return;
      setState((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.username === targetUsername
            ? {
                ...p,
                guestbook: [
                  {
                    id: `gb-${Date.now()}`,
                    authorUsername: currentUser.username,
                    authorDisplayName: currentUser.displayName,
                    authorColor: currentUser.portfolioConfig.accentColor,
                    message: message.trim(),
                    createdAt: 'Just now',
                  },
                  ...p.guestbook,
                ],
              }
            : p
        ),
      }));
      pushToast('Guestbook note posted', undefined, 'success');
    },
    [currentUser, pushToast]
  );

  const toggleFollowUser = useCallback(
    (username: string) => {
      setState((prev) => {
        let followedNow = false;
        const nextProfiles = prev.profiles.map((p) => {
          if (p.username === username) {
            followedNow = !p.isFollowing;
            return {
              ...p,
              isFollowing: followedNow,
              followersCount: followedNow ? p.followersCount + 1 : Math.max(0, p.followersCount - 1),
            };
          }
          return p;
        });
        nextProfiles[0] = {
          ...nextProfiles[0],
          followingCount: followedNow
            ? nextProfiles[0].followingCount + 1
            : Math.max(0, nextProfiles[0].followingCount - 1),
        };
        return { ...prev, profiles: nextProfiles };
      });
      pushToast('Follow status updated');
    },
    [pushToast]
  );

  const addRecentSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      recentSearches: [clean, ...prev.recentSearches.filter((t) => t !== clean)].slice(0, 6),
    }));
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
      pushToast('Settings saved', undefined, 'success');
    },
    [pushToast]
  );

  const resetDemoUniverse = useCallback(() => {
    clearPersistedState();
    window.localStorage.removeItem(STORAGE_KEY_V2);
    setState(DEFAULT_STATE);
    pushToast('Library reset to scraped catalog', undefined, 'accent');
  }, [pushToast]);

  return (
    <LoreContext.Provider
      value={{
        state,
        authUser,
        authLoading,
        isCloudConnected: isSupabaseConfigured,
        currentUser,
        otherProfiles,
        toasts,
        searchOpen,
        setSearchOpen,
        addModalMediaId,
        addModalOpen,
        openAddModal,
        closeAddModal,
        quickCollectionOpen,
        setQuickCollectionOpen,
        pushToast,
        dismissToast,
        getMediaById,
        getLibraryEntry,
        signOut,
        importLiveMedia,
        upsertLibraryEntry,
        removeLibraryEntry,
        bulkUpdateLibraryStatus,
        bulkDeleteLibrary,
        toggleFavourite,
        addCustomMedia,
        addReview,
        toggleReviewLike,
        createCollection,
        updateCollection,
        deleteCollection,
        toggleCollectionBookmark,
        toggleCollectionLike,
        createRanking,
        updateRanking,
        toggleRankingLike,
        updateTierList,
        updateProfile,
        updatePortfolioConfig,
        addGuestbookMessage,
        toggleFollowUser,
        addRecentSearch,
        updateSettings,
        resetDemoUniverse,
      }}
    >
      {children}
    </LoreContext.Provider>
  );
};

export function useLore(): LoreContextValue {
  const ctx = useContext(LoreContext);
  if (!ctx) throw new Error('useLore must be used inside LoreProvider');
  return ctx;
}
