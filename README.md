# White-Label Scrollytelling Template (Next.js + GitHub Pages)

A reusable, brand-agnostic Next.js 15 static-export boilerplate featuring a high-performance 60fps HTML5 Canvas scroll engine, modular editorial sections, centralized brand configuration, and zero-config GitHub Pages deployment.

## Features
- **60fps Scroll-Linked Canvas Engine** (`components/ScrollCanvas.tsx`): priority-queued frame preloader, off-main-thread `img.decode()`, Retina DPR scaling (up to 2x), responsive `object-contain` (desktop) / `object-cover` (mobile), chapter jump dots, and optional debug HUD.
- **Single Source of Truth** (`config/site.ts`): brand identity, SEO metadata, navigation, feature flags, scroll chapters, highlights, showcase cards, and contact info in one typed file.
- **Tokenized Design System** (`app/globals.css` + `tailwind.config.ts`): edit a few RGB CSS variables to re-theme the entire site.
- **GitHub Pages Ready**: static export (`output: "export"`) with dynamic `NEXT_PUBLIC_BASE_PATH` resolution in `.github/workflows/nextjs.yml`.

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Flusso di Creazione Nuovo Progetto (Dev Setup Wizard)

Quando cloni questo template per un nuovo progetto e avvii `npm run dev`, vengono eseguiti in parallelo:
1. **Next.js Dev Server** (`http://localhost:3000`)
2. **Video Frame Watcher** (`scripts/watch-frames.mjs` su `assets/video/`)
3. **Setup Server Locale** (`scripts/setup-server.mjs` su `http://127.0.0.1:3001`)

All'apertura di `http://localhost:3000`, se `siteConfig.brand.name` è ancora `"BRAND NAME"`, si apre automaticamente il **Dev Setup Wizard** (`components/DevSetupWizard.tsx`, attivo solo in sviluppo ed escluso dal build statico):

1. **Rinominare il progetto**
   - Inserisci il **Nome effettivo del progetto** (es. `Artisan Andino`).
   - Al salvataggio vengono aggiornati automaticamente:
     - `package.json` → `"name"` slugificato (es. `artisan-andino`).
     - `config/site.ts` → `brand.name`, `brand.spacedName`, `brand.monogram`, `brand.copyrightHolder`, `seo.title`, `seo.author`, `seo.openGraph.title`, `hero.headline`, `scrollCanvas.overlayHero.headline` e `scrollCanvas.framePrefix` (es. `artisan_andino_`).
2. **Caricare un video ed estrarre i frame**
   - Seleziona un file video (`.mp4`, `.mov`, `.webm`, `.mkv`, `.avi`, `.m4v`) nell'apposito campo del wizard (oppure copialo manualmente in `assets/video/`).
   - Il wizard salva il file in streaming dentro `assets/video/` e il watcher `watch-frames.mjs`:
     1. Cancella tutti i frame esistenti in `public/frames/` (inclusi i 30 frame di default).
     2. Estrae i nuovi frame direttamente in `.webp` con `ffmpeg-static` usando il prefisso del progetto (`<slug>_0001.webp`, ...).
     3. Aggiorna `framePrefix` e `totalFrames` in `config/site.ts`.
3. **Aggiungere stili, token CSS e Design System**
   - **Immagine Design System** (opzionale): carica uno screenshot o moodboard; viene salvato in `assets/design-system/` e il browser estrae automaticamente una palette suggerita (sfondo, testo, accento, superfici) tramite `<canvas>`.
   - **Token CSS**: regola i 7 color picker (`--color-bg`, `--color-fg`, `--color-accent`, `--color-accent-light`, `--color-accent-dark`, `--color-surface`, `--color-surface-elevated`). Al salvataggio vengono aggiornate le variabili RGB in `app/globals.css` e `themeColor` / `canvasBackground` in `config/site.ts`.
   - Puoi riaprire il wizard in qualsiasi momento durante `npm run dev` dal pulsante **Project Setup** in basso a sinistra.

## Customization Checklist

1. **Brand, Copy & Feature Flags**: edit `config/site.ts`.
   - Toggle optional features in `siteConfig.features`:
     - `showStandaloneHero`: show/hide the standalone `Hero` section above `ScrollCanvas`.
     - `enableAmbientAudio`: show/hide the Web Audio API ambient sound toggle in `Navbar`.
     - `enableDebugHud`: show/hide the frame/scroll debug overlay and narrative cards (or set `NEXT_PUBLIC_DEBUG_SCROLL=true`).
     - `enableNewsletter`: show/hide the newsletter form in `Footer`.
2. **Colors & Fonts**:
   - Update the RGB palette variables in `app/globals.css` (`:root`).
   - Update `siteConfig.theme.canvasBackground`, `themeColor`, and `googleFontsUrl` in `config/site.ts`.
3. **Replace Scroll Frames**:
   - Place your WebP sequence in `public/frames/` (for example `frame_0001.webp`, `frame_0002.webp`, ...).
   - Update `siteConfig.scrollCanvas` in `config/site.ts` to match your exported assets:
     - `framePrefix`: must match the filename prefix before the zero-padded frame number (default: `"frame_"`).
     - `totalFrames`: must match the exact number of frame files in `public/frames/` (default: `30`).
     - `framePadLength` (`4`), `frameExtension` (`"webp"`), and `frameDirectory` (`"/frames"`): update if your naming pattern, padding digits, or format differ.
     - `readyThreshold` & `scrollHeightVh`: tune based on your total frame count.

   > **Important:** `ScrollCanvas` (`components/ScrollCanvas.tsx`) builds every frame URL in `getFrameUrl` as `${frameDirectory}/${framePrefix}${index}.${frameExtension}` (e.g. `/frames/frame_0001.webp`). If `framePrefix` or `totalFrames` does not match the actual files in `public/frames/` (for example, files named `artisan_andino_0001.webp`–`artisan_andino_0300.webp` while `config/site.ts` still has `framePrefix: "frame_"` and `totalFrames: 30`), all requests will `404`, `imagesRef.current` will remain empty, and `drawFrame` will render a blank canvas. Always update both `framePrefix` and `totalFrames` when exporting a new project.

### Automated WebP Frame Extraction (`ffmpeg-static`)

Drop a video file (`.mp4`, `.mov`, `.webm`, `.mkv`, `.avi`, `.m4v`) into `assets/video/` while running the watcher:

```bash
npm run frames:watch
```

Or run a one-shot extraction on the latest video in `assets/video/` (or a specific path):

```bash
npm run frames:extract
npm run frames:extract -- path/to/video.mp4
```

Both commands automatically:
1. Clear existing frames in `public/frames/`.
2. Extract WebP frames directly using `ffmpeg-static` (`FRAMES_FPS=30`, `FRAMES_QUALITY=80`, optional `FRAMES_WIDTH`).
3. Update `framePrefix` (derived from the repository name) and `totalFrames` in `config/site.ts`.

## Deploying to GitHub Pages

1. Push this repository to GitHub (default branch `main`).
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The workflow `.github/workflows/nextjs.yml` automatically sets `NEXT_PUBLIC_BASE_PATH=/<repo-name>` for project sites.
   - If you use a **custom domain**, add a Repository Variable `USE_CUSTOM_DOMAIN=true` (Settings → Secrets and variables → Actions → Variables) so `basePath` resolves to `""`.
   - To force a custom subpath, set the Repository Variable `BASE_PATH=/custom-path`.

## Scripts

```bash
npm run dev            # Start Next.js + video watcher + dev setup server
npm run dev:next       # Start only Next.js dev server
npm run frames:watch   # Watch assets/video/ and auto-extract WebP frames
npm run frames:extract # Extract WebP frames once from assets/video/
npm run typecheck      # Run TypeScript check
npm run build          # Export static site to ./out
```
