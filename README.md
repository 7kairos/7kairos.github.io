# Khloe Sakai’s portfolio

A React portfolio with live Troy weather, case studies, community and leadership roles, an interactive About receipt.

## Run locally

Use Node.js 24 LTS.

```sh
npm ci
npm run dev
```

Open the local URL printed in the terminal. The local visit counter resets when the dev server restarts.

## Edit the site

| File | Content |
| --- | --- |
| `src/content.json` | Introduction, majors, activity, weather location, and leadership roles |
| `src/case-studies.json` | Case-study writing and carousel images |
| `src/main.jsx` | Home page sections and their interactions |
| `src/receipt.jsx` and `src/ToolTiles.jsx` | About receipt, social links, and the interactive tool tiles |
| `src/ReceiptCollage.jsx` | Sketches and photo placeholders |
| `src/sounds.js` | Click and printer sound effects |
| `src/style.css` | Shared styles, home layout, and section animation |
| `src/receipt.css` | Printer, paper feed, and collage |
| `src/assets/receipt/` | Sketch artwork |
| `server/worker.js` and `drizzle/` | Shared visit counter and migrations |

To move the weather location, update its label, latitude, longitude, and time zone together. Weather data comes from [Open-Meteo](https://open-meteo.com/).

## Put it on GitHub

Copy the extracted files into the root of your repository, including `.github` and `.gitignore`. Commit and push the source files. Build output is generated from the lockfile.

### GitHub Pages

1. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Open **Actions → Deploy to GitHub Pages** and choose **Run workflow**.

The workflow runs on pushes to `main` or on demand and publishes `dist/client`. It works for both a user site such as `7kairos.github.io` and a project site under a repository path. GitHub Pages serves static files, so this build displays `order #—` on the receipt. [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

### Cloudflare Worker and visit counter

The Worker provides the visit counter in D1. If you already have the visit-counter database, use its existing ID. Historical migrations are retained to avoid changing existing migration history.

1. Sign in with `npx wrangler login`. If you need a database, run `npx wrangler d1 create khloe-portfolio-visits`.
2. Paste the returned database ID into `wrangler.jsonc`.
3. Run the migration, build, and deploy.

```sh
npx wrangler d1 migrations apply khloe-portfolio-visits --remote
npm run build
npx wrangler deploy
```

The Worker can serve the whole site. [Cloudflare D1 setup](https://developers.cloudflare.com/d1/get-started/)

## Credits

The custom typing and print effects were inspired by [Motion Natural Typing](https://motion.dev/examples/js-typewriter-natural-typing) and [React Bits Pro Receipt Printer](https://pro.reactbits.dev/docs/components/receipt-printer). The weather illustration was inspired by [React Bits Pro Stipple Gradient](https://pro.reactbits.dev/docs/components/stipple-gradient).

The About tools take inspiration from [FloatTileInteractive](https://framer.com/m/Floattileinteractive-dtzC2x.js@XSw0YQzaCDe2afR4yMs0). The tool icons are from [Simple Icons](https://simpleicons.org/).
