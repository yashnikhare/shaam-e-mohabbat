import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Heart,
  ListMusic,
  Lock,
  LocateFixed,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Shuffle,
  X,
  XCircle,
} from 'lucide-react';
import { Track, TrackAvailability } from '../types';
import { formatDuration } from '../utils/formatTime';

interface QueuePanelProps {
  curatorName: string;
  queue: Track[];
  currentTrackId: string | null;
  favoriteIds: string[];
  isShuffled: boolean;
  isLoadingPlaylist: boolean;
  activePlaylistId: string | null;
  hasCuratedPlaylist: boolean;
  playlistWarning: string | null;
  onRefreshPlaylist: () => void;
  onPlayTrack: (trackId: string) => void;
  onMoveTrack: (trackId: string, direction: 'up' | 'down') => void;
  onToggleFavorite: (trackId: string) => void;
  onToggleShuffle: () => void;
}

export const QueuePanel: React.FC<QueuePanelProps> = ({
  curatorName,
  queue,
  currentTrackId,
  favoriteIds,
  isShuffled,
  isLoadingPlaylist,
  activePlaylistId,
  hasCuratedPlaylist,
  playlistWarning,
  onRefreshPlaylist,
  onPlayTrack,
  onMoveTrack,
  onToggleFavorite,
  onToggleShuffle,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'favorites'>('all');
  const itemRefs = useRef<Record<string, HTMLLIElement | null>>({});

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const indexedQueue = useMemo(
    () => queue.map((track, idx) => ({ track, position: idx + 1 })),
    [queue],
  );

  const filteredQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return indexedQueue.filter(({ track, position }) => {
      if (filterMode === 'favorites' && !favoriteSet.has(track.id)) {
        return false;
      }
      if (!q) return true;
      const numMatch = q.startsWith('#') ? String(position) === q.slice(1) : String(position) === q;
      return (
        numMatch ||
        track.title.toLowerCase().includes(q) ||
        track.artist.toLowerCase().includes(q) ||
        track.videoId.toLowerCase().includes(q)
      );
    });
  }, [indexedQueue, searchQuery, filterMode, favoriteSet]);

  const jumpToCurrentTrack = () => {
    if (!currentTrackId) return;
    const node = itemRefs.current[currentTrackId];
    node?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const renderAvailability = (track: Track) => {
    if (track.availability === TrackAvailability.AVAILABLE) {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] text-[#F5EBE0]/65">
          <CheckCircle2 className="h-3 w-3 text-[#D4AF37]" aria-hidden="true" />
          <span>Playable</span>
        </span>
      );
    }
    if (track.availability === TrackAvailability.RESTRICTED) {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] text-[#E8998D]">
          <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{track.availabilityReason || 'Embed restricted'}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-[#E8998D]">
        <XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{track.availabilityReason || 'Unavailable'}</span>
      </span>
    );
  };

  return (
    <section
      id="playlist-section"
      aria-labelledby="playlist-heading"
      className="mood-border rounded-xl border bg-[#1A0B0E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F5EBE0]/10 pb-4">
        <div>
          <h2 id="playlist-heading" className="font-editorial text-2xl font-semibold text-[#F5EBE0]">
            निजी प्लेलिस्ट · {curatorName}&apos;s Queue
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#F5EBE0]/70">
            <Lock className="h-3 w-3 text-[#D4AF37]" aria-hidden="true" />
            <span>Curated exclusively by {curatorName}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#D4AF37] tabular-nums">
              {queue.length} {queue.length === 1 ? 'track' : 'tracks'}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshPlaylist}
          disabled={isLoadingPlaylist}
          aria-label="Refresh curated playlist"
          className="mood-border inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border bg-[#2B1217] px-3 py-1.5 text-xs font-medium text-[#F5EBE0] hover:bg-[#3A1A21] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-[#D4AF37] ${isLoadingPlaylist ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{isLoadingPlaylist ? 'Syncing…' : 'Refresh'}</span>
        </button>
      </div>

      {playlistWarning && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-[#E8998D]/35 bg-[#2B1217] px-3.5 py-2 text-xs text-[#E8998D]"
        >
          {playlistWarning}
        </p>
      )}

      {/* Real-time Search, Favorites, Shuffle & Jump-to-Current */}
      {queue.length > 0 && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative min-w-[190px] flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#F5EBE0]/50"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, artist, or #number…"
                aria-label="Search songs in real time"
                className="mood-border min-h-[40px] w-full rounded-lg border bg-[#120608] py-1.5 pr-9 pl-8 text-xs text-[#F5EBE0] placeholder:text-[#F5EBE0]/45 focus:border-[#D4AF37] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear song search"
                  className="absolute top-1/2 right-1.5 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#F5EBE0]/60 hover:bg-[#2B1217] hover:text-[#F5EBE0]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="Filter queue tracks"
              className="flex items-center gap-1 rounded-lg border border-[#F5EBE0]/10 bg-[#120608] p-1"
            >
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                aria-pressed={filterMode === 'all'}
                className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filterMode === 'all'
                    ? 'bg-[#2B1217] text-[#F5EBE0]'
                    : 'text-[#F5EBE0]/65 hover:text-[#F5EBE0]'
                }`}
              >
                All ({queue.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('favorites')}
                aria-pressed={filterMode === 'favorites'}
                className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filterMode === 'favorites'
                    ? 'bg-[#2B1217] text-[#E8998D]'
                    : 'text-[#F5EBE0]/65 hover:text-[#F5EBE0]'
                }`}
              >
                Favorites ({favoriteIds.filter((id) => queue.some((t) => t.id === id)).length})
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-pressed={isShuffled}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isShuffled
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                    : 'border-[#F5EBE0]/15 bg-[#120608] text-[#F5EBE0]/80 hover:text-[#F5EBE0]'
                }`}
              >
                {isShuffled ? (
                  <>
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Restore Order</span>
                  </>
                ) : (
                  <>
                    <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Shuffle Queue</span>
                  </>
                )}
              </button>

              {currentTrackId && (
                <button
                  type="button"
                  onClick={jumpToCurrentTrack}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#F5EBE0]/15 bg-[#120608] px-3 py-1.5 text-xs font-medium text-[#F5EBE0]/80 hover:text-[#F5EBE0] transition-colors whitespace-nowrap shrink-0"
                >
                  <LocateFixed className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                  <span>Current</span>
                </button>
              )}
            </div>

            <span className="text-[11px] text-[#F5EBE0]/65 tabular-nums">
              {searchQuery || filterMode === 'favorites'
                ? `Showing ${filteredQueue.length} of ${queue.length}`
                : `${queue.length} curated songs`}
            </span>
          </div>
        </div>
      )}

      {/* Track List or Empty State */}
      {isLoadingPlaylist && queue.length === 0 ? (
        <div className="mt-5 rounded-xl border border-[#D4AF37]/20 bg-[#120608]/70 px-5 py-10 text-center">
          <RefreshCw className="mx-auto h-7 w-7 animate-spin text-[#D4AF37]" aria-hidden="true" />
          <p className="mt-3 text-sm text-[#F5EBE0]/80">
            Loading {curatorName}&apos;s curated evening playlist…
          </p>
        </div>
      ) : queue.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-[#D4AF37]/25 bg-[#120608]/70 px-5 py-10 text-center">
          <ListMusic className="mx-auto h-8 w-8 text-[#D4AF37]/75" aria-hidden="true" />
          <p className="font-shayari mt-3 text-xl text-[#F5EBE0]">अपनी प्लेलिस्ट जोड़ें</p>
          <p className="font-shayari mt-1 text-sm text-[#E8998D]">
            YouTube प्लेलिस्ट का लिंक चिपकाएँ
          </p>

          {activePlaylistId ? (
            <p className="mt-3 text-xs leading-relaxed text-[#F5EBE0]/75">
              {curatorName}&apos;s curated playlist is loaded directly in the YouTube player above.
            </p>
          ) : !hasCuratedPlaylist ? (
            <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[#F5EBE0]/70">
              This sanctuary plays only <span className="font-medium text-[#D4AF37]">{curatorName}</span>&apos;s
              curated playlist configured privately on the server.
            </p>
          ) : null}
        </div>
      ) : filteredQueue.length === 0 ? (
        <p className="mt-5 rounded-lg bg-[#120608]/60 p-6 text-center text-sm text-[#F5EBE0]/70">
          No tracks match &ldquo;{searchQuery || 'Favorites'}&rdquo;.
        </p>
      ) : (
        <ul
          aria-label="Curated music queue"
          className="mt-4 max-h-[400px] space-y-2 overflow-y-auto pr-1"
        >
          {filteredQueue.map(({ track, position }) => {
            const isCurrent = track.id === currentTrackId;
            const isFav = favoriteSet.has(track.id);
            const fullIdx = position - 1;

            return (
              <li
                key={track.id}
                ref={(el) => {
                  itemRefs.current[track.id] = el;
                }}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-2.5 transition-colors sm:flex-nowrap ${
                  isCurrent
                    ? 'mood-border-strong bg-[#2B1217]'
                    : 'border-[#F5EBE0]/10 bg-[#120608]/60 hover:border-[#F5EBE0]/25'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span className="w-7 text-right text-[11px] font-medium text-[#F5EBE0]/45 tabular-nums shrink-0">
                    {position}
                  </span>

                  <button
                    type="button"
                    onClick={() => onPlayTrack(track.id)}
                    aria-label={`Play ${track.title}`}
                    className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md bg-[#2B1217]"
                  >
                    <img
                      src={track.thumbnailUrl}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-[#120608]/45 opacity-0 hover:opacity-100 transition-opacity">
                      <Play className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                    </span>
                  </button>

                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onPlayTrack(track.id)}
                      className="block w-full truncate text-left text-sm font-medium text-[#F5EBE0] hover:text-[#D4AF37]"
                    >
                      {track.title}
                    </button>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#F5EBE0]/65">
                      <span className="truncate max-w-[180px]">{track.artist}</span>
                      {track.durationSeconds !== undefined && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatDuration(track.durationSeconds)}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      {renderAvailability(track)}
                    </div>
                  </div>
                </div>

                {/* Listener session controls */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(track.id)}
                    aria-label={isFav ? `Remove ${track.title} from favorites` : `Favorite ${track.title}`}
                    aria-pressed={isFav}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#F5EBE0]/75 hover:bg-[#3A1A21] hover:text-[#E8998D] transition-colors"
                  >
                    <Heart
                      className={`h-4 w-4 ${isFav ? 'fill-[#E8998D] text-[#E8998D]' : ''}`}
                      aria-hidden="true"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => onMoveTrack(track.id, 'up')}
                    disabled={fullIdx <= 0}
                    aria-label={`Move ${track.title} up`}
                    className="inline-flex h-10 w-9 items-center justify-center rounded-md text-[#F5EBE0]/70 hover:bg-[#3A1A21] hover:text-[#F5EBE0] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onMoveTrack(track.id, 'down')}
                    disabled={fullIdx === -1 || fullIdx >= queue.length - 1}
                    aria-label={`Move ${track.title} down`}
                    className="inline-flex h-10 w-9 items-center justify-center rounded-md text-[#F5EBE0]/70 hover:bg-[#3A1A21] hover:text-[#F5EBE0] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
