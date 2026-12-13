# Almost Us
A static, single-track release page with an embedded audio player, collapsible lyrics and a share control. There is no build step, package install, account, or backend.

## Run it
1. From the almost-us folder run `python3 -m http.server 8000 --bind 127.0.0.1`, then open http://127.0.0.1:8000. You can also open index.html for a quick offline look.
2. If the MP3 is missing, use the page's local file picker to test it. This only plays it on your device; it does not upload or save the selection.

## Files
- index.html: release content and controls.
- styles.css: colour, typography, and mobile layout.
- player.js: missing-audio fallback, local preview and sharing.
- assets/cover.webp: AI reconstruction from the supplied cover screenshot; replace it with the original if you find it.
- assets/almost_us.mp3: the release track loaded by the player.
- assets/almost_us.lrc: source timestamps mirrored by the lyric lines in index.html so sync also works when opening the page directly.

## Before submitting
- Check play, pause, seeking and duration with your real song, on desktop and a phone-size viewport.
- Check the lyrics drawer and verify credits. Check sharing on the deployed URL; a localhost link won’t open for the reviewer.
- If you publish the MP3, art and lyrics, confirm you're comfortable sharing them publicly and have permission to do so.
- Add your own description of the decisions and changes you made. Credit AI assistance honestly. The challenge requires a public repo and either a live page or a short desktop/mobile recording.
