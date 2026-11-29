# शाम-ए-मोहब्बत — गुलाबी संध्याकाळ (Shaam-e-Mohabbat)

## 1. Project Introduction

**Shaam-e-Mohabbat (शाम-ए-मोहब्बत)** is a romantic evening music and Hindi poetry web application designed around the experience of sitting beside a mahogany wooden window at dusk, listening to your personal YouTube playlists (curated for **yashuK**), reading original Hindi Shayari, and layering synthesized ambient evening sounds.

## 2. Features

- **Cinematic Mahogany Wooden Window**: Single-loop HTML5 Canvas scene framed in mahogany wood and antique brass with a glowing sill lamp, twinkling stars, moving clouds, distant hills, reflective lake, arched bridge, romantic couple silhouette, and falling rose petals.
- **Four Atmospheric Moods**: **Gulabi (गुलाबी)**, **Sunehri (सुनहरी)**, **Sandhya (सांध्य)**, and **Chakra (चक्र)** — each updating the sky, celestial body, landscape lighting, and Shayari collection.
- **YouTube IFrame Player Integration**: Singleton IFrame API loader supporting single videos, playlists, YouTube Music links, Shorts, and multi-URL paste, with policy-compliant visible inline & mini-player modes.
- **Personal Queue Management (`yashuK`)**: Starts empty with no fabricated tracks (`अपनी प्लेलिस्ट जोड़ें` / `YouTube प्लेलिस्ट का लिंक चिपकाएँ`), supporting search, Favorites filtering, Fisher–Yates shuffle, original order restoration, track reordering, removal, and availability status badges.
- **Original Hindi Shayari**: 28 original unattributed couplets (7 per mood) with Next/Previous navigation, clipboard copy, couplet counter, screen-reader live announcements, and optional auto-advance (off by default).
- **Web Audio API Ambience**: Four independently controllable synthesized soundscapes — Rain, Breeze, Crickets, and Vinyl Crackle — with master level control and smooth gain transitions (no external audio files).
- **Music Dock & Sleep Timer**: Floating bottom dock with playback controls, seekable progress bar, buffered progress, volume/mute, sleep timer (`15m`, `30m`, `45m`, `60m`, `Track End`), queue jump, and mini-player toggle.
- **Accessibility & Personalization**: Keyboard shortcuts, semantic landmarks, `prefers-reduced-motion` compliance, visible brass focus rings, and customizable profile credit (`yashuK`).

## 3. Technology Stack

- **Framework**: React 19 + TypeScript
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons**: Lucide React
- **Audio Synthesis**: Native Web Audio API
- **Video Playback**: YouTube IFrame Player API (+ optional YouTube Data API v3)

## 4. Architecture

- `server.ts` — Express server mounting Vite middleware in development and serving `dist/` in production, exposing `/api/playlist`, `/api/curator/status`, and passcode-protected `POST /api/curator/playlist` while keeping `YOUTUBE_API_KEY` private on the server.
- `src/types/index.ts` — Shared enums and interfaces.
- `src/constants/moods.ts` — Palette and celestial configurations for the 4 moods.
- `src/constants/shayari.ts` — 28 original unattributed Hindi couplets.
- `src/utils/youtubeParser.ts` — Strict `URL` parser for YouTube / YouTube Music videos and playlists.
- `src/utils/shuffle.ts` — Fisher–Yates unbiased shuffle and order restoration.
- `src/utils/storage.ts` — Versioned `localStorage` persistence (`shaam_e_mohabbat_v1`) for listener preferences and favorites with corrupt-data recovery.
- `src/services/youtubeApi.ts` — Singleton YouTube IFrame Player API loader and error descriptors.
- `src/services/ambienceEngine.ts` — Pure Web Audio API synthesizer for Rain, Breeze, Crickets, and Vinyl Crackle.
- `src/components/` — Modular UI components (`WindowCanvas`, `Header`, `ShayariPanel`, `AmbiencePanel`, `YouTubePlayerView`, `QueuePanel`, `MusicDock`, `SettingsModal`, `ToastRegion`).

## 5. Installation

```bash
npm install
```

## 6. Development Setup

Start the Express + Vite full-stack development server on port `3000`:

```bash
npm run dev
```

Run TypeScript checks and unit tests:

```bash
npm run typecheck
npm run test
```

## 7. Production Build

Build the optimized client bundle into `dist/`:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

## 8. YouTube Playlist Integration

This sanctuary plays **yashuK's curated playlist** configured privately on the server so visitors cannot overwrite the playlist with their own links.

Configure `CURATED_PLAYLIST_URL` in `.env` or server Secrets (supports a YouTube playlist URL, YouTube Music playlist URL, or multiple video links). Optionally set `CURATOR_PASSCODE` to update the curated playlist from **Settings → Curator Playlist Update**.

## 9. Optional API Key Setup

Playlists play directly through the YouTube IFrame Player even **without** an API key. To resolve full track titles, channels, and durations on the server, set `YOUTUBE_API_KEY` privately in `.env` or AI Studio Secrets. The key is never exposed to client browsers or `localStorage`.

## 10. Storage Explanation

Listener preferences (mood, volume, ambience settings, favorites, and session shuffle order) are saved in browser `localStorage` under key `shaam_e_mohabbat_v1`. **Browser `localStorage` is not encrypted.** You can clear all stored preferences anytime from **Settings → Reset Preferences**.

## 11. Browser Compatibility

- Modern Chromium, Firefox, and Safari browsers with HTML5 Canvas, `localStorage`, and Web Audio API support.
- Web Audio ambient layers initialize on first user interaction in accordance with browser autoplay policies.

## 12. Troubleshooting

- **YouTube player fails to load**: Check if an ad blocker, privacy extension, or corporate firewall blocks `https://www.youtube.com/iframe_api`.
- **Track shows "Playback disabled by video owner"**: Some YouTube videos disallow embedded playback (error codes `101`/`150`). The queue marks the track accordingly without bypassing restrictions.
- **No ambient sound**: Ensure at least one ambience layer is switched **On** and neither the layer slider nor **Master Level** is set to `0%`.

## 13. Known Limitations

- YouTube IFrame playback depends on third-party YouTube availability and uploader embedding permissions.
- Full playlist item enumeration before playback requires a private server-side `YOUTUBE_API_KEY`; without one, playlists load directly in the YouTube IFrame player.
- Browser `localStorage` is unencrypted and per-browser/per-device.

## 14. Deployment Instructions

1. Configure `YOUTUBE_API_KEY`, `CURATED_PLAYLIST_URL`, and optional `CURATOR_PASSCODE` in your host's environment secrets.
2. Run `npm run typecheck`, `npm run test`, and `npm run build`.
3. Start the full-stack server with `npm start` (`NODE_ENV=production node server.ts`).
