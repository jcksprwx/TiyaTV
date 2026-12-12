<div align="center">
  <img src="./public/logo.png" alt="Tiya TV Logo" width="112" />
  <h1>Tiya TV</h1>
  <p>
    <strong>A modern, fast, static IPTV web application powered by open community playlists, HLS.js, and Cloudflare Pages.</strong>
  </p>

  <p>
    <a href="https://tiyatv.pages.dev">Live App</a> ·
    <a href="https://tiya.pages.dev">More Apps</a> ·
    <a href="https://github.com/jcksprwx/TiyaTV/releases/tag/v1.0.0">v1.0.0 Release</a> ·
    <a href="./LICENSE">MIT License</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/HLS.js-Adaptive_Streaming-F59E0B?style=flat-square" alt="HLS.js" />
    <img src="https://img.shields.io/badge/Cloudflare_Pages-Static-F38020?style=flat-square&logo=cloudflarepages&logoColor=white" alt="Cloudflare Pages" />
    <img src="https://img.shields.io/badge/License-MIT-10B981?style=flat-square" alt="MIT License" />
  </p>
</div>

---

## Overview

**Tiya TV** brings the channel-surfing usability of TiviMate and the visual polish of modern streaming platforms directly to the browser—without requiring a backend server, proxy, or user account.

---

## Features

- **Adaptive Live TV Player (`HLS.js` + Native Fallback)**
  - Smooth `.m3u8` HLS playback with automatic & manual quality selection, theater mode, Picture-in-Picture, volume/mute, keyboard shortcuts (`Space`, `M`, `F`, `T`, `←/→`), and non-aggressive error recovery.
  - **Mobile Landscape Lock**: Automatically locks to landscape orientation when entering fullscreen on mobile devices.
  - **Floating Mini-Player**: Automatically floats to the bottom-right corner when scrolling through channels on desktop or mobile (with swipe-left-to-close on mobile).
- **Dynamic `iptv-org` Data Pipeline**
  - Dynamically downloads, parses, and deduplicates M3U playlists with fallback sources and metadata enrichment from `api/channels.json` and `api/feeds.json` (country flags, languages, categories, and stream format labels).
  - Caches processed channels and EPG data in **IndexedDB** with background refresh that never interrupts active playback.
- **High-Speed Channel Discovery**
  - Virtualized grid and compact list views (`@tanstack/react-virtual`) capable of smoothly browsing 10,000+ channels.
  - Debounced search across channel name, country, language, category, and channel ID, plus multi-facet filters, active chips, and 7 sort modes.
  - Same-country related channels carousel directly below the Live TV player.
- **Electronic Program Guide (EPG)**
  - Timezone-aware current & upcoming program schedules with live progress timeline and custom XMLTV URL import.
- **Personalization & Themes**
  - **Dark & Light Mode** with directional swipe transition (`View Transitions API` + CSS easing fallback).
  - **6 Accent Colour Themes**: Electric Violet, Crimson Cinema, Oceanic Cyan, Emerald Pulse, Sunset Amber, and Royal Indigo.
  - Local favorites, recently watched history, custom channel lists, custom M3U URL/file import, and JSON settings export/import.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **UI & Routing** | React 19, TypeScript, React Router, Tailwind CSS, Framer Motion, Lucide Icons |
| **Video Playback** | `hls.js` + HTML5 Video native HLS fallback |
| **State & Storage** | Zustand, IndexedDB (`idb`), LocalStorage |
| **Virtualization** | `@tanstack/react-virtual` |
| **Testing** | Vitest, Testing Library, `fake-indexeddb`, `jsdom` |
| **Hosting** | Cloudflare Pages (static `dist/` output with `_redirects` & `_headers`) |

---

## Project Structure

```text
src/
├── components/     # Layout, channel cards, virtualized grid, filter bar, loading screen, flags
├── hooks/          # Debounced search, memoized filtering/sorting, keyboard shortcuts
├── pages/          # Home, Live TV, Countries, Languages, Categories, Sports, News, Movies, Music, Favorites, Recent, TV Guide, Settings, About
├── parser/         # M3U playlist parser & XMLTV EPG parser
├── player/         # LivePlayer (HLS.js + native fallback + error classifier)
├── services/       # iptv-org playlist/API fetcher & EPG service
├── state/          # Zustand store
├── storage/        # IndexedDB & LocalStorage wrappers
├── styles/         # Theme variables, light/dark overrides, swipe view transitions
├── test/           # Vitest unit tests
├── types/          # Shared TypeScript interfaces
└── utils/          # Country/language normalization, stream format detection, themes, formatters
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+ (tested on Node 26)
- **npm**

### Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run TypeScript type check
npm run typecheck

# Run unit tests
npm test

# Build for production
npm run build
```

---

## Cloudflare Pages Deployment

Tiya TV is designed as a 100% static frontend deployment on **Cloudflare Pages**:

1. Connect the GitHub repository (`jcksprwx/TiyaTV`) in Cloudflare Pages.
2. Set **Build command** to:
   ```text
   npm run build
   ```
3. Set **Build output directory** to:
   ```text
   dist
   ```
4. No environment variables or backend functions are required. `public/_redirects` handles SPA client-side routing automatically.

---

## Legal & Attribution

- Playlist data and channel metadata are dynamically sourced from the open-source [`iptv-org`](https://github.com/iptv-org/iptv) community repositories.
- Tiya TV does not host, transcode, or redistribute any media streams; all streams play directly from their original third-party hosts.

---

## License & Credits

- Released under the [MIT License](./LICENSE).
- Website designed by **Rituraj** · More apps at [tiya.pages.dev](https://tiya.pages.dev).
