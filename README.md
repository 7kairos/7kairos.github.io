# Khloe Sakai’s portfolio

A React portfolio with live Troy weather, case studies, community and leadership roles, an interactive About receipt, and a sketchbook guestbook.

## Run locally

Use Node.js 24 LTS.

```sh
npm ci
npm run dev
```

Open the local URL printed in the terminal. The local visit counter resets when the dev server restarts. Guestbook notes use a local SQLite database under `node_modules/.cache/`.

## Edit the site

| File | Content |
| --- | --- |
| `src/content.json` | Introduction, majors, activity, weather location, and leadership roles |
| `src/case-studies.json` | Case-study writing and carousel images |
| `src/main.jsx` | Home page sections and their interactions |
| `src/receipt.jsx` and `src/ToolTiles.jsx` | About receipt, social links, and the interactive tool tiles |
| `src/reviews.jsx`, `src/reviews.css`, and `src/Sketchboard.jsx` | Guestbook, pinned notes, and drawing controls |
| `src/ReceiptCollage.jsx` | Sketches and photo placeholders |
| `src/sounds.js` | Click and printer sound effects |
| `src/style.css` | Shared styles, home layout, and section animation |
| `src/receipt.css` | Printer, paper feed, and collage |
| `public/flower-postage-stamp.png` and `src/assets/receipt/` | Reviews stamp and sketch artwork |
| `server/worker.js` and `drizzle/` | Shared visit counter, guestbook API, and migrations |

To move the weather location, update its label, latitude, longitude, and time zone together. Weather data comes from [Open-Meteo](https://open-meteo.com/).

## Put it on GitHub

Copy the extracted files into the root of your repository, including `.github` and `.gitignore`. Commit and push the source files. Build output is generated from the lockfile.

### GitHub Pages

1. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Open **Actions → Deploy to GitHub Pages** and choose **Run workflow**.

The workflow runs on pushes to `main` or on demand and publishes `dist/client`. It works for both a user site such as `7kairos.github.io` and a project site under a repository path. GitHub Pages serves static files, so this build displays `order #—` on the receipt. [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

### Cloudflare Worker and shared guestbook

The Worker provides the visit counter and stores guestbook posts in D1. If you already have the visit-counter database, use its existing ID and apply the new migration.

1. Sign in with `npx wrangler login`. If you need a database, run `npx wrangler d1 create khloe-portfolio-visits`.
2. Paste the returned database ID into `wrangler.jsonc`.
3. Run the migration, build, and deploy.

```sh
npx wrangler d1 migrations apply khloe-portfolio-visits --remote
npm run build
npx wrangler deploy
```

The Worker can serve the whole site, with shared posts available immediately at its `/reviews/` page. [Cloudflare D1 setup](https://developers.cloudflare.com/d1/get-started/)

To keep using **GitHub Pages** for the site and use the Worker just for shared reviews:

1. Set `GUESTBOOK_SITE_ORIGIN` in `wrangler.jsonc` to your Pages site's origin if it differs from `https://7kairos.github.io`. Use the scheme and hostname without a path or trailing slash.
2. After deploying the Worker, set the GitHub repository's **Settings → Secrets and variables → Actions → Variables → New repository variable**. Name it `VITE_GUESTBOOK_API_URL` and use the full Worker URL ending in `/api/guestbook`, for example `https://khloe-portfolio.example.workers.dev/api/guestbook`.
3. Rerun **Deploy to GitHub Pages**. The workflow reads that variable at build time.

With the variable empty, the Reviews page runs in local preview mode and labels notes as browser-only. Preview notes stay in that browser when shared posting is enabled. Shared posts are public and can be removed by row ID in the Cloudflare D1 console.

## Credits

The custom typing and print effects were inspired by [Motion Natural Typing](https://motion.dev/examples/js-typewriter-natural-typing) and [React Bits Pro Receipt Printer](https://pro.reactbits.dev/docs/components/receipt-printer). The weather illustration was inspired by [React Bits Pro Stipple Gradient](https://pro.reactbits.dev/docs/components/stipple-gradient).

The About tools and guestbook interactions take inspiration from [FloatTileInteractive](https://framer.com/m/Floattileinteractive-dtzC2x.js@XSw0YQzaCDe2afR4yMs0), [Paper Crumple Form](https://www.framer.com/marketplace/components/paper-crumple-form/), and [Peelable Stickers](https://www.framer.com/marketplace/components/peelable-stickers/). The tool icons are from [Simple Icons](https://simpleicons.org/).
