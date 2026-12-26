// Sample data only. Northwind Outdoor is not a real store.

export type Level = 'ask' | 'tell' | 'quiet';

export interface Perm {
  id: string;
  label: string;
  level: Level;
  /** Set when the action always waits for the owner (ADR 0079 decision 3). */
  locked?: string;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  /** One line: the outcome they own. */
  outcome: string;
  inHouse: boolean;
  price?: number;
  category?: 'Channels' | 'Content & SEO' | 'Insights' | 'Pricing';
  does: string[];
  results?: string[];
  needs?: string[];
  perms: Perm[];
  firstTask?: string;
}

export const STORE = { name: 'Northwind Outdoor', domain: 'northwind-outdoor.myshopify.com', products: 248, orders: 1312, owner: 'Ada' };

const lock = 'Always asks you: Channel Lift never does this on its own.';

export const EMPLOYEES: Employee[] = [
  {
    id: 'lifty', name: 'Lifty', role: 'Head of Commerce', inHouse: true,
    outcome: 'Runs the team, plans each day and brings you only the decisions.',
    does: ['Plans the team’s work every morning', 'Settles who owns what when work overlaps', 'Writes your daily summary', 'Suggests new employees and channels when the numbers say so'],
    perms: [
      { id: 'plan', label: 'Assign work to the team', level: 'quiet' },
      { id: 'hire', label: 'Hire an employee from the marketplace', level: 'ask', locked: lock },
      { id: 'channel', label: 'Start selling on a new channel', level: 'ask', locked: lock },
    ],
  },
  {
    id: 'gia', name: 'Gia', role: 'Google Shopping manager', inHouse: true,
    outcome: 'Keeps every product live and approved on Google Shopping.',
    does: ['Builds and checks your Google feed', 'Fixes disapprovals and price mismatches', 'Pauses products that run out of stock', 'Sends new products to Google'],
    perms: [
      { id: 'fix', label: 'Fix feed errors', level: 'tell' },
      { id: 'pause', label: 'Pause out-of-stock products', level: 'tell' },
      { id: 'publish', label: 'Publish a feed for the first time', level: 'ask', locked: lock },
      { id: 'remove', label: 'Remove a product from Google', level: 'ask', locked: lock },
    ],
  },
  {
    id: 'theo', name: 'Theo', role: 'Catalog & stock manager', inHouse: true,
    outcome: 'Keeps product data complete and stock numbers true.',
    does: ['Fills missing colours, sizes and materials', 'Maps products to the right categories', 'Warns before best sellers run out'],
    perms: [
      { id: 'categories', label: 'Map products to categories', level: 'quiet' },
      { id: 'attributes', label: 'Fill missing product details', level: 'ask' },
      { id: 'stock', label: 'Send low-stock warnings', level: 'quiet' },
    ],
  },
  {
    id: 'penny', name: 'Penny', role: 'Sales & profit analyst', inHouse: true,
    outcome: 'Finds where profit leaks and where sales can grow.',
    does: ['Tracks sales, margin and profit per product', 'Finds why a product stopped selling', 'Suggests price and promotion changes'],
    perms: [
      { id: 'report', label: 'Send the weekly results', level: 'quiet' },
      { id: 'price', label: 'Change a price', level: 'ask', locked: lock },
      { id: 'promo', label: 'Start a discount', level: 'ask', locked: lock },
    ],
  },
  {
    id: 'mika', name: 'Mika', role: 'Meta & Instagram manager', inHouse: false, price: 19, category: 'Channels',
    outcome: 'Puts your products in Instagram and Facebook shops and keeps them selling.',
    does: ['Builds your Meta catalog from the same clean data', 'Keeps Instagram Shop in sync', 'Fixes Meta rejections'],
    results: ['Uses the same clean catalog as your Google feed', 'Meta reviews the catalog before it shows'],
    needs: ['Your Meta Business sign-in (you do this once)', 'Read access to products and stock'],
    perms: [{ id: 'fix', label: 'Fix catalog errors', level: 'tell' }, { id: 'publish', label: 'Publish the catalog', level: 'ask', locked: lock }],
    firstTask: 'Build your Meta catalog from 236 ready products',
  },
  {
    id: 'sage', name: 'Sage', role: 'Product SEO writer', inHouse: false, price: 19, category: 'Content & SEO',
    outcome: 'Rewrites titles and descriptions so more shoppers find you.',
    does: ['Writes titles shoppers search for', 'Rewrites thin descriptions', 'Compares how old and new titles perform'],
    results: ['Every title follows Google’s title guidelines', 'You approve every rewrite at first'],
    needs: ['Read and draft access to product text'],
    perms: [{ id: 'titles', label: 'Change product titles', level: 'ask' }, { id: 'desc', label: 'Change descriptions', level: 'ask' }],
    firstTask: 'Rewrite 140 short product titles',
  },
  {
    id: 'iris', name: 'Iris', role: 'Market intelligence', inHouse: false, price: 20, category: 'Insights',
    outcome: 'Watches competitors and demand, and tells you what to stock next.',
    does: ['Tracks competitor prices on your top products', 'Spots rising searches in your categories', 'Sends a short weekly market note'],
    results: ['Weekly note every Monday', 'Alerts when a competitor undercuts you'],
    needs: ['Read access to products and prices'],
    perms: [{ id: 'note', label: 'Send the weekly market note', level: 'quiet' }],
    firstTask: 'Find competitors for your top 20 products',
  },
  {
    id: 'eddie', name: 'Eddie', role: 'eBay seller', inHouse: false, price: 24, category: 'Channels',
    outcome: 'Lists your products on eBay and brings the orders back to your store.',
    does: ['Creates eBay listings', 'Keeps stock in sync so you never oversell', 'Brings eBay orders into Shopify'],
    results: ['A second marketplace with no extra work'],
    needs: ['Your eBay sign-in (you do this once)'],
    perms: [{ id: 'list', label: 'List new products', level: 'ask', locked: lock }, { id: 'stock', label: 'Update stock', level: 'quiet' }],
    firstTask: 'Prepare eBay listings for 60 products',
  },
  {
    id: 'otto', name: 'Otto', role: 'Price watcher', inHouse: false, price: 15, category: 'Pricing',
    outcome: 'Keeps your prices competitive without giving margin away.',
    does: ['Compares your prices with the market', 'Suggests price changes with the profit effect', 'Never goes under your minimum margin'],
    results: ['Every suggestion shows the profit effect first'],
    needs: ['Read access to prices and costs'],
    perms: [{ id: 'price', label: 'Change a price', level: 'ask', locked: lock }],
    firstTask: 'Check prices on your 50 best sellers',
  },
];

export const RECOMMENDED: Record<string, string> = {
  sage: '140 of your titles are under 40 characters. Google asks for clear titles with brand, type and key details.',
  mika: '62% of your sales are apparel and footwear, which sell well on Instagram. Your feed is already clean.',
};

export interface Approval {
  id: string;
  from: string;
  kind: 'Review' | 'Publish' | 'Price' | 'Catalog' | 'Remove' | 'Discount';
  /** Shown only before (feed-first) or after Google is connected. */
  when?: 'not-connected' | 'connected';
  /** Approve button label when it isn't "Approve". */
  cta?: string;
  /** Assumptions behind an estimate; shown in Review. */
  assumptions?: string[];
  title: string;
  why: string;
  before: string;
  after: string;
  impact: string;
  /** Permission the owner may turn to "act and tell me" from here; absent when the action is locked. */
  alwaysPerm?: string;
  /** What the employee checked; shown in the Review drawer. */
  evidence: string[];
  /** Products the change touches. */
  products: string[];
  /** The job this decision belongs to, when no task carries it (see Task.job). */
  job?: string;
  decided?: 'approved' | 'declined';
}

export const APPROVALS: Approval[] = [
  // {eligible} and {blocked} are filled from the live feed counts (feedCounts in store.tsx).
  { id: 'a0', from: 'gia', kind: 'Review', when: 'not-connected', cta: 'Mark as reviewed', job: 't14', title: 'Review your created feed', why: 'Gia created your Google Shopping feed from your Shopify catalog and checked every product against Google’s rules.', before: 'Feed created, not reviewed', after: 'Feed reviewed. Connect Google when you’re ready', impact: '{eligible} products eligible, {blocked} blocked{sofar}.', evidence: ['{total} products checked', '{eligible} eligible, {blocked} blocked{sofar}', 'Blocked products are missing a barcode or a colour'], products: ['All {total} products in your Shopify catalog'] },
  { id: 'a1', from: 'gia', kind: 'Publish', when: 'connected', title: 'Publish your Google Shopping feed', why: '{eligible} of {total} products pass all of Google’s checks. The {blocked} blocked products wait until their details are filled.', before: 'Google connected, nothing sent yet', after: '{eligible} products sent to Google for review', impact: '{eligible} products go to Google for review. Google decides when each one shows.', evidence: ['{eligible} eligible, {blocked} blocked', 'Prices and stock match your Shopify store'], products: ['Trail Runner 2', 'Alpine 30L backpack', 'Storm shell jacket', 'Head torch 400', 'and the other eligible products'] },
  { id: 'a2', from: 'penny', kind: 'Price', title: 'Lower Alpine 30L backpack to €119', why: 'Sales are down 38% since two shops started selling it for €115–€119. At €119 you still make 34% margin.', before: '€129 · 9 sold last month', after: '€119', impact: 'Estimated additional profit: €180/month.', assumptions: ['Sales recover to about 15 a month at €119', 'Competitors stay at €115–€119', 'Margin at €119 is 34%'], evidence: ['Sales: 15 → 9 a month since 2 Dec (−38%)', 'Two shops sell it for €115 and €119'], products: ['Alpine 30L backpack'] },
  { id: 'a3', from: 'theo', kind: 'Catalog', title: 'Apply colour to 4 blocked products', why: 'These are the 4 products blocked by a missing colour. Theo prepared a colour for each from its photos and title. Nothing is changed until you approve.', before: '4 products blocked: no colour', after: 'Colour applied, 4 products pass the feed checks', impact: 'Suggested by Theo, not applied yet. 4 blocked products would pass.', alwaysPerm: 'theo.attributes', evidence: ['Google needs a colour for apparel', 'Each colour was read from the product’s photos and title'], products: ['Down jacket', 'Rain trousers', 'Wool beanie', 'Softshell gloves'] },
  { id: 'a4', from: 'gia', kind: 'Remove', title: 'Remove 4 discontinued products from the feed', why: 'They have had no stock for 90 days and are marked discontinued in Shopify.', before: '4 products in the feed, marked out of stock', after: '4 products removed from the feed', impact: 'A cleaner feed. You can add them back any time.', evidence: ['No stock for 90 days', 'Marked discontinued in Shopify'], products: ['Canvas gaiters', 'Winter mitts (S)', 'Trek poles v1', 'Map case'] },
  { id: 'a5', from: 'penny', kind: 'Discount', title: 'Run 10% off winter jackets this weekend', why: 'You have 64 winter jackets in stock and the season ends in 5 weeks. Last year a weekend sale sold 40%.', before: 'Full price', after: '10% off, Friday to Sunday', impact: 'Estimated sales: €1,900 over the weekend.', assumptions: ['About 25 jackets sell, like last year’s weekend sale'], evidence: ['64 winter jackets in stock', 'Season ends in about 5 weeks', 'Last year’s weekend sale sold 40% of stock'], products: ['Down jacket', 'Storm shell jacket', 'Insulated parka'] },
];

export interface Task {
  id: string;
  who: string;
  /** What is happening, while it runs or waits. */
  title: string;
  /** What was done, once finished. */
  outcome?: string;
  /** The result or change, shown when the entry is opened. */
  result?: string;
  link?: { label: string; path: string };
  status: 'working' | 'waiting' | 'done';
  progress?: number;
  approvalId?: string;
  time?: string;
  handoff?: string;
  /** Groups tasks into one job on Activity: the id of the job's lead task. Absent means the task is its own job. */
  job?: string;
}

// Newest first. The 12 blocked products are 8 missing a barcode (t2) and 4 missing a colour (a3 / t6).
export const TASKS: Task[] = [
  { id: 't1', who: 'penny', job: 't5', title: 'Investigating the backpack sales drop', outcome: 'Investigated the backpack sales drop', result: 'Two shops sell the Alpine 30L for €115–€119 and sales fell from 15 to 9 a month. Penny suggests €119; it waits for your review.', link: { label: 'Open Penny’s chat', path: 'chat/penny' }, status: 'working', progress: 80 },
  { id: 't2', who: 'gia', title: 'Sending 8 products with new barcodes to the feed', outcome: 'Sent 8 products with new barcodes to the feed', result: 'The 8 products blocked by a missing barcode now pass the feed checks.', link: { label: 'Open products', path: 'products' }, status: 'working', progress: 30, handoff: 'Theo found the barcodes and handed them to Gia' },
  { id: 't3', who: 'theo', title: 'Mapping 31 new products to Google product categories', outcome: 'Mapped 31 products to Google product categories', result: 'Each of the 31 new products now has a Google product category in the feed.', link: { label: 'Open products', path: 'products' }, status: 'working', progress: 55 },
  { id: 't4', who: 'gia', title: 'Publish your Google Shopping feed', status: 'waiting', approvalId: 'a1' },
  { id: 't5', who: 'penny', title: 'Changing Alpine 30L backpack to €119', outcome: 'Changed Alpine 30L backpack to €119', result: 'Price updated in Shopify and in the feed.', status: 'waiting', approvalId: 'a2' },
  { id: 't6', who: 'theo', title: 'Applying colour to 4 blocked products', outcome: 'Applied colour to 4 blocked products', result: 'Colour set on Down jacket, Rain trousers, Wool beanie and Softshell gloves. All 4 now pass the feed checks.', link: { label: 'Open products', path: 'products' }, status: 'waiting', approvalId: 'a3' },
  { id: 't7', who: 'gia', title: 'Removing 4 discontinued products from the feed', outcome: 'Removed 4 discontinued products from the feed', result: 'Canvas gaiters, Winter mitts (S), Trek poles v1 and Map case are no longer in the feed.', status: 'waiting', approvalId: 'a4' },
  { id: 't8', who: 'penny', title: 'Setting up 10% off winter jackets this weekend', outcome: 'Set up 10% off winter jackets, Friday to Sunday', result: 'The discount starts Friday and ends Sunday night.', status: 'waiting', approvalId: 'a5' },
  { id: 't9', who: 'gia', title: 'Set 3 sold-out products to “out of stock” in the feed', result: 'Merino base layer, Fleece midlayer and Trail Runner 2 (size 44). They switch back to “in stock” when Shopify has stock again.', link: { label: 'Open products', path: 'products' }, status: 'done', time: '08:02' },
  { id: 't14', who: 'gia', title: 'Created your Google Shopping feed: 236 eligible, 12 blocked', result: '248 products checked. 8 are blocked by a missing barcode and 4 by a missing colour.', link: { label: 'Open sales channels', path: 'channels' }, status: 'done', time: '08:00' },
  { id: 't10', who: 'gia', title: 'Updated feed prices on 6 products to match Shopify', result: 'The feed had last week’s prices for 6 products. They now match your store.', link: { label: 'Open products', path: 'products' }, status: 'done', time: '07:58' },
  { id: 't13', who: 'theo', job: 't2', title: 'Found 8 missing barcodes on the supplier sheet', result: 'Gia asked for them at 07:52; Theo handed them back at 07:56.', link: { label: 'Open team chat', path: 'chat/team' }, status: 'done', time: '07:56' },
  { id: 't11', who: 'theo', title: 'Sent you a low-stock alert: camping stove, 8 left', result: 'It sells about 3 a day, so stock lasts under 3 days.', link: { label: 'Open Theo’s chat', path: 'chat/theo' }, status: 'done', time: '07:45' },
  { id: 't12', who: 'lifty', title: 'Assigned today’s work to Gia, Theo and Penny', result: 'Feed checks for Gia, missing details for Theo, the backpack drop for Penny.', link: { label: 'Open team chat', path: 'chat/team' }, status: 'done', time: '07:00' },
  { id: 't15', who: 'penny', title: 'Matched yesterday’s orders against stock', result: 'Every order matched the stock change in Shopify.', link: { label: 'Open orders', path: 'orders' }, status: 'done', time: '06:40' },
];

/** job: the Task.job key (or task id) this event belongs to. */
export interface Op { id: string; who: string; to?: string; title: string; text?: string; at: string; job?: string }

/** What the team handed each other this morning, newest first. */
export const OPS: Op[] = [
  { id: 'o6', job: 't5', who: 'penny', to: 'you', title: 'Price idea ready', text: 'The Alpine backpack is undercut by two shops. Suggesting €119.', at: '08:10' },
  { id: 'o5', job: 't9', who: 'gia', title: 'Set 3 sold-out products to “out of stock” in the feed', text: 'Merino base layer, Fleece midlayer and Trail Runner 2 (size 44). They switch back when Shopify has stock again.', at: '08:02' },
  { id: 'o4', job: 't14', who: 'gia', to: 'you', title: 'Created your Google Shopping feed', text: '236 of 248 products are eligible. 12 are blocked: 8 missing a barcode, 4 missing a colour.', at: '08:00' },
  { id: 'o4m', job: 't10', who: 'gia', to: 'you', title: 'Owned a mistake: old prices on 6 products', text: 'For 3 days the feed missed a bulk price change. Gia fixed it and now compares every price before each upload.', at: '07:59' },
  { id: 'o3', job: 't2', who: 'theo', to: 'gia', title: 'Barcodes found', text: 'All 8 missing barcodes found on the supplier sheet.', at: '07:56' },
  { id: 'o2', job: 't2', who: 'gia', to: 'theo', title: 'Missing barcodes', text: '8 products can’t go to Google without a barcode.', at: '07:52' },
  { id: 'o1', job: 't12', who: 'lifty', title: 'Planned today’s work', text: 'Google feed for Gia, missing details for Theo, the backpack drop for Penny.', at: '07:00' },
];

export const WEEK: Record<string, string> = {
  lifty: '12 tasks planned, 2 conflicts settled',
  gia: '41 feed errors fixed, 3 products paused',
  theo: '64 products completed, 2 stock warnings',
  penny: '2 sales drops explained, 1 price idea',
};

/** kind 'activity': work the team did on its own, shown as a compact row. */
/** kind 'mistake': an employee owns something they got wrong. offer: a permission key the employee asks to act on without asking (answered once). */
export interface Message { id: string; from: string; to?: string; text: string; at: string; approvalId?: string; evidence?: string[]; kind?: 'activity' | 'mistake'; offer?: string }

export const CHAT: Record<string, Message[]> = {
  team: [
    { id: 'm1', from: 'lifty', at: '07:00', text: 'Good morning, team. Today: Gia gets the Google feed ready, Theo fills the missing details, Penny looks into the backpack drop.' },
    { id: 'm2', from: 'gia', to: 'theo', at: '07:52', text: '8 products have no barcode, so Google won’t show them. Can you find them?', evidence: ['Google rule: apparel needs a GTIN or brand + MPN', 'Affected: Trail Runner 2 (4 sizes), Storm shell jacket (4 sizes)'] },
    { id: 'm3', from: 'theo', to: 'gia', at: '07:56', text: 'Found all 8 on the supplier sheet. Handing them back to you.', evidence: ['Source: supplier price list, 12 Dec', 'Every barcode passed the check-digit test'] },
    { id: 'm4', from: 'penny', to: 'you', at: '08:10', text: 'The Alpine backpack is undercut by two shops. I have a price idea for you.', approvalId: 'a2', evidence: ['Sales: 15 → 9 a month since 2 Dec (−38%)', 'Two shops sell it for €115 and €119', 'At €119 your margin is 34%'] },
  ],
  lifty: [{ id: 'l1', from: 'lifty', at: '07:01', text: 'Your summary is on Home every morning. Ask me anything about the store or the team.' }],
  gia: [{ id: 'g0', from: 'gia', at: '07:59', kind: 'mistake', text: 'I got this wrong. For 3 days, 6 products showed last week’s prices on Google. Your price change came in as a bulk import, and I only re-read prices on products that changed one by one. I fixed the 6 prices at 07:58. From now on I compare every feed price with Shopify before each upload. Tomorrow at 08:00 I’ll check that all 248 prices match and tell you.', evidence: ['Wrong since: 21 Dec, after the bulk price import', 'Affected: 6 products, all now match Shopify', 'Orders at the old price: none (checked against Shopify)'] }, { id: 'g1', from: 'gia', at: '08:00', text: 'I created your Google Shopping feed: 236 products are eligible, 12 are blocked. Have a look when you have a minute.', approvalId: 'a0' }],
  theo: [{ id: 'th1', from: 'theo', at: '07:46', text: 'Camping stove is down to 8. It sells about 3 a day, so you have under 3 days left.' }],
  penny: [{ id: 'p1', from: 'penny', at: '08:11', text: 'Last 7 days: €8,940 revenue, €3,110 profit. Both up on last week.' }],
};

export const REPLIES: Record<string, [RegExp, string][]> = {
  lifty: [[/hire|employee|team/i, 'Your team covers your feed, catalog and profit. I keep longer-term ideas in Growth ideas, including one about selling on Instagram with Mika. Nothing there needs a decision; have a look when you have time.'], [/today|plan|summary/i, 'Today: a few decisions wait for you on Home. Reviewing your created feed matters most.'], [/away|holiday|vacation|leave/i, 'Turn on Away mode in Settings. I’ll show you what the team does alone and what waits for you, before you go.'], [/rule/i, 'Add house rules on the AI team page, like “never below 30% margin”. Every employee checks them before suggesting anything.']],
  gia: [[/google|feed|publish/i, 'Your feed is created: 236 products are eligible, 12 are blocked by a missing barcode or colour. Nothing goes to Google until you connect it and say yes.'], [/error|disapprov/i, 'No open errors right now. I fixed 41 this week.']],
  theo: [[/stock/i, 'Three products are low: camping stove (8), trail socks (12), head torch (15). I will warn you before they run out.'], [/colou?r|detail|attribute/i, '4 products are blocked by a missing colour. I prepared a colour for each from the photos; nothing changes until you approve.']],
  penny: [[/profit|margin/i, 'Profit last 7 days: €3,110, up 7%. Best margin: Merino base layer. Lowest: the camping stove.'], [/sales|revenue|backpack/i, 'Revenue last 7 days: €8,940, up 12%. The Alpine backpack is the one product falling.']],
};

/** A longer-term proposal with no urgency. Numbers in why are sample data; estimate is always labelled Estimated. */
export interface Idea {
  id: string;
  from: string;
  title: string;
  why: string;
  takes: string;
  estimate?: string;
  /** Next step outside the chat, such as the marketplace hire flow (which still asks for the price). */
  next?: { label: string; path: string };
  /** Hidden once this employee is on the team. */
  hire?: string;
}

// Order matters: Home shows the first visible idea, so the hire comes last.
export const IDEAS: Idea[] = [
  { id: 'idea-germany', from: 'lifty', title: 'Sell in Germany', why: '14% of your store visits come from Germany, and you don’t sell there yet.', takes: 'German product titles and a Germany feed with EUR prices and shipping to Germany. Gia builds the feed; no extra cost.', estimate: 'Estimated reach: about 4,100 searches a month in Germany for your top 20 products' },
  { id: 'idea-bundle', from: 'penny', title: 'Offer Trail Runner 2 with trail socks as a bundle', why: '31% of Trail Runner 2 orders already include trail socks.', takes: 'Theo creates the bundle as a new product; Penny suggests a price for your approval. No extra cost.' },
  { id: 'idea-amazon', from: 'lifty', title: 'Add Amazon as a sales channel', why: '8 of your 10 best sellers are also sold on Amazon by other shops.', takes: 'An Amazon seller account, which you sign in to yourself. Amazon charges its own selling fees.', next: { label: 'See sales channels', path: 'channels' } },
  { id: 'idea-mika', from: 'lifty', title: 'Hire Mika to sell on Instagram and Facebook', why: '62% of your sales are apparel and footwear, which sell well on Instagram. Your feed is already clean.', takes: 'Mika, €19 a month after 14 days free (sample price). You approve the price before Mika joins.', next: { label: 'See Mika', path: 'marketplace/mika' }, hire: 'mika' },
];

export const PRODUCTS = [
  { title: 'Trail Runner 2', sku: 'TR2-42', price: 119, stock: 46, status: 'Eligible' },
  { title: 'Merino base layer', sku: 'MBL-M', price: 69, stock: 0, status: 'Out of stock in feed' },
  { title: 'Alpine 30L backpack', sku: 'AL30', price: 129, stock: 31, status: 'Eligible' },
  { title: 'Storm shell jacket', sku: 'SSJ-L', price: 189, stock: 22, status: 'Eligible' },
  { title: 'Camping stove', sku: 'CS-01', price: 49, stock: 8, status: 'Low stock' },
  { title: 'Trail socks (3 pack)', sku: 'TS-3', price: 19, stock: 12, status: 'Low stock' },
  { title: 'Head torch 400', sku: 'HT-400', price: 35, stock: 15, status: 'Eligible' },
  { title: 'Down jacket', sku: 'DJ-M', price: 229, stock: 18, status: 'Blocked: missing colour' },
  { title: 'Hiking poles', sku: 'HP-2', price: 59, stock: 40, status: 'Eligible' },
  { title: 'Insulated bottle 1L', sku: 'IB-1', price: 29, stock: 120, status: 'Eligible' },
  { title: 'Fleece midlayer', sku: 'FM-S', price: 79, stock: 0, status: 'Out of stock in feed' },
  { title: 'Rain trousers', sku: 'RT-M', price: 89, stock: 27, status: 'Blocked: missing colour' },
];

export const ORDERS = [
  { id: '#1312', customer: 'J. Bakker', items: 2, total: 238, channel: 'Google Shopping', when: 'Today 09:14' },
  { id: '#1311', customer: 'M. Jansen', items: 1, total: 129, channel: 'Online store', when: 'Today 08:40' },
  { id: '#1310', customer: 'S. Peters', items: 3, total: 157, channel: 'Google Shopping', when: 'Today 07:55' },
  { id: '#1309', customer: 'L. de Vries', items: 1, total: 189, channel: 'Online store', when: 'Yesterday' },
  { id: '#1308', customer: 'A. Visser', items: 2, total: 98, channel: 'Google Shopping', when: 'Yesterday' },
  { id: '#1307', customer: 'K. Smit', items: 1, total: 69, channel: 'Online store', when: 'Yesterday' },
  { id: '#1306', customer: 'R. Meijer', items: 4, total: 312, channel: 'Google Shopping', when: '2 days ago' },
  { id: '#1305', customer: 'T. Mulder', items: 1, total: 49, channel: 'Online store', when: '2 days ago' },
];
