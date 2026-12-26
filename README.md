# Channel Lift AI team: prototype v2

A clickable prototype of Channel Lift as a team of AI employees. The owner only chats and approves.
Sample data only: Northwind Outdoor is not a real store. Not part of the Channel Lift codebase.

Built with React and Channel Lift's own `packages/ui` components, tokens and Tailwind preset, imported from the
repo next to this folder (`../channel-lift`). Nothing in the repo is changed, and nothing new is installed:
it uses the repo's own Vite, Tailwind and React.

## The team
| Who | Job | How they come |
|---|---|---|
| Lifty | Head of Commerce | In the plan |
| Gia | Google Shopping manager | In the plan |
| Theo | Catalog & stock manager | In the plan |
| Penny | Sales & profit analyst | In the plan |
| Mika, Sage, Iris, Eddie, Otto | Meta, Product SEO, market intelligence, eBay, prices | AI Employee Marketplace, €15–24/month (sample prices) |

Live demo: https://dist-zeta-ecru-3h700wdvc8.vercel.app

How it looks, behaves and talks: [DESIGN.md](DESIGN.md).

## Screens
Sign up or log in → setup chat with Lifty (no hiring) → Home → Approvals → Growth ideas → Team chat → Activity →
Performance → Products, Orders, Sales channels → AI team (profiles and permissions) → AI Marketplace → Settings.

Edit the sample data in `src/data.ts`. State is kept in the browser (localStorage); Settings → Restart demo clears it.

Demo switches: `?state=loading`, `?state=empty`, `?state=error` and `?catalog=large` (8,500 products). Settings →
Prototype links to them and can show a partial import failure.

## Setup
This folder must sit next to a checkout of the Channel Lift repo, with its dependencies installed:

```
Lab/
  channel-lift/            # the repo, after npm install
  channel-lift-ai-team/    # this folder
```

## Run locally
```bash
npm run dev       # http://127.0.0.1:8766, live reload
npm run build     # writes dist/
npm run preview   # serves dist/ at http://127.0.0.1:8767
```

## Deploy
A host can't build this folder on its own, because the components come from the repo. Build here, then deploy `dist/`:

```bash
npm run deploy    # builds, then deploys dist/ to the existing Vercel project
```

The build empties `dist/`, so the Vercel project link lives in `.vercel/` at this folder's root (not in git) and
`npm run deploy` copies it in. On a new machine, run `npx vercel link` here once to recreate it.

Vercel's free Hobby plan is for personal, non-commercial use. Netlify (`npx netlify deploy --dir dist --prod`) and
Cloudflare Pages are free for commercial use too. The app uses hash links, so it needs no server rewrites.
Deploy at the domain root: the Channel Lift logo loads from `/channel-lift-logo.svg`.

`v1/` holds the first, rejected version.
