# Flags

Learn the flags of all 193 UN member states with swipe flashcards. Pure HTML/CSS/JS PWA, no build step.

- **Swipe right** (or →) = I know it. **Swipe left** (or ←) = still learning. **Tap** (or Space) = flip. **Undo** with ⌘Z / Backspace.
- Packs: World, Europe, Asia, Africa, North America (incl. Central America & Caribbean), South America, Oceania.
- Modes: whole pack · last mistakes (the wrong ones from that pack's last session) · not learned yet.
- Progress is saved in `localStorage`. An unfinished session can be resumed from the home screen.
- Works offline: `sw.js` precaches the app and every flag.

## Run locally

    python3 -m http.server 8000   # then open http://localhost:8000

## Install on iPhone

Service workers need HTTPS, so host the folder on any static host (GitHub Pages, Netlify, Cloudflare Pages).
Open it in Safari, tap Share, then Add to Home Screen.

After changing files, bump `VERSION` in `sw.js` so installed apps pick up the update.

## Structure

    index.html            app shell + inline SVG icon sprite
    css/styles.css        styles, light/dark
    js/app.js             UI, swipe deck, sessions, storage
    js/data.js            countries and packs
    js/ratios.js          aspect ratio of each flag (generated from flags/*.svg)
    flags/*.svg           193 flags (from flagcdn.com, Wikimedia sources)
    icons/                app icon (SVG and PNG)
    sw.js, manifest.webmanifest
