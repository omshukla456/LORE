import { MediaCategory, MediaItem } from '../types/lore';
import { formatCategoryLabel } from '../utils/taste';

export type EraFilter = 'all' | '2020s' | '2010s' | '2000s' | 'classic';

export interface UniversalSearchCriteria {
  query: string;
  category?: MediaCategory | 'all';
  minRating?: number;
  era?: EraFilter;
}

const searchCache = new Map<string, MediaItem[]>();

function inferEraMatch(year: number | string, era?: EraFilter): boolean {
  if (!era || era === 'all') return true;
  const num = typeof year === 'number' ? year : parseInt(String(year), 10);
  if (Number.isNaN(num)) return true;
  if (era === '2020s') return num >= 2020;
  if (era === '2010s') return num >= 2010 && num < 2020;
  if (era === '2000s') return num >= 2000 && num < 2010;
  if (era === 'classic') return num < 2000;
  return true;
}

/**
 * Flexible token-based multi-field matcher:
 * Supports searching across title, subtitle, creator, genres, tags, synopsis, year, and category.
 * Example: "nolan 2014", "weeknd synth", "shibuya anime" all match accurately.
 */
export function matchesLocalCriteria(item: MediaItem, criteria: UniversalSearchCriteria): boolean {
  if (criteria.category && criteria.category !== 'all' && item.category !== criteria.category) {
    return false;
  }
  if (criteria.minRating && item.communityRating < criteria.minRating) {
    return false;
  }
  if (!inferEraMatch(item.year, criteria.era)) {
    return false;
  }

  const q = criteria.query.trim().toLowerCase();
  if (!q) return true;

  const tokens = q.split(/\s+/).filter(Boolean);
  const haystack = [
    item.title,
    item.subtitle,
    item.creator,
    String(item.year),
    formatCategoryLabel(item.category),
    item.category,
    item.synopsis,
    ...item.genres,
    ...item.tags,
  ]
    .join(' ')
    .toLowerCase();

  return tokens.every((tok) => haystack.includes(tok));
}

function inferWikiCategory(description = '', title = ''): MediaCategory {
  const text = `${description} ${title}`.toLowerCase();
  if (/\b(video game|action-adventure game|role-playing game|first-person shooter|sandbox game|esports)\b/.test(text)) {
    return 'game';
  }
  if (/\b(film|movie|motion picture|animated feature)\b/.test(text)) {
    return 'movie';
  }
  if (/\b(television series|tv series|sitcom|miniseries|animated series)\b/.test(text)) {
    return 'tv';
  }
  if (/\b(anime)\b/.test(text)) {
    return 'anime';
  }
  if (/\b(manga)\b/.test(text)) {
    return 'manga';
  }
  if (/\b(football club|basketball team|sports club|soccer club|racing team|national team)\b/.test(text)) {
    return 'sports_team';
  }
  if (/\b(footballer|soccer player|basketball player|racing driver|athlete|cricketer|tennis player|boxer)\b/.test(text)) {
    return 'athlete';
  }
  if (/\b(album|studio album|ep|soundtrack)\b/.test(text)) {
    return 'album';
  }
  if (/\b(singer|rapper|musician|band|rock band|songwriter|dj|composer)\b/.test(text)) {
    return 'artist';
  }
  if (/\b(novel|book|non-fiction|memoir|poetry)\b/.test(text)) {
    return 'book';
  }
  if (/\b(fictional character|protagonist|superhero|antagonist)\b/.test(text)) {
    return 'character';
  }
  return 'custom';
}

function stripHtml(html = ''): string {
  return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * Universal Live Internet Search:
 * Fans out across AniList (Anime, Manga, Characters), iTunes (Albums, Songs, Movies),
 * TVMaze (TV Shows), Open Library (Books), and Wikipedia (Games, Sports, People, Everything).
 */
export async function searchUniversalWeb(
  criteria: UniversalSearchCriteria,
  signal?: AbortSignal
): Promise<MediaItem[]> {
  const q = criteria.query.trim();
  const cat = criteria.category ?? 'all';
  if (q.length < 2) return [];

  const cacheKey = `${cat}::${q.toLowerCase()}`;
  let rawPool = searchCache.get(cacheKey);

  if (!rawPool) {
    const collected: MediaItem[] = [];
    const want = (targets: MediaCategory[]) => cat === 'all' || targets.includes(cat);

    const tasks: Promise<void>[] = [];

    // 1. AniList GraphQL: Anime + Manga + Characters in a single request
    if (want(['anime', 'manga', 'character'])) {
      tasks.push(
        fetch('https://graphql.anilist.co', {
          method: 'POST',
          signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: `query ($s: String) {
              anime: Page(page: 1, perPage: 5) {
                media(search: $s, type: ANIME, sort: POPULARITY_DESC) {
                  id title { english romaji native } description(asHtml: false)
                  seasonYear startDate { year } episodes averageScore popularity genres
                  coverImage { extraLarge color } bannerImage
                  studios(isMain: true) { nodes { name } }
                }
              }
              manga: Page(page: 1, perPage: 4) {
                media(search: $s, type: MANGA, sort: POPULARITY_DESC) {
                  id title { english romaji native } description(asHtml: false)
                  startDate { year } chapters averageScore popularity genres
                  coverImage { extraLarge color } bannerImage
                  staff(perPage: 1) { nodes { name { full } } }
                }
              }
              characters: Page(page: 1, perPage: 4) {
                characters(search: $s, sort: FAVOURITES_DESC) {
                  id name { full native } image { large } favourites description
                  media(perPage: 1, sort: POPULARITY_DESC) { nodes { title { english romaji } } }
                }
              }
            }`,
            variables: { s: q },
          }),
        })
          .then((r) => r.json())
          .then((json) => {
            if (want(['anime'])) {
              (json?.data?.anime?.media || []).forEach((a: any) => {
                if (!a?.coverImage?.extraLarge) return;
                collected.push({
                  id: `anime-${a.id}`,
                  title: a.title?.english || a.title?.romaji,
                  subtitle: a.title?.native || 'Anime',
                  category: 'anime',
                  year: a.seasonYear || a.startDate?.year || 2020,
                  creator: a.studios?.nodes?.[0]?.name || 'Anime Studio',
                  synopsis: stripHtml(a.description).slice(0, 380),
                  genres: (a.genres || []).slice(0, 4),
                  tags: ['AniList', 'Live Search'],
                  communityRating: Number(((a.averageScore || 80) / 10).toFixed(1)),
                  ratingCount: a.popularity || 12000,
                  imageUrl: a.coverImage.extraLarge,
                  bannerUrl: a.bannerImage || undefined,
                  accentColor: a.coverImage?.color || '#9D7CFF',
                  secondaryColor: '#191920',
                  metadata: { durationOrLength: a.episodes ? `${a.episodes} Episodes` : 'Series' },
                });
              });
            }
            if (want(['manga'])) {
              (json?.data?.manga?.media || []).forEach((m: any) => {
                if (!m?.coverImage?.extraLarge) return;
                collected.push({
                  id: `manga-${m.id}`,
                  title: m.title?.english || m.title?.romaji,
                  subtitle: m.title?.native || 'Manga',
                  category: 'manga',
                  year: m.startDate?.year || 2010,
                  creator: m.staff?.nodes?.[0]?.name?.full || 'Mangaka',
                  synopsis: stripHtml(m.description).slice(0, 380),
                  genres: (m.genres || []).slice(0, 4),
                  tags: ['Manga', 'Live Search'],
                  communityRating: Number(((m.averageScore || 82) / 10).toFixed(1)),
                  ratingCount: m.popularity || 10000,
                  imageUrl: m.coverImage.extraLarge,
                  bannerUrl: m.bannerImage || undefined,
                  accentColor: m.coverImage?.color || '#FB7185',
                  secondaryColor: '#191920',
                  metadata: { durationOrLength: m.chapters ? `${m.chapters} Chapters` : 'Manga' },
                });
              });
            }
            if (want(['character'])) {
              (json?.data?.characters?.characters || []).forEach((ch: any) => {
                if (!ch?.image?.large) return;
                const origin =
                  ch.media?.nodes?.[0]?.title?.english ||
                  ch.media?.nodes?.[0]?.title?.romaji ||
                  'Character';
                collected.push({
                  id: `char-${ch.id}`,
                  title: ch.name?.full,
                  subtitle: `${origin} • ${ch.name?.native || ''}`,
                  category: 'character',
                  year: 'Character',
                  creator: origin,
                  synopsis: stripHtml(ch.description || `Featured character from ${origin}.`).slice(0, 340),
                  genres: ['Character'],
                  tags: [origin, 'Live Search'],
                  communityRating: 9.0,
                  ratingCount: ch.favourites || 5000,
                  imageUrl: ch.image.large,
                  accentColor: '#A855F7',
                  secondaryColor: '#191920',
                  metadata: { durationOrLength: `${(ch.favourites || 0).toLocaleString()} Favorites` },
                });
              });
            }
          })
          .catch(() => {})
      );
    }

    // 2. iTunes Albums
    if (want(['album'])) {
      tasks.push(
        fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=album&limit=5`,
          { signal }
        )
          .then((r) => r.json())
          .then((json) => {
            (json?.results || []).forEach((alb: any) => {
              if (!alb.artworkUrl100) return;
              collected.push({
                id: `album-${alb.collectionId}`,
                title: alb.collectionName,
                subtitle: alb.artistName,
                category: 'album',
                year: alb.releaseDate ? Number(alb.releaseDate.slice(0, 4)) : 2020,
                creator: alb.artistName,
                synopsis: `${alb.collectionName} by ${alb.artistName} (${alb.trackCount} tracks in ${alb.primaryGenreName}).`,
                genres: [alb.primaryGenreName || 'Music'],
                tags: ['Album', alb.artistName],
                communityRating: 8.8,
                ratingCount: 14000,
                imageUrl: alb.artworkUrl100.replace('100x100bb', '600x600bb'),
                accentColor: '#E8A0BF',
                secondaryColor: '#191920',
                metadata: {
                  durationOrLength: `${alb.trackCount} Tracks`,
                  studioOrLabel: alb.copyright?.slice(0, 50),
                },
              });
            });
          })
          .catch(() => {})
      );
    }

    // 3. iTunes Music Tracks (Songs)
    if (want(['music_track'])) {
      tasks.push(
        fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=5`,
          { signal }
        )
          .then((r) => r.json())
          .then((json) => {
            (json?.results || []).forEach((trk: any) => {
              if (!trk.artworkUrl100 || !trk.trackId) return;
              const mins = trk.trackTimeMillis
                ? `${Math.floor(trk.trackTimeMillis / 60000)}:${String(
                    Math.floor((trk.trackTimeMillis % 60000) / 1000)
                  ).padStart(2, '0')}`
                : 'Track';
              collected.push({
                id: `track-${trk.trackId}`,
                title: trk.trackName,
                subtitle: `${trk.artistName} • ${trk.collectionName || 'Single'}`,
                category: 'music_track',
                year: trk.releaseDate ? Number(trk.releaseDate.slice(0, 4)) : 2020,
                creator: trk.artistName,
                synopsis: `Track "${trk.trackName}" by ${trk.artistName} from ${trk.collectionName || 'Single'}.`,
                genres: [trk.primaryGenreName || 'Music'],
                tags: ['Song', trk.artistName],
                communityRating: 8.7,
                ratingCount: 11000,
                imageUrl: trk.artworkUrl100.replace('100x100bb', '600x600bb'),
                accentColor: '#F472B6',
                secondaryColor: '#191920',
                metadata: { durationOrLength: mins },
              });
            });
          })
          .catch(() => {})
      );
    }

    // 4. iTunes Movies
    if (want(['movie'])) {
      tasks.push(
        fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=movie&limit=5`,
          { signal }
        )
          .then((r) => r.json())
          .then((json) => {
            (json?.results || []).forEach((mov: any) => {
              if (!mov.artworkUrl100 || !mov.trackId) return;
              collected.push({
                id: `movie-it-${mov.trackId}`,
                title: mov.trackName,
                subtitle: mov.artistName || 'Feature Film',
                category: 'movie',
                year: mov.releaseDate ? Number(mov.releaseDate.slice(0, 4)) : 2020,
                creator: mov.artistName || 'Cinema',
                synopsis: mov.longDescription || mov.shortDescription || `${mov.trackName} directed by ${mov.artistName}.`,
                genres: [mov.primaryGenreName || 'Film'],
                tags: ['Movie', 'Live Search'],
                communityRating: 8.7,
                ratingCount: 19000,
                imageUrl: mov.artworkUrl100.replace('100x100bb', '600x600bb'),
                accentColor: '#F59E0B',
                secondaryColor: '#191920',
                metadata: {
                  durationOrLength: mov.trackTimeMillis
                    ? `${Math.round(mov.trackTimeMillis / 60000)} min`
                    : 'Feature Film',
                },
              });
            });
          })
          .catch(() => {})
      );
    }

    // 5. TVMaze TV Shows
    if (want(['tv'])) {
      tasks.push(
        fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(q)}`, { signal })
          .then((r) => r.json())
          .then((arr) => {
            (arr || []).slice(0, 5).forEach((row: any) => {
              const s = row?.show;
              const img = s?.image?.original || s?.image?.medium;
              if (!s || !img) return;
              collected.push({
                id: `tv-${s.id}`,
                title: s.name,
                subtitle: s.network?.name || s.webChannel?.name || 'TV Series',
                category: 'tv',
                year: s.premiered ? Number(s.premiered.slice(0, 4)) : 2020,
                creator: s.network?.name || s.webChannel?.name || 'Television',
                synopsis: stripHtml(s.summary).slice(0, 380),
                genres: (s.genres || []).slice(0, 3),
                tags: ['TV Show', s.status || 'Series'],
                communityRating: Number((s.rating?.average || 8.4).toFixed(1)),
                ratingCount: 16000,
                imageUrl: img,
                accentColor: '#38BDF8',
                secondaryColor: '#191920',
                metadata: {
                  durationOrLength: s.averageRuntime ? `${s.averageRuntime} min / ep` : 'Series',
                },
              });
            });
          })
          .catch(() => {})
      );
    }

    // 6. Open Library Books
    if (want(['book'])) {
      tasks.push(
        fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=6`, { signal })
          .then((r) => r.json())
          .then((json) => {
            (json?.docs || []).forEach((doc: any) => {
              if (!doc.cover_i) return;
              collected.push({
                id: `book-${doc.cover_i}`,
                title: doc.title,
                subtitle: (doc.author_name || []).join(', '),
                category: 'book',
                year: doc.first_publish_year || 2000,
                creator: (doc.author_name || []).join(', ') || 'Author',
                synopsis: `${doc.title} by ${(doc.author_name || []).join(', ')}, first published in ${doc.first_publish_year || 'print'}.`,
                genres: (doc.subject || ['Book']).slice(0, 3),
                tags: ['Book', 'Open Library'],
                communityRating: 8.6,
                ratingCount: 11000,
                imageUrl: `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`,
                accentColor: '#D97706',
                secondaryColor: '#191920',
                metadata: {
                  durationOrLength: doc.number_of_pages_median
                    ? `${doc.number_of_pages_median} Pages`
                    : 'Book',
                },
              });
            });
          })
          .catch(() => {})
      );
    }

    // 7. Wikipedia Universal Knowledge Search (Games, Movies, Athletes, Sports Teams, Artists, Any Topic)
    if (want(['game', 'movie', 'sports_team', 'athlete', 'artist', 'custom', 'book', 'tv'])) {
      const scopedQuery =
        cat === 'game'
          ? `${q} video game`
          : cat === 'sports_team'
          ? `${q} club team`
          : cat === 'athlete'
          ? `${q} athlete player`
          : cat === 'artist'
          ? `${q} musician band`
          : q;

      tasks.push(
        fetch(
          `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
            scopedQuery
          )}&gsrlimit=8&prop=pageimages|extracts|description&piprop=thumbnail&pithumbsize=600&exintro=1&explaintext=1&exsentences=3&format=json&origin=*`,
          { signal }
        )
          .then((r) => r.json())
          .then((json) => {
            const pages = Object.values(json?.query?.pages || {}) as any[];
            pages.sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
            pages.forEach((p) => {
              if (!p?.title) return;
              const inferred = inferWikiCategory(p.description, p.title);
              const finalCategory = cat !== 'all' ? cat : inferred;
              collected.push({
                id: `wiki-${p.pageid}`,
                title: p.title,
                subtitle: p.description || 'Universal Knowledge Entry',
                category: finalCategory,
                year: 'Featured',
                creator: p.description || 'Wikipedia',
                synopsis: (p.extract || p.description || '').slice(0, 420),
                genres: [formatCategoryLabel(finalCategory)],
                tags: ['Wikipedia', 'Universal Search'],
                communityRating: 8.8,
                ratingCount: 15000,
                imageUrl: p.thumbnail?.source || undefined,
                accentColor: '#9D7CFF',
                secondaryColor: '#191920',
                metadata: { studioOrLabel: 'Universal Web Catalog' },
              });
            });
          })
          .catch(() => {})
      );
    }

    await Promise.all(tasks);

    // Deduplicate by normalized title+category
    const seen = new Set<string>();
    rawPool = collected.filter((item) => {
      const key = `${item.title.toLowerCase()}::${item.category}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    searchCache.set(cacheKey, rawPool);
  }

  return rawPool.filter((item) => {
    if (cat !== 'all' && item.category !== cat) return false;
    if (criteria.minRating && item.communityRating < criteria.minRating) return false;
    if (!inferEraMatch(item.year, criteria.era)) return false;
    return true;
  });
}

// Keep backward compatibility alias
export async function searchLiveCatalog(query: string): Promise<MediaItem[]> {
  return searchUniversalWeb({ query });
}

/**
 * Resolves a live-discovered media item by its prefixed ID (e.g. anime-123, tv-456, wiki-789, album-101)
 * so deep links and page refreshes work seamlessly even for items outside the initial 131-item catalog.
 */
export async function resolveMediaById(id: string): Promise<MediaItem | null> {
  try {
    if (id.startsWith('anime-') || id.startsWith('manga-')) {
      const isManga = id.startsWith('manga-');
      const numId = Number(id.replace(/^(anime|manga)-/, ''));
      if (!numId) return null;
      const res = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `query ($id: Int, $type: MediaType) {
            Media(id: $id, type: $type) {
              id title { english romaji native } description(asHtml: false)
              seasonYear startDate { year } episodes chapters averageScore popularity genres
              coverImage { extraLarge color } bannerImage
              studios(isMain: true) { nodes { name } }
              staff(perPage: 1) { nodes { name { full } } }
            }
          }`,
          variables: { id: numId, type: isManga ? 'MANGA' : 'ANIME' },
        }),
      });
      const json = await res.json();
      const m = json?.data?.Media;
      if (!m) return null;
      return {
        id,
        title: m.title?.english || m.title?.romaji,
        subtitle: m.title?.native || '',
        category: isManga ? 'manga' : 'anime',
        year: m.seasonYear || m.startDate?.year || 2020,
        creator: isManga
          ? m.staff?.nodes?.[0]?.name?.full || 'Mangaka'
          : m.studios?.nodes?.[0]?.name || 'Anime Studio',
        synopsis: stripHtml(m.description),
        genres: (m.genres || []).slice(0, 4),
        tags: ['AniList'],
        communityRating: Number(((m.averageScore || 80) / 10).toFixed(1)),
        ratingCount: m.popularity || 10000,
        imageUrl: m.coverImage?.extraLarge,
        bannerUrl: m.bannerImage || undefined,
        accentColor: m.coverImage?.color || '#9D7CFF',
        secondaryColor: '#191920',
        metadata: {
          durationOrLength: isManga
            ? m.chapters
              ? `${m.chapters} Chapters`
              : 'Manga'
            : m.episodes
            ? `${m.episodes} Episodes`
            : 'Series',
        },
      };
    }

    if (id.startsWith('tv-')) {
      const numId = id.replace('tv-', '');
      const res = await fetch(`https://api.tvmaze.com/shows/${numId}`);
      if (!res.ok) return null;
      const s = await res.json();
      return {
        id,
        title: s.name,
        subtitle: s.network?.name || s.webChannel?.name || 'TV Series',
        category: 'tv',
        year: s.premiered ? Number(s.premiered.slice(0, 4)) : 2020,
        creator: s.network?.name || s.webChannel?.name || 'Television',
        synopsis: stripHtml(s.summary),
        genres: (s.genres || []).slice(0, 4),
        tags: ['TV Show'],
        communityRating: Number((s.rating?.average || 8.4).toFixed(1)),
        ratingCount: 16000,
        imageUrl: s.image?.original || s.image?.medium,
        accentColor: '#38BDF8',
        secondaryColor: '#191920',
      };
    }

    if (id.startsWith('album-')) {
      const numId = id.replace('album-', '');
      const res = await fetch(`https://itunes.apple.com/lookup?id=${numId}&entity=song&limit=15`);
      if (!res.ok) return null;
      const json = await res.json();
      const alb = (json?.results || []).find((r: any) => r.wrapperType === 'collection');
      if (!alb) return null;
      const tracks = (json?.results || [])
        .filter((r: any) => r.wrapperType === 'track')
        .map((t: any) => t.trackName);
      return {
        id,
        title: alb.collectionName,
        subtitle: alb.artistName,
        category: 'album',
        year: alb.releaseDate ? Number(alb.releaseDate.slice(0, 4)) : 2020,
        creator: alb.artistName,
        synopsis: `${alb.collectionName} by ${alb.artistName} (${alb.trackCount} tracks).`,
        genres: [alb.primaryGenreName || 'Music'],
        tags: ['Album'],
        communityRating: 8.8,
        ratingCount: 14000,
        imageUrl: alb.artworkUrl100?.replace('100x100bb', '600x600bb'),
        accentColor: '#E8A0BF',
        secondaryColor: '#191920',
        metadata: { durationOrLength: `${alb.trackCount} Tracks`, tracks },
      };
    }

    if (id.startsWith('wiki-') && /^wiki-\d+$/.test(id)) {
      const pageId = id.replace('wiki-', '');
      const res = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&pageids=${pageId}&prop=pageimages|extracts|description&piprop=thumbnail&pithumbsize=600&exintro=1&explaintext=1&format=json&origin=*`
      );
      if (!res.ok) return null;
      const json = await res.json();
      const p = json?.query?.pages?.[pageId];
      if (!p?.title) return null;
      const cat = inferWikiCategory(p.description, p.title);
      return {
        id,
        title: p.title,
        subtitle: p.description || 'Universal Knowledge Entry',
        category: cat,
        year: 'Featured',
        creator: p.description || 'Wikipedia',
        synopsis: p.extract || p.description || '',
        genres: [formatCategoryLabel(cat)],
        tags: ['Wikipedia'],
        communityRating: 8.8,
        ratingCount: 15000,
        imageUrl: p.thumbnail?.source,
        accentColor: '#9D7CFF',
        secondaryColor: '#191920',
      };
    }
  } catch {
    return null;
  }
  return null;
}
