# DUAL RUN — Complete Project Guide

*Endless Runner × Dual-Character Shooter built with Phaser 3, running on Next.js*

---

## Table of Contents

1. [Project Structure](#project-structure)
2. [Asset Map](#asset-map)
3. [Quick Start (Local Dev)](#quick-start)
4. [Deployment Guide](#deployment-guide)
5. [Admin Panel](#admin-panel)
6. [Controls Reference](#controls-reference)
7. [Customisation Guide](#customisation-guide)
8. [Architecture Overview](#architecture-overview)

---

## Project Structure

```
/
├── app/
│   ├── layout.js               Root layout
│   ├── head.js                 SEO/meta + external links
│   ├── page.jsx                Main game shell route (/)
│   └── admin/
│       └── page.jsx            Redirect route (/admin -> /admin.html)
├── public/
│   ├── admin.html              Protected admin panel
│   ├── manifest.json           PWA manifest
│   ├── sw.js                   Service worker (offline + caching)
│   ├── css/
│   │   └── style.css           Global dark neon theme
│   ├── js/
│   │   ├── main.js             Application entry point
│   │   ├── config/
│   │   │   ├── AssetConfig.js  Sprite/audio/asset URLs and specs
│   │   │   └── GameConfig.js   All tunable game constants
│   │   ├── game/
│   │   │   ├── scenes/
│   │   │   ├── entities/
│   │   │   └── managers/
│   │   ├── ui/
│   │   └── utils/
│   └── assets/
│       ├── sprites/
│       ├── audio/
│       └── backgrounds/
├── package.json
└── next.config.mjs
```

---

## Asset Map

All sprites should be exported as **PNG with transparency**.

### Runner Sprite Sheet
| Property      | Value                                   |
|---------------|-----------------------------------------|
| Total size    | **512 × 64 px**                         |
| Frame size    | 64 × 64 px                              |
| Total frames  | 8 (horizontal strip, left→right)        |
| Frame layout  | 0–3: Run cycle · 4–5: Jump · 6–7: Slide |
| Format        | PNG-24 (transparency required)          |

### Fighter Sprite Sheet
| Property      | Value                          |
|---------------|--------------------------------|
| Total size    | **256 × 64 px**                |
| Frame size    | 64 × 64 px                     |
| Total frames  | 4                              |
| Frame layout  | 0–1: Idle hover · 2–3: Fire    |
| Format        | PNG-24                         |

### Projectile Sprite
| Property   | Value             |
|------------|-------------------|
| Size       | **32 × 32 px**    |
| Frames     | 1 (single frame)  |
| Format     | PNG-24            |

### Obstacle Sprites (optional overrides)
| Name         | Size       | Notes                          |
|--------------|------------|--------------------------------|
| Barrier      | 64 × 64 px | Static wall obstacle           |
| Drone        | 64 × 48 px | Airborne, shootable enemy      |
| Train        | 192 × 64 px| Wide lane blocker              |
| Low Bar      | 64 × 32 px | Ground-level, requires jump    |

### Background
| Property | Value              |
|----------|--------------------|
| Size     | 960 × 540 px min   |
| Format   | JPEG or PNG        |

### Audio
| Asset | Format    | Notes              |
|-------|-----------|--------------------|
| BGM   | MP3 / OGG | Loops continuously |
| SFX   | MP3 / OGG | Short one-shots    |

---

## Quick Start

Run with Next.js locally:

### Install dependencies
```bash
cd d:/web_test
npm install
```

### Run dev server
```bash
npm run dev
# Open http://localhost:3000
```

### Production build
```bash
npm run build
npm run start
```

---

## Deployment Guide

### Vercel (Recommended — zero config)

1. **Push to GitHub:**
   ```bash
   git init && git add . && git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USER/dual-run.git
   git push -u origin main
   ```

2. **Connect to Vercel:**
   - Go to [vercel.com](https://vercel.com), click **New Project**.
   - Import your GitHub repo.
  - Framework preset: **Next.js**.
   - Root directory: `/` (default).
   - Click **Deploy**.

3. **Optional `vercel.json`** for headers:
   ```json
   {
     "headers": [
       {
         "source": "/(.*)",
         "headers": [
           { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" },
           { "key": "X-Content-Type-Options", "value": "nosniff" }
         ]
       },
       {
         "source": "/",
         "headers": [
           { "key": "Cache-Control", "value": "no-cache" }
         ]
       }
     ]
   }
   ```

---

### Netlify

1. Drag-and-drop the project folder onto [app.netlify.com](https://app.netlify.com).
   **or**
2. Link your GitHub repo, set publish directory to `/`.

3. Add a `netlify.toml` for redirect rules:
   ```toml
   [[redirects]]
     from = "/*"
     to = "/index.html"
     status = 200
   ```

---

### GitHub Pages

1. Push the repo.
2. Go to **Settings → Pages**.
3. Source: `main` branch, `/ (root)`.
4. Access at `https://YOUR_USER.github.io/dual-run/`.

> Note: Update asset URLs to include the base path if needed.

---

### Self-hosted (Nginx)

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    root /var/www/dual-run;
    index index.html;

    # Gzip compression
    gzip on;
    gzip_types text/css application/javascript application/json;
    gzip_min_length 1024;

    # Cache static assets
    location ~* \.(js|css|png|jpg|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # No-cache for HTML
    location ~* \.html$ {
        add_header Cache-Control "no-cache";
    }

    # Serve index for all routes
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

## Admin Panel

Access at `/admin.html`.

**Default password:** `admin2025`

> **Security:** Change the password in `admin.html` line:
> ```js
> const ADMIN_PW = 'admin2025';
> ```
> For production, implement server-side authentication.

### Admin Capabilities
| Feature                 | Description                                              |
|-------------------------|----------------------------------------------------------|
| Difficulty sliders      | Live-tune speed, spawn rates, drone probability          |
| Asset URL overrides     | Swap sprites/audio/backgrounds without touching code     |
| Scoring configuration   | Adjust kill bonuses, combo multipliers                   |
| Leaderboard management  | View, search, delete entries, export CSV                 |
| Config export/import    | JSON snapshot of all settings                            |
| Factory reset           | Wipe all localStorage data                               |

---

## Controls Reference

### Desktop
| Action        | Keys                      |
|---------------|---------------------------|
| Lane Left     | `A` or `←`               |
| Lane Right    | `D` or `→`               |
| Jump          | `W`, `↑`, or `Space`      |
| Slide         | `S` or `↓`               |
| Shoot         | **Left Mouse Click**      |
| Pause         | Click `II` button in HUD  |

### Mobile / Touch
| Action     | Gesture                           |
|------------|-----------------------------------|
| Lane Left  | Swipe left                        |
| Lane Right | Swipe right                       |
| Jump       | Swipe up                          |
| Slide      | Swipe down                        |
| Shoot      | Tap screen                        |

---

## Customisation Guide

### Replacing Sprites (Character Lab)
1. Open the game → click **CHARACTER LAB**.
2. Upload a PNG file or paste a URL.
3. Preview renders immediately.
4. Click **SAVE & CLOSE** — persists to localStorage.

### Replacing Sprites (Admin Panel / URL)
1. Go to `/admin.html`.
2. Under **Asset Overrides**, paste URLs for each asset.
3. Click **Apply Assets**.
4. Reload the game.

### Changing Game Constants
Edit `js/config/GameConfig.js` — all values are documented inline.

Key settings:
```js
difficulty.startSpeed        // Initial scroll speed (px/s)
difficulty.maxSpeed          // Speed cap
difficulty.droneProbability  // 0–1 fraction of drones vs. barriers
scoring.shootKillBonus       // Points per drone kill
lanes.switchDuration         // Lane-switch animation duration (ms)
```

### Adding a Firebase Leaderboard
1. Create a Firebase project → add Firestore.
2. Replace `LeaderboardStore` methods in `js/utils/StorageManager.js` with Firestore reads/writes.
3. Add the Firebase SDK `<script>` to `index.html`.
4. Protect write access with Firebase Auth.

---

## Architecture Overview

```
index.html
  └─ main.js (ES module entry)
       ├─ Phaser.Game
       │    ├─ BootScene   → preloads assets, applies overrides
       │    ├─ MenuScene   → animated menu, triggers CharacterLab
       │    ├─ GameScene   → main loop
       │    │    ├─ Runner         (lane/jump/slide logic)
       │    │    ├─ Fighter        (hovering, fire)
       │    │    ├─ ObstacleManager (procedural spawn + pooling)
       │    │    ├─ ProjectileManager (bullets + collision)
       │    │    └─ InputManager  (keyboard + touch bus)
       │    └─ GameOverScene → score display, name entry, leaderboard
       │
       └─ CharacterLab (HTML overlay, file/URL sprite upload)

Storage layer (localStorage)
  ├─ dualrun_leaderboard    [{name, score, date}]
  ├─ dualrun_profile        {name, highScore, totalRuns, totalKills}
  ├─ dualrun_options        {sfxVolume, musicVolume, particles, ...}
  ├─ dualrun_runner_sprite  base64 / URL
  ├─ dualrun_fighter_sprite base64 / URL
  ├─ assetOverrides         admin asset URL map
  ├─ adminDifficulty        tuned difficulty values
  └─ adminScoring           tuned scoring values
```

---

## Performance Notes

- **Phaser 3.60** with `Phaser.AUTO` renderer (WebGL preferred, Canvas fallback).
- All obstacle/projectile graphics use **object pooling** to avoid GC pressure.
- Fonts are loaded with `media="print"` swap for zero render-blocking.
- Service worker caches all JS/CSS for instant repeat loads.
- Canvas uses `FIT` scale mode — renders at native 960×540 regardless of screen size.

---

*Built with Phaser 3, Tailwind CSS, and Vanilla JS — no build tools required.*
