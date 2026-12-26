# Channel Lift AI team (prototype)

A clickable prototype of Channel Lift as a team of AI employees. The owner signs up, chats with Lifty, approves decisions and watches the team work. Everything uses sample data; nothing is connected or charged.

Plain static files, no build step: `index.html`, `styles.css`, `data.js` (all sample data), `app.js`, `assets/`.

## The team

| Name | Job | Plan |
|---|---|---|
| Lifty | Head of Commerce: plans, settles conflicts, daily standup, suggests hires and channels | Included |
| Gia | Google Shopping manager | Included |
| Theo | Catalog & stock manager | Included |
| Penny | Sales & profit analyst | Included |
| Mika | Meta Shop & Ads manager | $19/mo |
| Sage | Product SEO writer | $19/mo |
| Iris | Market intelligence | $20/mo |
| Eddie | eBay marketplace manager | $24/mo |
| Otto | Pricing watcher | $15/mo |

Prices are samples. Change names, roles, products and approvals in `data.js`.

## Screens

Sign up → setup chat with Lifty (connect store, team proposal) → Office (standup, Lifty's suggestions, team board, activity with Undo) → Approvals → Team chat and DMs → Team → employee profile with permissions → Hire marketplace → Products → Orders. "Restart demo" in the sidebar starts over. Progress is kept in the viewer's browser only.

## Run locally

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Then open http://127.0.0.1:8765.

## Deploy to Vercel

```bash
npx vercel deploy --prod
```

Run it in this folder. It asks you to log in the first time; accept the defaults (no framework, no build command, output is this folder). Or push the folder to a GitHub repo and import it at vercel.com/new.

Vercel's free Hobby plan is for personal, non-commercial use. For a company demo, Cloudflare Pages or Netlify are also free and accept this folder as is (drag and drop works on both).
