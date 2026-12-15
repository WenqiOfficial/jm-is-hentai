<div align="center">
  <img src="assets/readme_banner.jpg" alt="Hentai Station Banner" width="100%" style="border-radius: 12px; margin-bottom: 20px;">

  # 🚉 Hentai Station
  
  **A cross-platform manga proxy and conversion platform built with Vite and Cloudflare Workers**
  
  <p align="center">
    <img src="https://img.shields.io/badge/Vite-8.1.4-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Cloudflare_Workers-Proxy-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Workers" />
    <img src="https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square" alt="License" />
  </p>

  <p>
    Provides fast metadata retrieval and one-click transfer between JMComic IDs and other major galleries like E-Hentai, PicACG, and nHentai.
  </p>

  <p align="center">
    <b>English</b> | <a href="README.md">简体中文</a>
  </p>
</div>

---

## ✨ Features

- 🔍 **Search** by JMComic ID, E-Hentai keyword or gallery URL, PicACG keyword, or nHentai keyword, ID or gallery URL. The home page displays the first match.
- 🚄 **Cross-platform transfer** searches the other three platforms by title. Switch tabs or edit the keyword to see matching comics.
- 🌍 **Automated Tag Translation**: Powered by the `EhTagTranslation` engine, supporting translation between Chinese, English, and Japanese, with local IndexedDB caching and silent hot updates.
- 🛡️ **Local sessions** let each user sign in with their own PicACG account. The Worker does not store credentials.
- 🎨 **Modern UI**: Fluid glassmorphism UI with responsive layouts, incorporating performance fallbacks via `prefers-reduced-motion` and smart NSFW blur protection.

---

## 📸 Screenshots

<div align="center">
  <img src="assets/ui_mockup.jpeg" alt="UI Mockup" width="85%" style="border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
</div>

---

## 🚀 Deployment & Usage

The project is split into the frontend (`frontend`) and the backend proxy (`worker`).

### Search modes

Main searches and transfers share a single setting. New users start in Auto. The app keeps existing Direct and API preferences and leaves current results visible when you change modes.

| Mode | Request handling |
| --- | --- |
| Auto | Connect directly when supported and use the API if the connection fails or direct access is unavailable. Empty results, rate limits and expired sessions do not trigger a retry through the API. |
| Direct | Contact the original site only. If direct access fails, show a link to the site's search page or gallery. This mode skips the Worker and the cover proxy. |
| API | Use the Worker for searches and details. PicACG forwarding still requires consent. |

JMComic ID lookups, JMComic transfer searches and E-Hentai gallery links support direct access. E-Hentai keyword searches and nHentai lookups require the API. In Auto and API modes, covers load from the source first. Non-PicACG covers can use an image proxy for retries and color extraction.

### ☁️ One-Click Deployment (Recommended)

[![Deploy to Cloudflare Workers](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/WenqiOfficial/jm-is-hentai)

### 💻 Local Development & Manual Deployment

If you want to perform secondary development or manually deploy the project, follow these steps:

#### 1. Install Dependencies

```bash
git clone https://github.com/WenqiOfficial/jm-is-hentai.git
cd jm-is-hentai
npm install
```

#### 2. Frontend Deployment

You can host the `frontend` folder using any static hosting service (e.g., Cloudflare Pages, Vercel, Netlify).

```bash
# Start local development server
npm run dev

# Build production distribution
npm run build
```

#### 3. Backend Proxy Deployment (Worker)

Manually deploy the Worker to Cloudflare using Wrangler:

```bash
# Test the Worker locally
npm run worker:dev

# Deploy the Worker to Cloudflare
npm run worker:deploy
```

> **💡 KV Cache Optimization**:
> Before deploying the Worker, it is highly recommended to bind a `JM_CACHE` namespace in `wrangler.toml` to enable Cloudflare KV caching. This significantly reduces requests sent to upstream APIs.

---

## PicACG Sign-in and Privacy

Sign in from Settings or when you first search PicACG. The browser sends your account and password directly to the PicACG web endpoint `picaapi.part26.art`. The app saves only the session token in this browser's `localStorage`. Signing out in Settings or receiving an expired-session response removes the token and clears PicACG results.

If a direct connection fails in Auto mode or you choose API mode, the Worker can forward your token and search terms only after you grant permission. Direct mode never requests or uses forwarding permission. Permission applies only to the current page and account, and expires on reload or sign-out. The Worker does not receive your password or write tokens to logs, caches or databases.

## 🔌 Core API Endpoints

Through your deployed Worker proxy, you can call the following APIs (see `START.md` for details):

- `GET /api/jmcomic/:id` - Resolve a JMComic ID (with automated AES decryption)
- `GET /api/jmcomic/search?q={keyword}` - Search for JMComic galleries
- `GET /api/ehentai/search?q={keyword}` - Search for E-Hentai listings
- `GET /api/ehentai/gallery?gid={gid}&token={token}` - Fetch E-Hentai gallery metadata
- `GET /api/nhentai/search?q={keyword}` - Search nHentai. Append `&details=1` to include the first match's artist and tags.
- `POST /api/picacg/search` - Forward a same-origin PicACG search when the user grants permission.

---

## 💖 Contributors

Thanks to everyone who contributed to this project!

<div align="center">
  <a href="https://github.com/WenqiOfficial/jm-is-hentai/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=WenqiOfficial/jm-is-hentai" alt="Contributors" />
  </a>
</div>

---

## 🤝 Contribution & Support

Issues and Pull Requests are welcome to help improve features and fix bugs.

This project is licensed under the [MIT License](LICENSE).

---

## 🌟 Star History

[![Star History Chart](https://api.star-history.com/chart?repos=WenqiOfficial/jm-is-hentai&type=date&legend=top-left&sealed_token=s5bjTRS4fzuiKdE9McWv7GgHfpP5v0ns195NPPrZD144zB0zI-iqBkLTjXJezIQN2g5NBbq2imX46go3eMQuBSj8lMw2ChQ2Nxo5uFx_Jb8HleP7hRgUuw)](https://www.star-history.com/?type=date&repos=WenqiOfficial%2Fjm-is-hentai)

<p align="right">
  <i>✨ Developed with the assistance of Gemini</i>
</p>
