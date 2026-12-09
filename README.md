# Cloister of Steel

A cozy 3D medieval sword dueling game built with React, TypeScript, Tailwind CSS, Vite, and Three.js.

## Features
- **Directional Guard Combat:** Match Top, Left, or Right stances with mouse sweeps or `Q` / `R` / `E`, unleash light slashes, heavy cleaves, and thrusts, and time parries for riposte openings.
- **Tournament Ladder & Free Duels:** Face five distinct abbey rivals with unique fighting styles, helmets, and weapons, or spar in Free Duels to earn Florins.
- **Abbey Armory:** Unlock and equip new swords (Arming Sword, Bastard Sword, Florentine Estoc, Claymore, Gilded Longsword) and armor sets.
- **Procedural 3D Courtyard & Audio:** Sunlit monastery cloister with sculpted knights, articulated animations, procedural PBR textures, and synthesized Web Audio sound effects.

## Controls
- **Move & Footwork:** `WASD` or Arrow Keys
- **Directional Guard:** Mouse movement or `Q` / `R` / `E`
- **Light Slash:** `Left Click`
- **Heavy Cleave:** `Shift + Left Click`
- **Quick Thrust:** `F`
- **Block & Timed Parry:** Hold or tap `Right Click` (or `K`)
- **Sidestep Dodge:** `Space`
- **Pause:** `Esc`

## Development & Publishing

```bash
npm install
npm run dev      # Start local dev server on http://localhost:3000
npm run lint     # Type-check with tsc --noEmit
npm run build    # Build production bundle into dist/
```

### Deploying to GitHub Pages
1. Push this repository to GitHub (default branch `main`).
2. In your repository on GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.

Every push to `main` automatically runs `.github/workflows/deploy.yml` to build `dist/` with relative asset paths and publish it to GitHub Pages.
