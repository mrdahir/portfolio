# Bahdon Dahir — Portfolio

A single-page portfolio site. Static HTML/CSS/JS, no build step, deploys free on GitHub Pages.

```
portfolio/
├── index.html          # the page
├── assets/
│   ├── style.css       # all styling (dark-first, light theme, responsive)
│   └── main.js         # theme toggle, scroll reveal, header state
├── .nojekyll           # tell GitHub Pages to serve files as-is
└── README.md
```

## Edit before publishing

All personal content lives in `index.html`. Search for these and replace:

| What | Where |
|------|-------|
| Name / wordmark (`Bahdon Dahir`, `BD`) | `<title>`, `.wordmark`, hero, footer |
| Email | `#contact` → `mailto:` link |
| GitHub URL | `#contact` → currently `https://github.com/mrdahir` |
| LinkedIn URL | `#contact` → currently `#` (placeholder) |
| Project descriptions | `<section id="work">` |
| Stats row (`4`, `2`, `1k+`) | hero `.stat-row` |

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
