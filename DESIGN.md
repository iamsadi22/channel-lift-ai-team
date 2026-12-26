# Design: Channel Lift AI team prototype

How this prototype looks, behaves and talks. Read it before changing a screen. The real product's design rules are in
`../channel-lift/DESIGN.md`; this file adds what is specific to the AI team idea.

## The idea in one line

Each store gets a team of named AI employees. The owner only chats and approves; the team works on its own and hands
work to each other. Channel Lift sells an outcome, not a tool.

## Product rules

- **The core team is included from day one.** Lifty (head of commerce), Gia (Google Shopping), Theo (catalog and
  stock) and Penny (sales and profit) come with every plan. Marketplace employees (Mika, Sage, Iris, Eddie, Otto) are
  optional.
- **Never push hiring at signup or during setup.** Hire ideas appear only after setup, on Growth ideas, and always go
  through the marketplace so the owner approves the price.
- **The owner decides; the team proposes.** Each permission is quiet (do it), tell (do it and tell me, with undo) or
  ask (wait for my approval). Prices, money, first publish, removing products, hiring and new channels are locked to
  ask.
- **Be honest.** No promises of revenue, clicks, profit or timing. Label demo numbers as sample data and any forecast
  as Estimated. Say what is missing (for example a cost price) instead of guessing.
- **Don't invent capabilities.** No presence dots, blocked states, speech-to-text or backend features the real product
  doesn't plan.

## Look

- Only Channel Lift's own `packages/ui` components, tokens and Tailwind preset. No raw colours or other UI libraries.
- Light theme only. Lavender page background (`bg-surface-page`), white surfaces, blue (`primary`) for actions.
- Each employee has a cartoon character avatar in Channel Lift colours (`Avatar` in `src/ui.tsx`). The owner is a
  letter in a dark circle.
- Store sources (Shopify, WooCommerce, CSV, XML, Google Sheet) use the design system's `SourceIcon`, with the real
  logos. There is no Google Sheets logo file; `sheet` uses the green grid glyph.
- Quiet by default: muted status text, no progress bars on lists, no decoration that carries no information.

## Layout

- At most two columns: the app sidebar and one content area. Metric grids have at most two columns.
- **Team chat is the one exception.** On desktop: the app sidebar shrinks to an icon strip, then the teammate list,
  then the conversation. On mobile: either the list or one conversation, with a back button and ☰ for the menu.
- Responsive at 1440, 1024 and 375 with no sideways scroll.

## Where things live

Each job shows up in one place and links to the others, so nothing is copied into separate records.

| Page | What it is for |
|---|---|
| Home | Lifty's briefing, the top 3 decisions, revenue and profit, sales at risk, recent activity |
| Approvals | Changes ready to make now, waiting for the owner's decision |
| Growth ideas | Longer-term proposals with no urgency: a hire, a new country, a new channel |
| Team chat | Asking, discussing and giving instructions; one conversation per teammate plus Team chat for everyone |
| Activity | What happened and where each job stands, one expandable row per job |
| Performance | Revenue and profit, with the period, comparison and how fresh the data is |
| AI team, AI Marketplace | Profiles and permissions; optional employees |
| Products, Orders, Sales channels | The store's own data |

## Patterns

- **Review drawer** (`ApprovalDrawer`): why, evidence, now and after, affected products, then Approve, Dismiss and
  Snooze until tomorrow. Locked kinds say so. After Approve, a short success screen.
- **Decision rows** open the drawer; lists never approve in one click.
- **Jobs** group tasks, handoffs and updates by a `job` key. A row shows the outcome, who leads, who helped, the state,
  the latest result and the next action. "View history" opens the steps in place.
- **Activity rows in chat** are muted, with a chevron, and open their result.
- **Suggestions** sit as buttons under the latest reply.
- **Growth ideas** show who suggests it, why (from the store's own data), what it takes, and Explore, Not now and
  Dismiss.

## Copy

- Sentence case. Short sentences. Channel Lift's words: store, product, feed, channel, order.
- Write as a team at work, not a project tool: no "tickets", "sprints" or "boards".
- Feed creation is not Google publication. Say "feed ready" until the owner connects Google and approves publishing.
- "Dismissed", not "Declined". Greet by first name ("A S M Nasim" becomes "Nasim").
- No prototype notes on the sign-up and log-in screens.

## States

Every screen handles loading, empty and error; check them with `?state=loading`, `?state=empty` and `?state=error`.
Also covered: a large catalog import (`?catalog=large`, 8,500 products read in batches; the owner can move on while
it runs), a partial import failure, success after approval, and Away mode (Settings → Away mode).

## How the demo runs

- Sample data is in `src/data.ts`. State lives in the browser's localStorage (`src/store.tsx`); bump its key when the
  seed shape changes. Settings → Restart demo clears it.
- A 5-second timer moves running tasks forward and posts their results to chat and Activity.
- Two tabs of the prototype share one saved state and overwrite each other. Use one tab while testing.
