export type ParsedYouTubeInput =
  | {
      kind: 'video';
      videoId: string;
      playlistId?: string;
      sourceUrl: string;
    }
  | {
      kind: 'playlist';
      playlistId: string;
      sourceUrl: string;
    };

export interface ParseBatchResult {
  items: ParsedYouTubeInput[];
  errors: string[];
}

const VALID_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const PLAYLIST_ID_REGEX = /^[A-Za-z0-9_-]{10,64}$/;

export function isValidVideoId(value: string | null | undefined): value is string {
  return Boolean(value && VIDEO_ID_REGEX.test(value));
}

export function isValidPlaylistId(value: string | null | undefined): value is string {
  return Boolean(value && PLAYLIST_ID_REGEX.test(value));
}

export function parseSingleYouTubeUrl(raw: string): {
  parsed?: ParsedYouTubeInput;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { error: 'Empty URL.' };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else {
      return { error: `Invalid URL format: "${trimmed}"` };
    }
  }

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return { error: `Could not parse URL: "${trimmed}"` };
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return { error: `Unsupported protocol in URL: "${trimmed}"` };
  }

  const host = url.hostname.toLowerCase();
  if (!VALID_HOSTS.has(host)) {
    return { error: `Only YouTube or YouTube Music URLs are supported: "${trimmed}"` };
  }

  const listParam = url.searchParams.get('list');
  const validList = isValidPlaylistId(listParam) ? listParam : undefined;

  // Shortened youtu.be/<id>
  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const seg = url.pathname.split('/').filter(Boolean)[0];
    if (isValidVideoId(seg)) {
      return {
        parsed: {
          kind: 'video',
          videoId: seg,
          playlistId: validList,
          sourceUrl: url.toString(),
        },
      };
    }
    return { error: `Missing or invalid video ID in "${trimmed}"` };
  }

  // Standard youtube.com / music.youtube.com paths
  const pathParts = url.pathname.split('/').filter(Boolean);
  const vParam = url.searchParams.get('v');

  // /playlist?list=...
  if (pathParts[0] === 'playlist') {
    if (validList) {
      return {
        parsed: {
          kind: 'playlist',
          playlistId: validList,
          sourceUrl: url.toString(),
        },
      };
    }
    return { error: `Missing or invalid playlist ID in "${trimmed}"` };
  }

  // /watch?v=... (optionally with &list=...)
  if (isValidVideoId(vParam)) {
    return {
      parsed: {
        kind: 'video',
        videoId: vParam,
        playlistId: validList,
        sourceUrl: url.toString(),
      },
    };
  }

  // /shorts/<id>, /embed/<id>, /live/<id>, /v/<id>
  if (
    pathParts.length >= 2 &&
    (pathParts[0] === 'shorts' ||
      pathParts[0] === 'embed' ||
      pathParts[0] === 'live' ||
      pathParts[0] === 'v')
  ) {
    const maybeId = pathParts[1];
    if (isValidVideoId(maybeId)) {
      return {
        parsed: {
          kind: 'video',
          videoId: maybeId,
          playlistId: validList,
          sourceUrl: url.toString(),
        },
      };
    }
  }

  // Fallback if only list parameter is provided on /watch?list=...
  if (validList) {
    return {
      parsed: {
        kind: 'playlist',
        playlistId: validList,
        sourceUrl: url.toString(),
      },
    };
  }

  return { error: `Could not find a valid YouTube video or playlist ID in "${trimmed}"` };
}

export function parseYouTubeInputBatch(input: string): ParseBatchResult {
  const tokens = input
    .split(/[\n,\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    return {
      items: [],
      errors: ['Please paste a YouTube video or playlist link.'],
    };
  }

  const items: ParsedYouTubeInput[] = [];
  const errors: string[] = [];

  for (const token of tokens) {
    const res = parseSingleYouTubeUrl(token);
    if (res.parsed) {
      items.push(res.parsed);
    } else if (res.error) {
      errors.push(res.error);
    }
  }

  return { items, errors };
}
