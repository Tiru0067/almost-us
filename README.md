# Almost Us — Release Page

A responsive, single-page music release site for **Almost Us** by **Unspoken Gravity** (*Synth-Pop Single · Dec 2026 · 3:01*), built with plain HTML, CSS, and vanilla JavaScript—no frameworks, build steps, or backend required.

## Demo

https://github.com/user-attachments/assets/<your-uploaded-id>

- **Download MP4 (Release v1.0):** [almost-us-obs-merged.mp4](https://github.com/tiru0067/almost-us/releases/download/v1.0/almost-us-obs-merged.mp4)

https://github.com/user-attachments/assets/4fb54eb3-d642-4bc8-80fa-bd39164c9b9f




## Features

- **Cover-Matched Dusk Palette:** Twilight slate-blue and sunset amber-rust gradients sampled from [assets/cover.webp](assets/cover.webp), sized in viewport/root units (`no-repeat`) so expanding the page never stretches the background.
- **Custom Audio Player & Wavy Scrubber:** Seekable range control with an Android 13–style animated sine-wave progress bar while playing (flattening smoothly on pause and honoring `prefers-reduced-motion`), `±10s` skip buttons, `MediaSession` lock-screen metadata/controls, and a native `<audio controls>` + local MP3 picker fallback.
- **Live Synced Lyrics:** Single-span synced lyhttps://github.com/<your-username>/almost-us/releases/download/v1.0/almost-us-obs-merged.mp4ric stream with click-to-seek, smooth auto-centering, manual-scroll pause with a `Synced` snap-back button, and a mobile toggle that swaps between the cover artwork and live lyrics.
- **Links & Downloads:** Direct downloads for the master MP3 ([assets/almost_us.mp3](assets/almost_us.mp3)), timestamped lyrics ([assets/almost_us.lrc](assets/almost_us.lrc)), and cover art ([assets/cover.webp](assets/cover.webp)), alongside Web Share / clipboard link copying and pre-release streaming platform pills.
- **Story, Full Lyrics & Credits:** Editorial story section, collapsible full lyrics drawer (`<details>`), release credits, Open Graph link-preview tags, and an inline SVG favicon.
- **Mobile-Ready & Accessible:** Responsive grid layout down to `320px`, `44px` minimum touch targets, semantic landmarks, `aria-current` lyric tracking, and keyboard/screen-reader support.

## Run Locally

1. From the `almost-us` directory, start a static server (recommended so sharing and range seeking work properly):

   ```bash
   python3 -m http.server 8000 --bind 127.0.0.1
   ```

2. Open <http://127.0.0.1:8000> in your browser.
   *(You can also open `index.html` directly via `file://`, though the header/player `#share` button only appears on `http://` or `https://` origins.)*

## Tests

- **Zero-dependency logic tests:**
  ```bash
  node tests/logic.cjs
  ```
- **Optional browser smoke test** (requires `playwright` and `ffmpeg`):
  ```bash
  node tests/smoke.cjs
  ```

## Project Structure

- `index.html` — Release markup, Open Graph metadata, audio/lyric structure, links, story, and credits.
- `styles.css` — Dusk color palette, responsive desktop/mobile grid, wavy scrubber styling, tooltips, and live-lyrics transitions.
- `player.js` — Custom transport controls, live lyric sync, `MediaSession` integration, local MP3 fallback, share/copy actions, and platform notices.
- `assets/cover.webp` — 960×960 release cover artwork.
- `assets/almost_us.mp3` — Release master audio track (3:01, stereo).
- `assets/almost_us.lrc` — Timestamped LRC cues matching `index.html`.
- `tests/logic.cjs` & `tests/smoke.cjs` — Unit and optional Playwright smoke tests.

## Credits

- **Music & Lyrics:** Google Gemini (AI-composed track and original lyrics)
- **Cover Artwork:** AI-generated artwork
- **Release Page:** tiru (directed, designed, and built with AI assistance)
