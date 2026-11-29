import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { isValidVideoId, parseYouTubeInputBatch } from './src/utils/youtubeParser.ts';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const CURATOR_CONFIG_PATH = path.join(DATA_DIR, 'curator-config.json');

interface ServerTrack {
  id: string;
  videoId: string;
  sourceUrl: string;
  title: string;
  artist: string;
  thumbnailUrl: string;
  durationSeconds?: number;
  availability: 'available' | 'restricted' | 'unavailable';
  availabilityReason?: string;
  playlistId?: string;
  addedAt: number;
}

interface CuratorConfigFile {
  playlistInput: string;
  updatedAt: number;
}

interface CachedPlaylist {
  key: string;
  expiresAt: number;
  tracks: ServerTrack[];
  activePlaylistId: string | null;
  warning?: string;
}

let playlistCache: CachedPlaylist | null = null;

function readCuratorConfig(): CuratorConfigFile | null {
  try {
    if (!fs.existsSync(CURATOR_CONFIG_PATH)) return null;
    const raw = fs.readFileSync(CURATOR_CONFIG_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<CuratorConfigFile>;
    if (typeof parsed.playlistInput === 'string' && parsed.playlistInput.trim()) {
      return {
        playlistInput: parsed.playlistInput.trim(),
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function getEffectivePlaylistInput(): string {
  const envPlaylist = (process.env.CURATED_PLAYLIST_URL || '').trim();
  if (envPlaylist) return envPlaylist;
  const saved = readCuratorConfig();
  return saved?.playlistInput || '';
}

function parseIso8601Duration(iso: string): number | undefined {
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return undefined;
  return Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
}

async function fetchOEmbedServer(videoId: string, playlistId?: string): Promise<ServerTrack> {
  const fallback: ServerTrack = {
    id: `curated-${videoId}`,
    videoId,
    sourceUrl: `https://www.youtube.com/watch?v=${videoId}`,
    title: `Track (${videoId})`,
    artist: 'yashuK Selection',
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    availability: 'available',
    playlistId,
    addedAt: Date.now(),
  };

  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      `https://www.youtube.com/watch?v=${videoId}`,
    )}&format=json`;
    const res = await fetch(oembedUrl);
    if (res.status === 401 || res.status === 403) {
      return {
        ...fallback,
        availability: 'restricted',
        availabilityReason: 'Embedding restricted by uploader',
      };
    }
    if (res.status === 404) {
      return {
        ...fallback,
        availability: 'unavailable',
        availabilityReason: 'Video not found or private',
      };
    }
    if (!res.ok) return fallback;

    const data = (await res.json()) as {
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
    };
    return {
      ...fallback,
      title: data.title?.trim() || fallback.title,
      artist: data.author_name?.trim() || fallback.artist,
      thumbnailUrl: data.thumbnail_url?.startsWith('https://')
        ? data.thumbnail_url
        : fallback.thumbnailUrl,
    };
  } catch {
    return fallback;
  }
}

async function fetchPlaylistViaServerKey(
  playlistId: string,
  apiKey: string,
  maxPages = 50,
): Promise<{ tracks: ServerTrack[]; error?: string }> {
  const tracks: ServerTrack[] = [];
  let pageToken = '';

  try {
    for (let page = 0; page < maxPages; page += 1) {
      const params = new URLSearchParams({
        part: 'snippet,status',
        maxResults: '50',
        playlistId,
        key: apiKey,
      });
      if (pageToken) params.set('pageToken', pageToken);

      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/playlistItems?${params.toString()}`,
      );
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const msg =
          (body as { error?: { message?: string } } | null)?.error?.message ||
          `YouTube Data API error (${res.status})`;
        return { tracks, error: msg };
      }

      const data = (await res.json()) as {
        nextPageToken?: string;
        items?: Array<{
          snippet?: {
            title?: string;
            videoOwnerChannelTitle?: string;
            channelTitle?: string;
            resourceId?: { videoId?: string };
            thumbnails?: {
              high?: { url?: string };
              medium?: { url?: string };
              default?: { url?: string };
            };
          };
          status?: { privacyStatus?: string };
        }>;
      };

      const pageVideoIds: string[] = [];
      const pageTracks: ServerTrack[] = [];
      for (const item of data.items || []) {
        const videoId = item.snippet?.resourceId?.videoId;
        if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) continue;

        const privacy = item.status?.privacyStatus;
        const isPrivate = privacy === 'private' || item.snippet?.title === 'Private video';
        const isDeleted = item.snippet?.title === 'Deleted video';

        pageVideoIds.push(videoId);
        pageTracks.push({
          id: `curated-${playlistId}-${videoId}-${tracks.length + pageTracks.length}`,
          videoId,
          sourceUrl: `https://www.youtube.com/watch?v=${videoId}&list=${playlistId}`,
          title: item.snippet?.title || `Track ${videoId}`,
          artist:
            item.snippet?.videoOwnerChannelTitle ||
            item.snippet?.channelTitle ||
            'YouTube',
          thumbnailUrl:
            item.snippet?.thumbnails?.high?.url ||
            item.snippet?.thumbnails?.medium?.url ||
            item.snippet?.thumbnails?.default?.url ||
            `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          availability: isPrivate || isDeleted ? 'unavailable' : 'available',
          availabilityReason: isPrivate
            ? 'Private video'
            : isDeleted
              ? 'Deleted video'
              : undefined,
          playlistId,
          addedAt: Date.now(),
        });
      }

      if (pageVideoIds.length > 0) {
        const vidParams = new URLSearchParams({
          part: 'contentDetails,status',
          id: pageVideoIds.join(','),
          key: apiKey,
        });
        const vidRes = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?${vidParams.toString()}`,
        );
        if (vidRes.ok) {
          const vidData = (await vidRes.json()) as {
            items?: Array<{
              id: string;
              contentDetails?: { duration?: string };
              status?: { embeddable?: boolean };
            }>;
          };
          const detailsMap = new Map<string, { duration?: number; embeddable?: boolean }>();
          for (const v of vidData.items || []) {
            detailsMap.set(v.id, {
              duration: v.contentDetails?.duration
                ? parseIso8601Duration(v.contentDetails.duration)
                : undefined,
              embeddable: v.status?.embeddable,
            });
          }
          for (const t of pageTracks) {
            const det = detailsMap.get(t.videoId);
            if (det) {
              if (det.duration !== undefined) t.durationSeconds = det.duration;
              if (det.embeddable === false) {
                t.availability = 'restricted';
                t.availabilityReason = 'Embedding disabled by uploader';
              }
            }
          }
        }
      }

      tracks.push(...pageTracks);

      if (!data.nextPageToken) break;
      pageToken = data.nextPageToken;
    }
    return { tracks };
  } catch (err) {
    return {
      tracks,
      error: err instanceof Error ? err.message : 'Network error querying YouTube Data API.',
    };
  }
}

async function resolveCuratedPlaylist(forceRefresh = false): Promise<{
  tracks: ServerTrack[];
  activePlaylistId: string | null;
  hasCuratedPlaylist: boolean;
  warning?: string;
}> {
  const rawInput = getEffectivePlaylistInput();
  if (!rawInput) {
    return { tracks: [], activePlaylistId: null, hasCuratedPlaylist: false };
  }

  const apiKey = (process.env.YOUTUBE_API_KEY || '').trim();
  const cacheKey = `${rawInput}::${apiKey ? 'key' : 'nokey'}`;

  if (!forceRefresh && playlistCache && playlistCache.key === cacheKey && playlistCache.expiresAt > Date.now()) {
    return {
      tracks: playlistCache.tracks,
      activePlaylistId: playlistCache.activePlaylistId,
      hasCuratedPlaylist: true,
      warning: playlistCache.warning,
    };
  }

  const parsed = parseYouTubeInputBatch(rawInput);
  const tracks: ServerTrack[] = [];
  let activePlaylistId: string | null = null;
  let warning: string | undefined;

  for (const item of parsed.items) {
    if (item.kind === 'playlist') {
      activePlaylistId = item.playlistId;
      if (apiKey) {
        const res = await fetchPlaylistViaServerKey(item.playlistId, apiKey);
        tracks.push(...res.tracks);
        if (res.error) {
          warning = 'Some playlist details could not be loaded; using direct playlist playback.';
        }
      }
    } else {
      const track = await fetchOEmbedServer(item.videoId, item.playlistId);
      tracks.push(track);
      if (!activePlaylistId && item.playlistId) {
        activePlaylistId = item.playlistId;
      }
    }
  }

  if (!warning) {
    playlistCache = {
      key: cacheKey,
      expiresAt: Date.now() + 5 * 60 * 1000,
      tracks,
      activePlaylistId,
      warning,
    };
  }

  return {
    tracks,
    activePlaylistId,
    hasCuratedPlaylist: parsed.items.length > 0,
    warning,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/curator/status', (_req, res) => {
    res.json({
      curator: 'yashuK',
      hasCuratedPlaylist: Boolean(getEffectivePlaylistInput()),
    });
  });

  app.get('/api/playlist', async (req, res) => {
    const forceRefresh = req.query.refresh === '1';
    const result = await resolveCuratedPlaylist(forceRefresh);
    res.json({
      curator: 'yashuK',
      ...result,
    });
  });

  app.get('/api/track-lyrics', async (req, res) => {
    const videoId = typeof req.query.videoId === 'string' ? req.query.videoId.trim() : '';
    if (!isValidVideoId(videoId)) {
      res.status(400).json({ error: 'Invalid YouTube videoId.' });
      return;
    }

    const apiKey = (process.env.YOUTUBE_API_KEY || '').trim();
    if (!apiKey) {
      res.json({
        videoId,
        lyrics: null,
        sourceLabel: null,
      });
      return;
    }

    try {
      const params = new URLSearchParams({
        part: 'snippet',
        id: videoId,
        key: apiKey,
      });
      const ytRes = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?${params.toString()}`,
      );
      if (!ytRes.ok) {
        res.json({ videoId, lyrics: null, sourceLabel: null });
        return;
      }

      const data = (await ytRes.json()) as {
        items?: Array<{ snippet?: { description?: string } }>;
      };
      const description = (data.items?.[0]?.snippet?.description || '').trim();

      // Auto-generated "Provided to YouTube by..." descriptions do not contain lyrics
      if (
        !description ||
        (description.startsWith('Provided to YouTube by') && !/lyrics/i.test(description))
      ) {
        res.json({ videoId, lyrics: null, sourceLabel: null });
        return;
      }

      const lyricsMatch = description.match(/lyrics\s*[:\-–]?\s*\n([\s\S]+)/i);
      const extracted = (lyricsMatch ? lyricsMatch[1] : description).trim().slice(0, 4000);

      res.json({
        videoId,
        lyrics: extracted || null,
        sourceLabel: lyricsMatch ? 'Extracted from YouTube metadata' : 'YouTube description notes',
      });
    } catch {
      res.json({ videoId, lyrics: null, sourceLabel: null });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Shaam-e-Mohabbat server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
