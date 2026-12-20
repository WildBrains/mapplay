# Map Play web pages

Served at https://wildbrains.github.io/mapplay/ by GitHub Pages (built by `.github/workflows/pages.yml` on every push to `main`).

- `public/`: the policy, terms and support pages, copied as they are. Their URLs are in the App Store listing: don't rename them.
- `src/pages/r/`: the shared-route viewer, `/mapplay/r/#1.<mode>.<points>`. The route sits in the URL fragment, which never reaches a server. Format: `src/lib/routeLink.js` (the iOS app has the same codec in `RouteLink.swift`).

```bash
npm ci && npm test && npm run build && npx astro preview
```
