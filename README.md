# Our Forever Begins With You ❤️💍

A premium, ultra-romantic, cinematic, fully responsive **New Year 2027** surprise website crafted with HTML5, CSS3, JavaScript, GSAP, Lenis, Three.js, Web Audio API, and HTML5 Canvas fireworks.

---

## ✨ What's Included

1. **Cinematic Loading Screen** — Glowing particles, floating hearts, animated heart-ring emblem, smooth transition into the site.
2. **Hero Section** — Midnight sky, subtle fireworks, dreamy aurora lighting, 3D tilt couple photo frame, glowing CTA button (`Open Your Surprise 💌`).
3. **Romantic New Year 2027 Countdown** — Live glowing countdown to January 1, 2027 (automatically switches to `"Our Forever Countdown Has Just Begun ❤️"` once midnight passes).
4. **Our Love Story Timeline** — Animated scroll-linked spine with 5 editable chapters (*Our Beautiful Moments, Our Smiles, Our Memories, Our Love, Our Dreams*).
5. **The Heartfelt Love Letter** — Realistic 3D golden wax-seal envelope that opens smoothly to reveal your full parchment letter.
6. **Future Wife Section** — Champagne gold & soft rose wedding-inspired glow with an animated sparkling diamond ring.
7. **Photo & Video Memories** — 3D Polaroid cards (mobile swipeable!), floating heart bursts on clicks, filter tabs (*All / Photos / Videos*), cinematic video cards, and a full-screen lightbox with keyboard navigation.
8. **Romantic Music Experience** —
   - Built-in copyright-safe procedural **cinematic piano + warm ambient pad** soundtrack (starts only after user interaction).
   - **Upload your own MP3/WAV/M4A** directly in the player or place `assets/audio/our-song.mp3`.
   - Play/pause, volume slider, spinning vinyl disc, smooth fade-in/out, and live frequency visualizers.
   - Stays playing smoothly across every section.
9. **New Year 2027 Fireworks** — Gold, rose pink, and soft purple sky bursts with interactive click-to-launch fireworks.
10. **Final Surprise & Proposal Reveal** — Beating heart ripple animation, poetic closing lines, and a dramatic `"One Last Promise ❤️"` reveal modal.
11. **Live Customize Studio (`✨ Customize` button)** — Edit every name, date, caption, letter paragraph, and preview your real photos, videos, and song directly in the browser, then export an updated `js/config.js` in one click.

---

## 📁 Folder Structure

```text
.
├── index.html          # Main semantic structure
├── css/
│   └── styles.css      # Luxury romantic styling & responsive design
├── js/
│   ├── config.js       # ALL editable text, names, dates & media paths
│   ├── audio.js        # Built-in piano synth + custom song playback
│   ├── effects.js      # Three.js stars, petals, heart bursts & fireworks
│   └── app.js          # Timeline, envelope, gallery, lightbox & studio
├── assets/
│   ├── photos/         # Drop your real couple photos here
│   ├── videos/         # Drop your real couple videos here (.mp4)
│   └── audio/          # Optional custom song (our-song.mp3)
├── netlify.toml        # Ready for Netlify
└── vercel.json         # Ready for Vercel
```

---

## 📸 Adding Your Real Photos, Videos & Song

No fake couple photos or invented dates are hardcoded. You have two easy options:

### Option A — Quick Browser Preview (No Code Needed)
1. Open `index.html` in your browser.
2. Click **`Add Photo`** on any frame or click **`✨ Customize`** in the top bar.
3. Upload your real photos, videos, and favorite song, and edit all names, dates, and captions live.
4. Click **`Export config.js`** when done to download your updated configuration file.

### Option B — Permanent Setup for Hosting
1. Copy your real photos into `assets/photos/`:
   - `hero.jpg` (main Hero couple portrait)
   - `story-1.jpg` through `story-5.jpg` (Love Story chapters)
   - `memory-1.jpg` through `memory-6.jpg` (Polaroid gallery)
2. Copy your videos into `assets/videos/` (e.g., `memory-1.mp4`, `memory-2.mp4`).
3. *(Optional)* Copy your romantic song to `assets/audio/our-song.mp3`.
4. Open `js/config.js` and fill in the `src:` paths, your names, real dates, and captions.
5. Tip: Adjust `objectPosition: "center 20%"` on any photo so faces stay perfectly centered across desktop and mobile.

---

## 🚀 Deploy in 2 Minutes

This is a zero-build static site — works immediately on both platforms:

### Deploy to Netlify
- Go to https://app.netlify.com/drop
- Drag and drop this entire folder onto the page. Done!

### Deploy to Vercel
- Install Vercel CLI (`npm i -g vercel`) or push this folder to GitHub and import it on https://vercel.com.
- Framework Preset: **Other** (no build command needed, output directory: `.`).

---

## 💻 Local Preview

You can simply double-click `index.html`, or run a lightweight local server:

```powershell
# Using Python
python -m http.server 8000
# Then open http://localhost:8000
```
