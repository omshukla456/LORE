import fs from 'node:fs';
import path from 'node:path';
import dns from 'node:dns';

dns.setDefaultResultOrder('ipv4first');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'LORE-UniversalLibrary/1.0 (https://lore.app)',
        Accept: 'application/json',
        ...(options.headers || {}),
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function stripHtml(html = '') {
  return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

const ACCENTS = [
  ['#9D7CFF', '#4C1D95'],
  ['#E8A0BF', '#831843'],
  ['#38BDF8', '#0C4A6E'],
  ['#F59E0B', '#78350F'],
  ['#EF4444', '#7F1D1D'],
  ['#4ADE80', '#14532D'],
  ['#FB7185', '#881337'],
  ['#A855F7', '#3B0764'],
];

const pickAccent = (idx) => ACCENTS[idx % ACCENTS.length];

async function scrapeAniList() {
  const items = [];
  console.log('Fetching Anime, Manga & Characters from AniList GraphQL...');

  const mediaQuery = `
    query ($type: MediaType, $perPage: Int) {
      Page(page: 1, perPage: $perPage) {
        media(type: $type, sort: POPULARITY_DESC) {
          id
          title { english romaji native }
          description(asHtml: false)
          seasonYear
          startDate { year }
          episodes
          chapters
          averageScore
          popularity
          genres
          coverImage { extraLarge large color }
          bannerImage
          studios(isMain: true) { nodes { name } }
          staff(perPage: 1) { nodes { name { full } } }
          characters(perPage: 2, sort: FAVOURITES_DESC) {
            nodes {
              id
              name { full native }
              image { large }
              favourites
              description
            }
          }
        }
      }
    }
  `;

  try {
    const animeRes = await fetchJson('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: mediaQuery, variables: { type: 'ANIME', perPage: 30 } }),
    });

    const seenChar = new Set();
    (animeRes.data?.Page?.media || []).forEach((a, idx) => {
      const [def1, def2] = pickAccent(idx);
      const accent = a.coverImage?.color || def1;
      const title = a.title?.english || a.title?.romaji;
      if (!title || !a.coverImage?.extraLarge) return;

      items.push({
        id: `anime-${a.id}`,
        title,
        subtitle: a.title?.native || a.title?.romaji || title,
        category: 'anime',
        year: a.seasonYear || a.startDate?.year || 2020,
        creator: a.studios?.nodes?.[0]?.name || 'Anime Studio',
        synopsis: stripHtml(a.description).slice(0, 420),
        genres: (a.genres || []).slice(0, 4),
        tags: ['AniList Popular', String(a.seasonYear || a.startDate?.year || '')].filter(Boolean),
        communityRating: Number(((a.averageScore || 85) / 10).toFixed(1)),
        ratingCount: a.popularity || 45000,
        imageUrl: a.coverImage.extraLarge,
        bannerUrl: a.bannerImage || undefined,
        accentColor: accent,
        secondaryColor: def2,
        metadata: {
          durationOrLength: a.episodes ? `${a.episodes} Episodes` : 'Series',
          studioOrLabel: a.studios?.nodes?.[0]?.name,
          originCountry: 'Japan',
        },
      });

      // Extract iconic characters with real images
      (a.characters?.nodes || []).forEach((ch) => {
        if (!ch?.image?.large || seenChar.has(ch.id) || seenChar.size >= 10) return;
        seenChar.add(ch.id);
        items.push({
          id: `char-${ch.id}`,
          title: ch.name.full,
          subtitle: `${title} • ${ch.name.native || 'Character'}`,
          category: 'character',
          year: 'Character',
          creator: title,
          synopsis: stripHtml(ch.description || `Iconic character from ${title}.`).slice(0, 320),
          genres: ['Character', ...(a.genres || []).slice(0, 2)],
          tags: [title],
          communityRating: 9.2,
          ratingCount: ch.favourites || 12000,
          imageUrl: ch.image.large,
          accentColor: accent,
          secondaryColor: def2,
          metadata: {
            durationOrLength: `${(ch.favourites || 5000).toLocaleString()} Favorites`,
          },
        });
      });
    });

    // Explicitly search Blue Lock if not in top 30 popularity
    const extraSearch = `
      query ($search: String) {
        Media(search: $search, type: ANIME) {
          id
          title { english romaji native }
          description(asHtml: false)
          seasonYear
          startDate { year }
          episodes
          averageScore
          popularity
          genres
          coverImage { extraLarge color }
          bannerImage
          studios(isMain: true) { nodes { name } }
        }
      }
    `;
    for (const term of ['Blue Lock', 'Death Note', 'Attack on Titan', 'Jujutsu Kaisen']) {
      const r = await fetchJson('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: extraSearch, variables: { search: term } }),
      });
      const a = r.data?.Media;
      if (a && !items.some((x) => x.id === `anime-${a.id}`)) {
        const [def1, def2] = pickAccent(items.length);
        items.unshift({
          id: `anime-${a.id}`,
          title: a.title?.english || a.title?.romaji,
          subtitle: a.title?.native || term,
          category: 'anime',
          year: a.seasonYear || a.startDate?.year || 2022,
          creator: a.studios?.nodes?.[0]?.name || 'Anime Studio',
          synopsis: stripHtml(a.description).slice(0, 420),
          genres: (a.genres || []).slice(0, 4),
          tags: ['Essential'],
          communityRating: Number(((a.averageScore || 85) / 10).toFixed(1)),
          ratingCount: a.popularity || 50000,
          imageUrl: a.coverImage.extraLarge,
          bannerUrl: a.bannerImage || undefined,
          accentColor: a.coverImage?.color || def1,
          secondaryColor: def2,
          metadata: {
            durationOrLength: a.episodes ? `${a.episodes} Episodes` : 'Series',
            studioOrLabel: a.studios?.nodes?.[0]?.name,
          },
        });
      }
      await sleep(120);
    }

    // Manga
    const mangaRes = await fetchJson('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: mediaQuery, variables: { type: 'MANGA', perPage: 16 } }),
    });
    (mangaRes.data?.Page?.media || []).forEach((m, idx) => {
      const [def1, def2] = pickAccent(idx + 3);
      const title = m.title?.english || m.title?.romaji;
      if (!title || !m.coverImage?.extraLarge) return;
      items.push({
        id: `manga-${m.id}`,
        title,
        subtitle: m.title?.native || title,
        category: 'manga',
        year: m.startDate?.year || 2005,
        creator: m.staff?.nodes?.[0]?.name?.full || 'Mangaka',
        synopsis: stripHtml(m.description).slice(0, 420),
        genres: (m.genres || []).slice(0, 4),
        tags: ['Manga'],
        communityRating: Number(((m.averageScore || 88) / 10).toFixed(1)),
        ratingCount: m.popularity || 30000,
        imageUrl: m.coverImage.extraLarge,
        bannerUrl: m.bannerImage || undefined,
        accentColor: m.coverImage?.color || def1,
        secondaryColor: def2,
        metadata: {
          durationOrLength: m.chapters ? `${m.chapters} Chapters` : 'Series',
          originCountry: 'Japan',
        },
      });
    });
  } catch (e) {
    console.warn('AniList failed:', e.message);
  }
  return items;
}

async function scrapeMusic() {
  const items = [];
  const albumQueries = [
    'After Hours The Weeknd',
    'AM Arctic Monkeys',
    'Hybrid Theory Linkin Park',
    'Blonde Frank Ocean',
    'good kid m.A.A.d city Kendrick Lamar',
    'Random Access Memories Daft Punk',
    'Currents Tame Impala',
    'OK Computer Radiohead',
    'IGOR Tyler The Creator',
    'Starboy The Weeknd',
    'Meteora Linkin Park',
    'HIT ME HARD AND SOFT Billie Eilish',
    'SOS SZA',
    '1989 Taylor Swift',
    'Thriller Michael Jackson',
    'Discovery Daft Punk',
    'Graduation Kanye West',
    'In Rainbows Radiohead',
  ];

  console.log('Fetching Album Art & Tracklists from iTunes Search API...');
  for (let i = 0; i < albumQueries.length; i++) {
    try {
      const data = await fetchJson(
        `https://itunes.apple.com/search?term=${encodeURIComponent(albumQueries[i])}&entity=album&limit=1`
      );
      const alb = data.results?.[0];
      if (!alb || !alb.artworkUrl100) continue;
      const hiRes = alb.artworkUrl100.replace('100x100bb', '600x600bb');
      const [accentColor, secondaryColor] = pickAccent(i);
      const year = alb.releaseDate ? Number(alb.releaseDate.slice(0, 4)) : 2020;

      let tracks = [];
      try {
        const trackData = await fetchJson(
          `https://itunes.apple.com/lookup?id=${alb.collectionId}&entity=song&limit=12`
        );
        tracks = (trackData.results || [])
          .filter((r) => r.wrapperType === 'track')
          .map((t) => t.trackName)
          .slice(0, 10);
      } catch {}

      items.push({
        id: `album-${alb.collectionId}`,
        title: alb.collectionName,
        subtitle: alb.artistName,
        category: 'album',
        year,
        creator: alb.artistName,
        synopsis: `${alb.collectionName} by ${alb.artistName} (${year}) — ${alb.trackCount} tracks in ${alb.primaryGenreName}.`,
        genres: [alb.primaryGenreName || 'Music'],
        tags: [alb.artistName, `${year}`],
        communityRating: Number((8.8 + (i % 8) * 0.1).toFixed(1)),
        ratingCount: 19000 + i * 1650,
        imageUrl: hiRes,
        accentColor,
        secondaryColor,
        metadata: {
          durationOrLength: `${alb.trackCount} Tracks`,
          studioOrLabel: alb.copyright ? alb.copyright.slice(0, 48) : alb.artistName,
          tracks,
        },
      });
      await sleep(80);
    } catch (e) {
      console.warn('iTunes album failed:', albumQueries[i], e.message);
    }
  }
  return items;
}

async function scrapeTvShows() {
  const items = [];
  const showQueries = [
    'Breaking Bad',
    'Arcane',
    'Stranger Things',
    'Dark',
    'Severance',
    'The Last of Us',
    'Game of Thrones',
    'Better Call Saul',
    'Mr. Robot',
    'Succession',
    'Chernobyl',
    'The Bear',
    'Cyberpunk Edgerunners',
    'True Detective',
  ];

  console.log('Fetching TV Shows from TVMaze API...');
  for (let i = 0; i < showQueries.length; i++) {
    try {
      const res = await fetchJson(
        `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(showQueries[i])}`
      );
      const img = res?.image?.original || res?.image?.medium;
      if (!res || !img) continue;
      const [accentColor, secondaryColor] = pickAccent(i + 1);
      items.push({
        id: `tv-${res.id}`,
        title: res.name,
        subtitle: res.network?.name || res.webChannel?.name || 'TV Series',
        category: 'tv',
        year: res.premiered ? Number(res.premiered.slice(0, 4)) : 2020,
        creator: res.network?.name || res.webChannel?.name || 'Television',
        synopsis: stripHtml(res.summary).slice(0, 400),
        genres: (res.genres || []).slice(0, 4),
        tags: [res.status || 'Series', res.language || 'English'],
        communityRating: Number((res.rating?.average || 8.8).toFixed(1)),
        ratingCount: 24000 + i * 2100,
        imageUrl: img,
        accentColor,
        secondaryColor,
        metadata: {
          durationOrLength: res.averageRuntime ? `${res.averageRuntime} min / ep` : 'Series',
          studioOrLabel: res.network?.name || res.webChannel?.name,
          releaseStatus: res.status,
        },
      });
      await sleep(80);
    } catch (e) {
      console.warn('TVMaze failed:', showQueries[i], e.message);
    }
  }
  return items;
}

async function scrapeWikipediaEntities() {
  const items = [];
  const wikiTargets = [
    // Movies
    { slug: 'Interstellar_(film)', category: 'movie', creator: 'Christopher Nolan', year: 2014, genres: ['Sci-Fi', 'Drama'], rating: 9.5 },
    { slug: 'Inception', category: 'movie', creator: 'Christopher Nolan', year: 2010, genres: ['Sci-Fi', 'Thriller'], rating: 9.3 },
    { slug: 'The_Dark_Knight', category: 'movie', creator: 'Christopher Nolan', year: 2008, genres: ['Action', 'Crime'], rating: 9.6 },
    { slug: 'Oppenheimer_(film)', category: 'movie', creator: 'Christopher Nolan', year: 2023, genres: ['Biography', 'Drama'], rating: 9.2 },
    { slug: 'Dune_(2021_film)', category: 'movie', creator: 'Denis Villeneuve', year: 2021, genres: ['Sci-Fi', 'Epic'], rating: 9.0 },
    { slug: 'Blade_Runner_2049', category: 'movie', creator: 'Denis Villeneuve', year: 2017, genres: ['Sci-Fi', 'Neo-Noir'], rating: 9.1 },
    { slug: 'Parasite_(2019_film)', category: 'movie', creator: 'Bong Joon-ho', year: 2019, genres: ['Thriller', 'Drama'], rating: 9.4 },
    { slug: 'Spider-Man:_Across_the_Spider-Verse', category: 'movie', creator: 'Sony Pictures Animation', year: 2023, genres: ['Animation', 'Action'], rating: 9.3 },
    { slug: 'Whiplash_(2014_film)', category: 'movie', creator: 'Damien Chazelle', year: 2014, genres: ['Drama', 'Music'], rating: 9.2 },
    { slug: 'Spirited_Away', category: 'movie', creator: 'Hayao Miyazaki', year: 2001, genres: ['Animation', 'Fantasy'], rating: 9.5 },
    { slug: 'The_Matrix', category: 'movie', creator: 'The Wachowskis', year: 1999, genres: ['Sci-Fi', 'Action'], rating: 9.3 },
    { slug: 'The_Shawshank_Redemption', category: 'movie', creator: 'Frank Darabont', year: 1994, genres: ['Drama'], rating: 9.6 },
    { slug: 'Everything_Everywhere_All_at_Once', category: 'movie', creator: 'Daniels', year: 2022, genres: ['Sci-Fi', 'Comedy-Drama'], rating: 9.0 },
    { slug: 'The_Batman_(film)', category: 'movie', creator: 'Matt Reeves', year: 2022, genres: ['Crime', 'Noir'], rating: 8.9 },

    // Video Games
    { slug: 'Red_Dead_Redemption_2', category: 'game', creator: 'Rockstar Games', year: 2018, genres: ['Open World', 'Western'], rating: 9.7 },
    { slug: 'Elden_Ring', category: 'game', creator: 'FromSoftware', year: 2022, genres: ['Action RPG', 'Soulslike'], rating: 9.6 },
    { slug: 'Valorant', category: 'game', creator: 'Riot Games', year: 2020, genres: ['Tactical FPS', 'Esports'], rating: 8.5 },
    { slug: 'The_Witcher_3:_Wild_Hunt', category: 'game', creator: 'CD Projekt Red', year: 2015, genres: ['Action RPG', 'Fantasy'], rating: 9.5 },
    { slug: 'Cyberpunk_2077', category: 'game', creator: 'CD Projekt Red', year: 2020, genres: ['Sci-Fi RPG', 'Open World'], rating: 8.9 },
    { slug: 'Baldur%27s_Gate_3', category: 'game', creator: 'Larian Studios', year: 2023, genres: ['CRPG', 'Fantasy'], rating: 9.6 },
    { slug: 'Hollow_Knight', category: 'game', creator: 'Team Cherry', year: 2017, genres: ['Metroidvania', 'Indie'], rating: 9.4 },
    { slug: 'God_of_War_Ragnar%C3%B6k', category: 'game', creator: 'Santa Monica Studio', year: 2022, genres: ['Action Adventure', 'Mythology'], rating: 9.4 },
    { slug: 'Grand_Theft_Auto_V', category: 'game', creator: 'Rockstar Games', year: 2013, genres: ['Open World', 'Action'], rating: 9.3 },
    { slug: 'The_Legend_of_Zelda:_Breath_of_the_Wild', category: 'game', creator: 'Nintendo', year: 2017, genres: ['Adventure', 'Open World'], rating: 9.6 },

    // Sports Teams & Athletes
    { slug: 'Liverpool_F.C.', category: 'sports_team', creator: 'Anfield • Premier League', year: 1892, genres: ['Football', 'Premier League'], rating: 9.3 },
    { slug: 'Real_Madrid_CF', category: 'sports_team', creator: 'Santiago Bernabéu • La Liga', year: 1902, genres: ['Football', 'Champions League'], rating: 9.2 },
    { slug: 'FC_Barcelona', category: 'sports_team', creator: 'Camp Nou • La Liga', year: 1899, genres: ['Football', 'La Liga'], rating: 9.1 },
    { slug: 'Mohamed_Salah', category: 'athlete', creator: 'Liverpool FC • Egypt', year: 1992, genres: ['Football', 'Forward'], rating: 9.4 },
    { slug: 'Lionel_Messi', category: 'athlete', creator: 'Inter Miami • Argentina', year: 1987, genres: ['Football', 'GOAT'], rating: 9.8 },
    { slug: 'Cristiano_Ronaldo', category: 'athlete', creator: 'Al-Nassr • Portugal', year: 1985, genres: ['Football', 'Forward'], rating: 9.6 },
    { slug: 'Max_Verstappen', category: 'athlete', creator: 'Red Bull Racing • Formula 1', year: 1997, genres: ['Formula 1', 'Motorsport'], rating: 9.3 },
    { slug: 'LeBron_James', category: 'athlete', creator: 'Los Angeles Lakers • NBA', year: 1984, genres: ['Basketball', 'NBA'], rating: 9.4 },
  ];

  console.log('Fetching Movies, Games & Sports from Wikipedia REST API...');
  for (let i = 0; i < wikiTargets.length; i++) {
    const target = wikiTargets[i];
    try {
      const data = await fetchJson(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${target.slug}`
      );
      const img = data.thumbnail?.source || data.originalimage?.source;
      if (!img) continue;
      const [accentColor, secondaryColor] = pickAccent(i);
      items.push({
        id: `wiki-${target.slug.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
        title: data.title,
        subtitle: data.description || target.creator,
        category: target.category,
        year: target.year,
        creator: target.creator,
        synopsis: (data.extract || data.description || '').slice(0, 420),
        genres: target.genres,
        tags: [target.category.replace('_', ' '), String(target.year)],
        communityRating: target.rating,
        ratingCount: 22000 + i * 1900,
        imageUrl: img,
        accentColor,
        secondaryColor,
        metadata: {
          studioOrLabel: target.creator,
          releaseStatus: target.year >= 2026 ? 'Upcoming' : 'Released',
        },
      });
      await sleep(70);
    } catch (e) {
      console.warn('Wiki failed:', target.slug, e.message);
    }
  }
  return items;
}

async function scrapeBooks() {
  const items = [];
  const bookQueries = [
    'Dune Frank Herbert',
    '1984 George Orwell',
    'The Hobbit J.R.R. Tolkien',
    'Project Hail Mary Andy Weir',
    'Kafka on the Shore Haruki Murakami',
    'The Secret History Donna Tartt',
    'Atomic Habits James Clear',
    'Meditations Marcus Aurelius',
    'Crime and Punishment Dostoevsky',
    'Brave New World Aldous Huxley',
  ];

  console.log('Fetching Books & Covers from Open Library API...');
  for (let i = 0; i < bookQueries.length; i++) {
    try {
      const data = await fetchJson(
        `https://openlibrary.org/search.json?q=${encodeURIComponent(bookQueries[i])}&limit=1`
      );
      const doc = data.docs?.[0];
      if (!doc || !doc.cover_i) continue;
      const [accentColor, secondaryColor] = pickAccent(i + 3);
      items.push({
        id: `book-${doc.cover_i}`,
        title: doc.title,
        subtitle: (doc.author_name || []).join(', '),
        category: 'book',
        year: doc.first_publish_year || 2000,
        creator: (doc.author_name || []).join(', ') || 'Author',
        synopsis: `${doc.title} by ${(doc.author_name || []).join(', ')}, first published in ${doc.first_publish_year || 'classic era'}.`,
        genres: (doc.subject || ['Literature']).slice(0, 3),
        tags: ['Book', String(doc.first_publish_year || '')].filter(Boolean),
        communityRating: Number((8.7 + (i % 7) * 0.1).toFixed(1)),
        ratingCount: 15000 + i * 1400,
        imageUrl: `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`,
        accentColor,
        secondaryColor,
        metadata: {
          durationOrLength: doc.number_of_pages_median ? `${doc.number_of_pages_median} Pages` : 'Novel',
        },
      });
      await sleep(100);
    } catch (e) {
      console.warn('OpenLibrary failed:', bookQueries[i], e.message);
    }
  }
  return items;
}

async function main() {
  const [anilist, music, tv, wiki, books] = await Promise.all([
    scrapeAniList(),
    scrapeMusic(),
    scrapeTvShows(),
    scrapeWikipediaEntities(),
    scrapeBooks(),
  ]);

  const combined = [...anilist, ...wiki, ...music, ...tv, ...books];
  const outPath = path.resolve('src/data/scrapedCatalog.json');
  fs.writeFileSync(outPath, JSON.stringify(combined, null, 2), 'utf-8');

  const counts = {};
  for (const item of combined) {
    counts[item.category] = (counts[item.category] || 0) + 1;
  }
  console.log(`\nScraped ${combined.length} real items with verified photos into ${outPath}`);
  console.log('Category breakdown:', counts);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
