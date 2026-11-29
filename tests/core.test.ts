import test from 'node:test';
import assert from 'node:assert/strict';
import { SHAYARI_COLLECTION } from '../src/constants/shayari.ts';
import { getSunsetToNightMoodForDate, MOOD_ORDER } from '../src/constants/moods.ts';
import { MoodId } from '../src/types/index.ts';
import { formatDuration, formatRemainingCountdown } from '../src/utils/formatTime.ts';
import { fisherYatesShuffle, restoreOrderByIds } from '../src/utils/shuffle.ts';
import { parseAndRecoverStorage } from '../src/utils/storage.ts';
import {
  parseSingleYouTubeUrl,
  parseYouTubeInputBatch,
} from '../src/utils/youtubeParser.ts';

test('Shayari collection has 4 moods with 7 original couplets each (28 total)', () => {
  assert.equal(MOOD_ORDER.length, 4);
  let total = 0;
  for (const mood of MOOD_ORDER) {
    const list = SHAYARI_COLLECTION[mood];
    assert.equal(list.length, 7, `Expected 7 couplets for ${mood}`);
    for (const c of list) {
      assert.ok(c.line1.trim().length > 0);
      assert.ok(c.line2.trim().length > 0);
      total += 1;
    }
  }
  assert.equal(total, 28);
});

test('YouTube URL parser handles watch, youtu.be, shorts, playlist, and YouTube Music links', () => {
  const watch = parseSingleYouTubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(watch.parsed?.kind, 'video');
  if (watch.parsed?.kind === 'video') {
    assert.equal(watch.parsed.videoId, 'dQw4w9WgXcQ');
  }

  const shortLink = parseSingleYouTubeUrl('https://youtu.be/dQw4w9WgXcQ?t=12');
  assert.equal(shortLink.parsed?.kind, 'video');

  const shorts = parseSingleYouTubeUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ');
  assert.equal(shorts.parsed?.kind, 'video');

  const ytmPlaylist = parseSingleYouTubeUrl(
    'https://music.youtube.com/playlist?list=PL1234567890ABCDEF',
  );
  assert.equal(ytmPlaylist.parsed?.kind, 'playlist');
  if (ytmPlaylist.parsed?.kind === 'playlist') {
    assert.equal(ytmPlaylist.parsed.playlistId, 'PL1234567890ABCDEF');
  }

  const invalidDomain = parseSingleYouTubeUrl('https://example.com/watch?v=dQw4w9WgXcQ');
  assert.equal(invalidDomain.parsed, undefined);
  assert.ok(invalidDomain.error);
});

test('YouTube batch parser handles multiple mixed URLs and reports invalid tokens', () => {
  const res = parseYouTubeInputBatch(
    'https://youtu.be/dQw4w9WgXcQ\nhttps://invalid.example.org/foo\nhttps://www.youtube.com/playlist?list=PL9876543210XYZ',
  );
  assert.equal(res.items.length, 2);
  assert.equal(res.errors.length, 1);
});

test('Fisher-Yates shuffle preserves elements and restoreOrderByIds restores original sequence', () => {
  const items = [
    { id: 'a' },
    { id: 'b' },
    { id: 'c' },
    { id: 'd' },
    { id: 'e' },
  ];
  const originalOrder = items.map((x) => x.id);
  const shuffled = fisherYatesShuffle(items);
  assert.equal(shuffled.length, items.length);
  assert.deepEqual(
    [...shuffled].map((x) => x.id).sort(),
    [...originalOrder].sort(),
  );

  const restored = restoreOrderByIds(shuffled, originalOrder);
  assert.deepEqual(
    restored.map((x) => x.id),
    originalOrder,
  );
});

test('Storage parser recovers safely from corrupt JSON and defaults profile to yashuK', () => {
  const corrupt = parseAndRecoverStorage('{not valid json!!!');
  assert.equal(corrupt.recoveredFromCorruption, true);
  assert.equal(corrupt.state.queue.length, 0);
  assert.equal(corrupt.state.settings.profileName, 'yashuK');
  assert.equal(corrupt.state.settings.autoTimeOfDay, false);
  assert.equal(corrupt.state.settings.keepAwake, false);
  assert.equal(corrupt.state.activeMood, MoodId.GULABI);

  const empty = parseAndRecoverStorage(null);
  assert.equal(empty.recoveredFromCorruption, false);
  assert.equal(empty.state.settings.profileName, 'yashuK');
  assert.equal(empty.state.settings.autoTimeOfDay, false);
  assert.equal(empty.state.settings.keepAwake, false);
});

test('Time formatters render durations and countdowns accurately', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(3661), '1:01:01');
  assert.equal(formatRemainingCountdown(90), '01:30');
});

test('Sunset-to-night helper maps hours smoothly from Sunehri through Chakra', () => {
  assert.equal(getSunsetToNightMoodForDate(new Date(2026, 0, 1, 16, 30)).mood, MoodId.SUNEHRI);
  assert.equal(getSunsetToNightMoodForDate(new Date(2026, 0, 1, 18, 15)).mood, MoodId.GULABI);
  assert.equal(getSunsetToNightMoodForDate(new Date(2026, 0, 1, 19, 45)).mood, MoodId.SANDHYA);
  assert.equal(getSunsetToNightMoodForDate(new Date(2026, 0, 1, 22, 0)).mood, MoodId.CHAKRA);
});
