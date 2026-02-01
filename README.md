# TabTamer

Library-shelves UI for saving and sharing “tab packs” on mobile.

- Capture links via the **PWA Web Share Target** (install the app, then share a link into TabTamer)
- Organize packs with tags + search
- Offline-first storage via **IndexedDB**
- Share packs via a lightweight **hash link** (best for small packs) or Export/Import JSON

## Local dev

### Frontend

```bash
cd frontend
npm install
npm run start
```

Open: http://localhost:4200

### Notes

- This repo is **frontend-only** (GitHub Pages hosts static Angular).
- For GitHub Pages routing, the app uses **hash-based routing**.

## Deploy

GitHub Actions builds Angular and deploys to GitHub Pages.
