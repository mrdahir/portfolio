# Bahdon Dahir — Portfolio

A single-page portfolio site. Static HTML/CSS/JS, no build step, deploys free on GitHub Pages.

```
portfolio/
├── index.html              # the page (all text content lives here)
├── assets/
│   ├── style.css           # dark cinematic theme, glass surfaces, CSS 3D, responsive
│   ├── main.js             # nav, scroll reveal, tilt, skill filter, copy email
│   ├── scene.js            # Three.js hero + contact scenes (lazy-loaded)
│   ├── img/portrait.*      # portrait (EXIF removed)
│   └── vendor/three.module.min.js   # Three.js r170 (MIT), served locally
├── .nojekyll               # tell GitHub Pages to serve files as-is
└── README.md
```

No build step. The 3D scenes load only after the page is ready, pause when
off screen, and fall back to a CSS orb when WebGL is unavailable, data saver
is on, or the visitor prefers reduced motion (a single still frame is drawn).

## Editing content

| What | Where |
|------|-------|
| Name, headline, intro | hero in `index.html` |
| Projects | `<section id="work">` (featured `.feature` and `.card` entries) |
| Skills | `<section id="skills">`; each chip's `data-projects` lists the project numbers it filters |
| Milestones | `<section id="journey">` |
| Email, GitHub, LinkedIn | `<section id="contact">`, hero links and the JSON-LD block in `<head>` |

## Run locally

Just open `index.html` in a browser, or:

```bash
python -m http.server 8000
```

then visit http://localhost:8000

## Deploy to GitHub Pages

1. Create a repo on GitHub — e.g. `portfolio` (or `<username>.github.io` to serve it at the root domain).
2. From this folder:

   ```bash
   git init
   git add -A
   git commit -m "Initial portfolio"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo>.git
   git push -u origin main
   ```

3. On GitHub: **Settings → Pages → Build and deployment**
   - Source: **Deploy from a branch**
   - Branch: **main** / **/ (root)** → Save
4. Wait ~1 minute. The site publishes at:
   - `https://<username>.github.io/<repo>/`  (project repo), or
   - `https://<username>.github.io/`  (if the repo is named `<username>.github.io`)

Every push to `main` re-deploys automatically.

## Custom domain (optional)

Add a file named `CNAME` containing your domain (e.g. `bahdon.dev`), push, then
set the DNS records GitHub shows under Settings → Pages.
