# Design: Channel Lift AI team prototype

How this prototype looks, behaves and talks. Read it before changing a screen. The real product's design rules are in
`../channel-lift/DESIGN.md`; this file adds what is specific to the AI team idea.

## The idea in one line

Each store gets a team of AI agents, named by their job. The owner only chats and approves; the team works on its own and hands
work to each other. Channel Lift sells an outcome, not a tool.

## Product rules

- **The core team is included from day one.** Lifty (leads the team), the Catalog Specialist,
  Feed Specialist, Ads Analyst, Order & Stock Specialist and Profit Analyst come with every plan. The Instagram Specialist, Product SEO Writer, Market
  Analyst, eBay Specialist and Price Analyst can be added, and the owner can create agents of their own.
- **Setup can be left at any time.** The account menu in its header has Skip setup and Log out. Answers are saved; until setup is finished, Today offers
  Continue setup and every other page says the data is a sample.
- **Never push extra agents at signup or during setup.** Ideas for one appear only after setup, on Growth ideas, and always go
  through AI Marketplace so the owner approves the price.
- **The owner decides; the team proposes.** Each permission is quiet (do it), tell (do it and tell me, with undo) or
  ask (wait for my approval). Prices, money, first publish, removing products, adding agents and new channels are locked to
  ask.
- **Be honest.** No promises of revenue, clicks, profit or timing. Label demo numbers as sample data and any forecast
  as Estimated. Say what is missing (for example a cost price) instead of guessing.
- **Don't invent capabilities.** No blocked states, speech-to-text or backend features the real product
  doesn't plan.

## Look

- Only Channel Lift's own `packages/ui` components, tokens and Tailwind preset. No raw colours or other UI libraries.
- Light theme only. Lavender page background (`bg-surface-page`), white surfaces, blue (`primary`) for actions.
- Each agent is a robot face in Channel Lift colours that carries the tool of its job (`src/Avatar.tsx`); Lifty is the
  green-to-blue brand robot, a group shows up to four faces, and the owner is a letter. The dot says what the agent does now:
  green available, blue working, grey ready to start.
- Store sources (Shopify, WooCommerce, CSV, XML, Google Sheet) use the design system's `SourceIcon`, with the real
  logos. There is no Google Sheets logo file; `sheet` uses the green grid glyph.
- Quiet by default: muted status text, no progress bars on lists, no decoration that carries no information.

## Layout

- At most two columns: the app sidebar and one content area. Metric grids have at most two columns.
- **Team chat is the one exception.** On desktop: the app sidebar shrinks to an icon strip, then the list of chats,
  then the conversation. The details of who you talk to stay closed until the owner opens them (name or ⋯ in the header): beside the chat
  from 1280, over it below that. On mobile: either the list or one
  conversation, with a back button and ☰ for the menu.
- Responsive at 1440, 1024 and 375 with no sideways scroll.

## Where things live

Each job shows up in one place and links to the others, so nothing is copied into separate records.

| Page | What it is for |
|---|---|
| Today | The first page. It has three versions, see Patterns: setup skipped, setup just finished, and the daily briefing |
| Approvals | Changes ready to make now, waiting for the owner's decision |
| Growth ideas | Business goals with no urgency. Each step is a real job or an agent to add; the owner can put one goal first |
| Team chat | Asking, discussing and giving instructions; one chat per agent, the Store team for everyone, and the owner's own groups |
| Live operations | Watching the team as a board (up next, working now, needs you, done) or as a list |
| Performance | Revenue and profit, with the period, comparison and how fresh the data is |
| Agents | The team the owner has: each agent's page, groups, house rules, and creating an agent of their own |
| AI Marketplace | Ready-made specialists to add, with their price and why Lifty recommends one |
| Products, Orders, Sales channels | The store's own data |

## Patterns

- **Today** (`src/screens/Today.tsx`) is one screen for every owner: a small line, a title, one big field with a suggested question (Tab takes it), one
  strip with the news that matters most, four cards and a "Try" row. What fills it follows where the owner is. *Setup skipped*: goals and
  a product source, no numbers and no decisions; a goal or source leads into setup, which remembers it. *Setup finished*: the next steps, each a
  real job, then the list of first steps and what happens next; no comparisons, because there is no history yet. *Active*: how many decisions wait
  (it leads to them), jobs to hand out, the numbers, then "Needs your attention" beside the work of the team. The dashed "Demo" menu
  switches between the three for presenting; it is not part of the product.
- **Review drawer** (`ApprovalDrawer`): why, evidence, now and after, affected products, then Approve, Dismiss and
  Snooze until tomorrow. Locked kinds say so. After Approve, a short success screen.
- **Decision rows** open the drawer; lists never approve in one click.
- **Live operations** groups tasks, handoffs and updates by a `job` key (`src/work.ts`) and shows them as a board (`src/screens/LiveBoard.tsx`,
  the default) or a list; the choice is remembered. Cards can't be dragged: agents do the work, so a card glides to the next column only when
  the job itself moves on. "Up next" holds automations, snoozed decisions and jobs that wait for results; "Needs you" is the only coloured
  column and opens the decision in place; "Done" shows the newest four. Four columns from 1280px, two by two on a tablet, tabs on a phone.
  In the list, a running job is a card with its agents, current step and progress
  (jobs from Team chat move on the same clock); a finished one is a single line, newest first, that opens every step, the helpers and the
  products in a drawer. With nothing running it offers a job to start and shows the automations that come next. Requests typed in a chat stay there.
- **Menu** (`src/Shell.tsx`, `src/AccountBar.tsx`): store switcher and search on top, then the pages; settings, notifications, account and the
  fold button in one row at the bottom. The switcher, bell and account menu are the product's own components. Every store keeps its own team,
  chats, decisions and progress (`shelf` in the store); name, email and companies belong to the account. A new store starts in the setup chat.
  The demo store is always there, says so in a bar, and never touches the owner's stores.
- **Search** (`src/Search.tsx`, Cmd or Ctrl + K) finds pages, agents, products and orders of the open store; the last row hands the question to Lifty.
- **Calling a teammate** (setup chat, `src/TeamRun.tsx`): a quiet "Lifty invited Catalog Specialist to the chat" line, an @mention with
  the request, then the agent's own card with its steps ticking off, then their answer. Agents can call each other,
  and two can work side by side. Only call an agent who has work: the Profit Analyst stays out when the source has no orders.
- **Live preview in setup** (`src/StorePreview.tsx`): from the connect question on, the owner's store sits beside the chat with Channel Lift
  in the middle and the sales channels and accounts on the right (one row on a phone). A dotted line turns solid when something is connected;
  dots run outward when products go out and inward when we only read. Below it the store climbs one step for every result, next to the number
  of listings on the channels. It reads the same script as the chat, so every movement stands for real work; nothing moves for decoration.
- **Setup goes on to the first result**: once the feed is built, the Google job starts in the setup chat (last details, Lifty's check,
  connect, the owner's yes, Google's answers), then the other jobs are offered as next steps. They are the same runs as in Team chat, so
  leaving for Today never loses one. `src/boards.ts` says what each scene means for the channels and the climb.
- **Jobs in Team chat** (`src/jobs.ts`): the owner starts one from a card on Today or in Team chat, or by typing it. Lifty
  calls the right agents, they hand work to each other, and the job stops at every decision that belongs to the owner.
  Waiting decisions also show on Today and Approvals. A change shows old next to new with Undo. Jobs go on while the owner
  is on another page. Buttons such as "Show the next day" only move the demo clock.
- **Activity rows in chat** are muted, with a chevron, and open their result.
- **Details beside a chat** (`src/AgentDetails.tsx`): About (the owner's instructions, what it may do alone, skills, accounts), Work and
  Settings; for a group Members, Store record and Settings. "Process" on a piece of work opens its steps in the same place.
- **Creating** (`src/Create.tsx`): describe an agent or start from an example, check it, and its chat opens. Groups and automations sit in
  the same dialog. The examples and their answers are in `src/agents.ts`; an agent without a prepared answer says so.
- **Answers follow the store**: `answer()` in `src/agents.ts` uses the live counts and jobs, so a chat never contradicts another page.
- **Suggestions** sit as links with ↗ under the latest reply.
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
- A 5-second timer moves running tasks forward and posts their results to chat and Live operations.
- Two tabs of the prototype share one saved state and overwrite each other. Use one tab while testing.
