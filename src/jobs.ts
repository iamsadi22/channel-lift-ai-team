// The jobs an owner can hand to the team. Each job is a few scenes: the team works, then the owner decides.
// Sample data only; every figure in a message is worked out from the rows below or from the live feed counts.
import { Beat, playback } from './beats';

/** Facts a run keeps from its start, so earlier messages never change afterwards. */
export interface Vals { owner: string; source: string; eligible: number; blocked: number; hired: string[]; google: boolean; cost?: number; /** Runs in the setup chat, right after the feed is built: the last details come first. */ setup?: true; /** The owner approved a colour for the products without one. */ coloured?: true }
/** Products that can go to Google, and the ones left out. */
export const readyOf = (v: Vals) => v.eligible + (v.coloured ? v.blocked : 0);
export const outOf = (v: Vals) => (v.coloured ? 0 : v.blocked);
export interface Effect { colours?: true; google?: true; publish?: true; hire?: string; price?: [product: string, value: number] }
export interface Choice { label: string; /** What the owner says by choosing it; empty for demo time jumps. */ say?: string; to: string; effect?: Effect; /** Moves the demo clock forward. */ skip?: true }
export interface Ask { /** Short title for Today and Approvals. */ title: string; options: Choice[]; /** Asks for an amount instead of a choice. */ amount?: { label: string; example: string; say: (n: number) => string; to: string } }
export interface Scene { beats: (v: Vals) => Beat[]; ask?: (v: Vals) => Ask | undefined }
export interface Job { id: string; lead: string; /** Offered on Growth ideas and Today, not at the end of setup. */ growth?: true; title: string; sub: string; /** What the owner says to start it. */ start: string; words: RegExp; first: (v: Vals) => string; scenes: Record<string, Scene>; /** Shown on Live operations when it is finished. */ outcome: string }

export const eur2 = (n: number) => `${n < 0 ? '−' : ''}€${Math.abs(n).toFixed(2)}`;
const say = (who: string, text: string, rows?: [string, string][]): Beat => ({ kind: 'say', who, text, rows });
const work = (who: string, title: string, done: string, steps: string[], more: { along?: boolean; stuck?: boolean } = {}): Beat => ({ kind: 'work', who, title, done, steps, ...more });
const note = (text: string): Beat => ({ kind: 'note', text });
const joined = (...ids: string[]): Beat => ({ kind: 'joined', ids });
const later = (text: string): Scene => ({ beats: () => [say('lifty', text)] });
const NOT_NOW = (to = 'later'): Choice => ({ label: 'Not now', say: 'Not now.', to });

/** Google takes this many products before it stops answering. */
export const FIRST = 120;
/** The storm shell jacket: what the feed says and what its product page says. */
export const FEED_PRICE = 189;
export const PAGE_PRICE = 175;

/** The colours the Catalog Specialist read for the products that have none. */
const COLOURS: [string, string][] = [['Down jacket', 'Blue'], ['Rain trousers', 'Black'], ['Wool beanie', 'Grey'], ['Softshell gloves', 'Black']];

/** Ten days of Google Ads: cost and orders per product. */
export const ADS = [
  { product: 'Trail Runner 2', cost: 41.2, orders: 3 },
  { product: 'Storm shell jacket', cost: 38.5, orders: 1 },
  { product: 'Head torch 400', cost: 29.4, orders: 2 },
  { product: 'Hiking poles', cost: 38.2, orders: 0 },
  { product: 'Camping stove', cost: 25.6, orders: 0 },
];
export const WASTE = ADS.filter((x) => !x.orders);
const sum = <T,>(list: T[], f: (x: T) => number) => list.reduce((n, x) => n + f(x), 0);

/** One week of eBay orders. */
export const EBAY = [
  { product: 'Trail Runner 2', qty: 4, price: 119 },
  { product: 'Hiking poles', qty: 3, price: 59 },
  { product: 'Insulated bottle 1L', qty: 2, price: 29 },
  { product: 'Alpine 30L backpack', qty: 1, price: 129 },
];
export const LISTED = 58;

/** What one camping stove leaves after VAT (21%), shipping and a 2% payment fee. */
const STOVE = 49;
const costsOf = (price: number) => ({ vat: price - price / 1.21, shipping: 6.95, fee: price * 0.02 });
export const stoveProfit = (cost: number, price = STOVE) => {
  const c = costsOf(price);
  return price - c.vat - c.shipping - c.fee - cost;
};
/** The lowest whole price that leaves at least €4. */
export const stovePrice = (cost: number) => {
  let p = STOVE;
  while (stoveProfit(cost, p) < 4) p += 1;
  return p;
};

export const JOBS: Job[] = [
  {
    id: 'google', lead: 'feed', title: 'Publish on Google Shopping', sub: 'Free listings, sent only after your yes', start: 'Get my products on Google Shopping.',
    words: /\b(publish|sell|get|put|send|list|connect)\b.*\bgoogle\b(?!.*\bads?\b)/i, outcome: 'Published your products on Google Shopping',
    first: (v) => (v.setup ? 'details' : v.google ? 'ready' : 'connect'),
    scenes: {
      details: {
        beats: (v) => [
          work('feed', 'Adding the barcodes', 'Added the barcodes', ['Add 8 barcodes to the feed', 'Check the 8 products again']),
          say('feed', `@Lifty all 8 passed, so ${v.eligible} products are ready. The last ${v.blocked} still need a colour.`),
          say('catalog', `${v.owner}, these are the colours I read from the photos and titles. Are they right?`, COLOURS),
        ],
        ask: () => ({ title: 'Add a colour to 4 products', options: [{ label: 'Use these 4 colours', say: 'Use these 4 colours.', to: 'checked', effect: { colours: true } }, { label: 'Leave these 4 out for now', say: 'Leave these 4 out for now.', to: 'checked' }] }),
      },
      checked: {
        beats: (v) => [
          ...(v.coloured ? [work('catalog', 'Adding the colours', 'Added the colours', ['Add 4 colours', 'Keep every original value'])] : []),
          work('feed', 'Building the final feed', 'Built the final feed', [v.coloured ? 'Check the 4 products again' : 'Keep 4 products out', `Build the feed with ${readyOf(v)} products`]),
          work('lifty', 'Checking the team’s work', 'Checked the team’s work', [`Compare the feed with ${v.source}`, 'Look for lost products, changed prices and guesses']),
          say('lifty', `${v.owner}, your feed is ready. Next, connect Google. That doesn’t send anything: you approve sending separately.`, [['Ready for Google', `${readyOf(v)} products`], ['Left out', outOf(v) ? `${outOf(v)} products without a colour` : 'None'], ['Prices changed', 'None'], ['Sent to Google', 'Nothing yet']]),
        ],
        ask: () => ({ title: 'Connect Google Merchant Center', options: [{ label: 'Connect Google', to: 'ready', effect: { google: true } }, NOT_NOW()] }),
      },
      connect: {
        beats: () => [say('lifty', 'Here’s the plan. You connect Google, @Feed Specialist checks the feed once more, you approve, and Google reviews the products. Nothing goes live without your yes.')],
        ask: () => ({ title: 'Connect Google Merchant Center', options: [{ label: 'Connect Google', to: 'ready', effect: { google: true } }, NOT_NOW()] }),
      },
      ready: {
        beats: (v) => [
          note('Google Merchant Center connected'),
          // In setup, Lifty compared the feed a moment ago.
          ...(v.setup ? [] : [
            say('lifty', '@Feed Specialist please compare the feed with the store one last time.'),
            work('feed', 'Checking the feed once more', 'Checked the feed once more', [`Compare prices and stock with ${v.source}`, 'Look for lost products', 'Check shipping and VAT settings']),
            say('feed', `@Lifty ${readyOf(v)} products are ready.${outOf(v) ? ` ${outOf(v)} still miss a barcode or a colour, so I left them out.` : ''}`),
          ]),
          say('lifty', `${v.owner}, the last step is your decision. Google reviews products before it shows them.`, [['Products', `${readyOf(v)}`], ['Cost', 'Free listings, no ad spend'], ['Can you undo it?', 'You can remove products later, but Google will already have received them']]),
        ],
        ask: (v) => {
          const go = { label: `Approve and send ${readyOf(v)} products`, say: `Approved. Send ${readyOf(v)} products.`, effect: { publish: true } } as const;
          return { title: `Send ${readyOf(v)} products to Google`, options: v.setup ? [{ ...go, to: 'sent' }, NOT_NOW(), { ...go, label: 'Demo: Google stops answering', to: 'sending', skip: true }] : [{ ...go, to: 'sending' }, NOT_NOW()] };
        },
      },
      sent: {
        beats: (v) => [
          work('feed', 'Sending to Google', 'Sent to Google', [`Send ${readyOf(v)} products to Google Shopping`, 'Wait for Google to confirm']),
          say('feed', `All ${readyOf(v)} products arrived. Google usually needs up to three days to check new products. I’ll read its answers and tell you if anything is rejected.`),
        ],
        ask: () => ({ title: '', options: [{ label: 'Show the next day', to: 'answers', skip: true }] }),
      },
      sending: {
        beats: (v) => [
          work('feed', 'Sending to Google', 'Google stopped answering', [`Send ${readyOf(v)} products to Google Shopping`, 'Try again: Google isn’t answering', 'Try a third time'], { stuck: true }),
          say('feed', `@Lifty I’m stuck. Google took ${FIRST} products and then stopped answering. I tried three times.`),
          say('lifty', 'I paused the upload so it doesn’t keep failing. Nothing is lost. This is where we are:', [['Arrived at Google', `${FIRST} products`], ['Still waiting', `${readyOf(v) - FIRST} products`], ['Your store', 'Not changed']]),
        ],
        ask: (v) => ({ title: `Send the last ${readyOf(v) - FIRST} products to Google`, options: [{ label: 'Try again now', say: 'Try again now.', to: 'retry' }] }),
      },
      retry: {
        beats: (v) => [
          work('feed', 'Sending the rest', 'Sent the rest', [`Send the ${readyOf(v) - FIRST} products that were waiting`, 'Compare with Google’s list, so nothing is sent twice']),
          say('feed', `Google is answering again. All ${readyOf(v)} products arrived, each one once. Google’s review can take a few days. I’ll read its answers and tell you if anything is rejected.`),
        ],
        ask: () => ({ title: '', options: [{ label: 'Show the next day', to: 'answers', skip: true }] }),
      },
      answers: {
        beats: (v) => [
          note('The next day'),
          work('feed', 'Reading Google’s answers', 'Read Google’s answers', [`Read the status of ${readyOf(v)} products`, 'Find the cause of each rejection']),
          say('feed', `@Lifty Google approved ${readyOf(v) - 1} products and rejected 1. The price in the feed doesn’t match the product page. I never change prices myself, so this one is for ${v.owner}.`),
          say('lifty', `${readyOf(v) - 1} of your products are on Google Shopping. One needs your decision:`, [['Product', 'Storm shell jacket'], ['Price in the feed', `€${FEED_PRICE}`], ['Price on your product page', `€${PAGE_PRICE}`]]),
        ],
        ask: () => ({ title: 'Storm shell jacket: which price is right?', options: [{ label: `Use €${PAGE_PRICE} in the feed`, say: `Use €${PAGE_PRICE} in the feed.`, to: 'fixed' }, { label: 'Leave it off Google', say: 'Leave it off Google for now.', to: 'left' }] }),
      },
      fixed: {
        beats: () => [
          work('feed', 'Sending the correction', 'Sent the correction', [`Change the feed price to €${PAGE_PRICE}`, 'Send the jacket to Google again']),
          { kind: 'changes', items: [{ product: 'Storm shell jacket', field: 'Feed price', from: `€${FEED_PRICE}`, to: `€${PAGE_PRICE}` }] },
          say('feed', 'Google is checking it again. Your store price didn’t change.'),
        ],
      },
      left: { beats: () => [say('feed', 'OK. The storm shell jacket stays off Google. Your other products aren’t affected.')] },
      later: later('OK. The feed stays ready, and nothing is sent. Ask me when you want to go on.'),
    },
  },
  {
    id: 'ads', lead: 'ads', title: 'Find wasted ad spend', sub: 'Products that cost money and sell nothing', start: 'Check if my ads waste money.',
    words: /\b(ads?|advert\w*|campaigns?|ad spend)\b/i, outcome: 'Checked your ads for wasted spend',
    first: () => 'connect',
    scenes: {
      connect: {
        beats: () => [say('lifty', '@Ads Analyst please find out which ads earn their money. Read only: no budget or bid changes.'), say('ads', 'I compare what each product costs in ads with what it sells. For that I need to read your Google Ads account.')],
        ask: () => ({ title: 'Connect Google Ads, read-only', options: [{ label: 'Connect Google Ads, read-only', to: 'reading' }, NOT_NOW()] }),
      },
      reading: {
        beats: () => [
          note('Google Ads connected, read-only'),
          work('ads', 'Reading your ad account', 'Read your ad account', ['Open your campaigns', 'Match the ads to your products', 'Check how much data there is']),
          say('ads', 'These ads have run for one day. That proves nothing, so I won’t guess. I’ll look again when there’s enough data.'),
        ],
        ask: () => ({ title: '', options: [{ label: 'Show ten days later', to: 'found', skip: true }] }),
      },
      found: {
        beats: () => [
          note('Ten days later'),
          work('ads', 'Checking ten days of ads', 'Checked ten days of ads', ['Add up cost, clicks and orders per product', 'Leave out products with too few clicks to judge', 'Compare the rest']),
          say('ads', `Two products cost ${eur2(sum(WASTE, (x) => x.cost))} in ten days and sold nothing. The other three brought in ${sum(ADS, (x) => x.orders)} orders. I suggest you stop advertising these two. They can stay in the free listings.`, ADS.map((x) => [x.product, `${eur2(x.cost)} · ${x.orders ? `${x.orders} ${x.orders === 1 ? 'order' : 'orders'}` : 'no orders'}`])),
        ],
        ask: () => ({ title: `Stop advertising ${WASTE.length} products`, options: [{ label: 'Keep these two out of my ads', say: 'Keep these two out of my ads.', to: 'cut' }, { label: 'Keep advertising them', say: 'Keep advertising them for now.', to: 'kept' }] }),
      },
      cut: {
        beats: (v) => [
          say('ads', `@Feed Specialist ${v.owner} approved it. Please keep both products out of ads and leave the free listings as they are.`),
          work('feed', 'Updating the Google feed', 'Updated the Google feed', ['Mark both products as not for ads', 'Check that the free listings are unchanged']),
          { kind: 'changes', items: WASTE.map((x) => ({ product: x.product, field: 'Ads', from: 'On', to: 'Off' })) },
          say('feed', '@Ads Analyst done. Both are out of the ads and still in the free listings.'),
        ],
      },
      kept: { beats: () => [say('ads', 'OK. I’ll keep watching them and tell you if they start to sell.')] },
      later: later('OK. The Ads Analyst can start whenever you connect Google Ads.'),
    },
  },
  {
    id: 'visits', lead: 'ads', title: 'Fix products people view but don’t buy', sub: 'One agent finds them, another improves them', start: 'Which products do people view but not buy?',
    words: /\b(views?|visits?|visitors|analytics|descriptions?)\b/i, outcome: 'Improved a product people viewed but didn’t buy',
    first: () => 'connect',
    scenes: {
      connect: {
        beats: () => [say('lifty', '@Ads Analyst please look at what visitors do in the store.'), say('ads', 'I need your Google Analytics for that. I only read it.')],
        ask: () => ({ title: 'Connect Google Analytics, read-only', options: [{ label: 'Connect Google Analytics, read-only', to: 'found' }, NOT_NOW()] }),
      },
      found: {
        beats: () => [
          note('Google Analytics connected, read-only'),
          work('ads', 'Reading what visitors do', 'Read what visitors do', ['Read 30 days of visits', 'Match pages to your products', 'Look for products people view but don’t buy']),
          say('ads', '@Catalog Specialist Insulated bottle 1L got 231 views and no orders in 30 days. Its description is one short line. Can you write a clearer one?'),
          work('catalog', 'Writing a clearer description', 'Wrote a clearer description', ['Read the photos and product details', 'Use only facts from your own data']),
          say('catalog', 'Here is my version. It only uses what your store already says.', [['Now', 'Insulated bottle.'], ['New', 'Insulated bottle for hiking and travel. Holds 1 litre.']]),
        ],
        ask: () => ({ title: 'New description for Insulated bottle 1L', options: [{ label: 'Use the new description', say: 'Use the new description.', to: 'used' }, { label: 'Keep the old one', say: 'Keep the old description.', to: 'kept' }] }),
      },
      used: {
        beats: () => [
          say('catalog', '@Feed Specialist the new text is approved. Please send it to the sales channels.'),
          work('feed', 'Updating the sales channels', 'Updated the sales channels', ['Send the new description', 'Check that your store is unchanged']),
          { kind: 'changes', items: [{ product: 'Insulated bottle 1L', field: 'Description', from: 'Insulated bottle.', to: 'Insulated bottle for hiking and travel. Holds 1 litre.' }] },
          say('ads', 'I’ll compare the next 30 days with the last 30 and tell you if it helped.'),
        ],
      },
      kept: { beats: () => [say('ads', 'OK. I’ll keep watching how it does.')] },
      later: later('OK. The Ads Analyst can start whenever you connect Google Analytics.'),
    },
  },
  {
    id: 'ebay', lead: 'ebay', title: 'Sell on eBay', sub: 'New listings, orders and stock in one place', start: 'I want to sell on eBay too.',
    words: /\bebay\b/i, outcome: 'Started selling on eBay',
    first: (v) => (v.hired.includes('ebay') ? 'connect' : 'hire'),
    scenes: {
      hire: {
        beats: (v) => [say('lifty', `eBay needs its own specialist, so I’d bring in the eBay Specialist. A new channel is always your decision, ${v.owner}.`, [['New agent', 'eBay Specialist'], ['Price', '€24 a month (sample price)'], ['Needs', 'Your eBay sign-in, once']])],
        ask: () => ({ title: 'Add the eBay Specialist and connect eBay', options: [{ label: 'Add the eBay Specialist and connect eBay', say: 'Add the eBay Specialist and connect eBay.', to: 'prepare', effect: { hire: 'ebay' } }, NOT_NOW()] }),
      },
      connect: {
        beats: () => [say('ebay', 'I can prepare the listings as soon as eBay is connected. Nothing is listed without your yes.')],
        ask: () => ({ title: 'Connect eBay', options: [{ label: 'Connect eBay', to: 'prepare' }, NOT_NOW()] }),
      },
      prepare: {
        beats: (v) => [
          note('eBay connected. Nothing is listed yet'),
          joined('ebay'),
          say('lifty', '@eBay Specialist please prepare listings for the 60 best sellers. @Order & Stock Specialist please check their stock first.'),
          work('stock', 'Checking the stock', 'Checked the stock', ['Read the stock of 60 products', 'Look for sold-out products']),
          say('stock', '@eBay Specialist Merino base layer and Fleece midlayer are sold out. Please leave them out.'),
          work('ebay', 'Preparing the eBay listings', 'Prepared the eBay listings', ['Reuse the product data from your feed', 'Match categories to eBay’s categories', 'Check every listing against eBay’s rules']),
          say('ebay', `@Lifty ${LISTED} listings are ready.`),
          say('lifty', `${v.owner}, nothing is on eBay yet. Shall the eBay Specialist list them?`),
        ],
        ask: () => ({ title: `List ${LISTED} products on eBay`, options: [{ label: `List ${LISTED} products on eBay`, say: `Approved. List ${LISTED} products on eBay.`, to: 'list' }, NOT_NOW('wait')] }),
      },
      list: {
        beats: () => [
          work('ebay', 'Sending to eBay', 'Sent to eBay', [`List ${LISTED} products`, 'Wait for eBay to confirm']),
          say('ebay', `All ${LISTED} are on eBay. When your own store sells something, I lower the stock on eBay too, so nothing is sold twice.`),
        ],
        ask: () => ({ title: '', options: [{ label: 'Show a week later', to: 'week', skip: true }] }),
      },
      week: {
        beats: () => [
          note('A week later'),
          work('ebay', 'Reading the week’s orders', 'Read the week’s orders', [`Read ${sum(EBAY, (x) => x.qty)} eBay orders`, 'Match each order to a product']),
          say('ebay', `You got ${sum(EBAY, (x) => x.qty)} orders on eBay, worth €${sum(EBAY, (x) => x.qty * x.price)}. @Order & Stock Specialist can you check if the stock keeps up?`, EBAY.map((x) => [x.product, `${x.qty} × €${x.price}`])),
          work('stock', 'Comparing stock with sales', 'Compared stock with sales', ['Read the stock in your store', 'Compare it with how fast things sell']),
          say('stock', 'One thing needs you. Trail socks (3 pack) has 6 left and sells about 2 a day, so it runs out in about 3 days.'),
        ],
        ask: () => ({ title: 'Trail socks: 6 left, about 3 days', options: [{ label: 'Take it off eBay, keep the rest for my store', say: 'Take it off eBay and keep the rest for my store.', to: 'off' }, { label: 'Remind me to reorder', say: 'Remind me to reorder it.', to: 'remind' }] }),
      },
      off: {
        beats: () => [
          say('stock', '@eBay Specialist please end the eBay listing for the trail socks.'),
          work('ebay', 'Updating eBay', 'Updated eBay', ['End one listing', 'Check that Google is unchanged']),
          { kind: 'changes', items: [{ product: 'Trail socks (3 pack)', field: 'eBay listing', from: 'Live', to: 'Ended' }] },
          say('ebay', '@Order & Stock Specialist done. The last 6 are only in your own store now.'),
        ],
      },
      remind: { beats: () => [say('stock', 'Reminder set. I check the stock every day and tell you again before the last one sells.')] },
      wait: later('OK. The listings stay ready and nothing is on eBay.'),
      later: later('OK. Nothing changed. Ask me about eBay when you’re ready.'),
    },
  },
  {
    id: 'meta', lead: 'instagram', title: 'Sell on Instagram and Facebook', sub: 'Reuses the product data you already have', start: 'Prepare my products for Instagram and Facebook.',
    words: /\b(instagram|facebook|meta)\b/i, outcome: 'Sent your products to Instagram and Facebook',
    first: (v) => (v.hired.includes('instagram') ? 'connect' : 'hire'),
    scenes: {
      hire: {
        beats: (v) => [say('lifty', `For Instagram and Facebook I’d bring in the Instagram Specialist. The product data is already clean, so there’s no double work. Your decision, ${v.owner}.`, [['New agent', 'Instagram Specialist'], ['Price', '€19 a month (sample price)'], ['Needs', 'Your Meta Business sign-in, once']])],
        ask: () => ({ title: 'Add the Instagram Specialist and connect Meta', options: [{ label: 'Add the Instagram Specialist and connect Meta', say: 'Add the Instagram Specialist and connect Meta.', to: 'prepare', effect: { hire: 'instagram' } }, NOT_NOW()] }),
      },
      connect: {
        beats: () => [say('instagram', 'I can build the catalog as soon as Meta is connected. Nothing is sent without your yes.')],
        ask: () => ({ title: 'Connect Meta', options: [{ label: 'Connect Meta', to: 'prepare' }, NOT_NOW()] }),
      },
      prepare: {
        beats: (v) => [
          note('Meta connected. Nothing is sent yet'),
          joined('instagram'),
          say('lifty', '@Instagram Specialist please build the Meta catalog. @Feed Specialist please share the product data from the Google feed.'),
          say('feed', `@Instagram Specialist here you are: ${v.eligible} products, already checked and complete.`),
          work('instagram', 'Preparing the Meta catalog', 'Prepared the Meta catalog', ['Reuse the product data from the Feed Specialist', 'Match categories to Meta’s categories', `Check ${v.eligible} products against Meta’s rules`]),
          say('instagram', `${v.eligible} products are ready, and nothing had to be fixed twice. Meta reviews the catalog before shoppers see it.`),
        ],
        ask: (v) => ({ title: `Send ${v.eligible} products to Meta`, options: [{ label: `Approve and send ${v.eligible} products`, say: `Approved. Send ${v.eligible} products to Instagram and Facebook.`, to: 'sent' }, NOT_NOW('wait')] }),
      },
      sent: {
        beats: (v) => [
          work('instagram', 'Sending to Meta', 'Sent to Meta', [`Send ${v.eligible} products`, 'Wait for Meta to confirm']),
          say('instagram', `Meta has all ${v.eligible} products. They show on Instagram and Facebook after Meta’s own check. I’ll tell you if anything is rejected.`),
        ],
      },
      wait: later('OK. The catalog stays ready and nothing is sent to Meta.'),
      later: later('OK. Nothing changed. Ask me about Instagram when you’re ready.'),
    },
  },
  {
    id: 'profit', lead: 'profit', title: 'See what a product really earns', sub: 'After VAT, costs, shipping and fees', start: 'What do I really earn on my products?',
    words: /\b(really earn|real profit|losing money|lose money|cost price)\b/i, outcome: 'Worked out the real profit on the camping stove',
    first: () => 'costs',
    scenes: {
      costs: {
        beats: (v) => [
          say('lifty', '@Profit Analyst please work out what’s left after every cost.'),
          work('profit', 'Collecting the costs', 'Collected the costs', [`Read cost prices from ${v.source}`, 'Read shipping costs and payment fees', 'Look for missing costs']),
          say('profit', '4 products have no cost price. I start with the camping stove, because it sells the most. I won’t make a number up, so I need it from you.'),
        ],
        ask: () => ({ title: 'What do you pay for one camping stove?', options: [], amount: { label: 'What do you pay for one camping stove?', example: '38', say: (n) => `One camping stove costs me ${eur2(n)}.`, to: 'result' } }),
      },
      result: {
        beats: (v) => {
          const cost = v.cost ?? 0;
          const c = costsOf(STOVE);
          const left = stoveProfit(cost);
          return [
            work('profit', 'Working out the profit', 'Worked out the profit', ['Take off VAT and the cost price', 'Take off shipping and the payment fee']),
            say('profit', left < 0 ? `You lose ${eur2(-left)} on every camping stove you sell.` : left < 4 ? `You keep only ${eur2(left)} on every camping stove.` : `You keep ${eur2(left)} on every camping stove. That’s healthy, so nothing needs you.`, [['Price', eur2(STOVE)], ['VAT (21%)', eur2(-c.vat)], ['Cost price', eur2(-cost)], ['Shipping', eur2(-c.shipping)], ['Payment fee (2%)', eur2(-c.fee)], ['What’s left', eur2(left)]]),
          ];
        },
        ask: (v) => {
          const cost = v.cost ?? 0;
          if (stoveProfit(cost) >= 4) return undefined;
          const at = stovePrice(cost);
          return { title: `Raise the camping stove to €${at}`, options: [{ label: `Change the price to €${at}`, say: `Change the price to €${at}.`, to: 'raised', effect: { price: ['Camping stove', at] } }, { label: 'Leave it as it is', say: 'Leave it as it is.', to: 'kept' }] };
        },
      },
      raised: {
        beats: (v) => {
          const at = stovePrice(v.cost ?? 0);
          return [
            say('profit', `@Feed Specialist ${v.owner} approved a new price for the camping stove: €${at}. Please update the feed too.`),
            work('feed', 'Updating the price', 'Updated the price', [`Change the price in ${v.source} to €${at}`, 'Update the feed so both match']),
            { kind: 'changes', items: [{ product: 'Camping stove', field: 'Price', from: `€${STOVE}`, to: `€${at}` }] },
            say('profit', `Each one now earns you ${eur2(stoveProfit(v.cost ?? 0, at))}. A higher price can mean fewer sales, so I’ll watch that too.`),
          ];
        },
      },
      kept: { beats: () => [say('profit', 'OK. The price stays the same. I’ll keep showing this figure in Performance.')] },
    },
  },
  {
    id: 'week', lead: 'lifty', title: 'Go through the week together', sub: 'Everyone reports, you decide what’s next', start: 'How was our week?',
    words: /\b(our week|the week|weekly|this week’s report)\b/i, outcome: 'Went through the week with the team',
    first: () => 'report',
    scenes: {
      report: {
        beats: (v) => [
          say('lifty', '@Feed Specialist @Catalog Specialist @Order & Stock Specialist @Profit Analyst what did you get done this week?'),
          work('feed', 'Collecting feed results', 'Collected feed results', ['Count fixed feed errors', 'Count paused products']),
          work('catalog', 'Collecting catalog results', 'Collected catalog results', ['Count completed products', 'Count open gaps'], { along: true }),
          work('stock', 'Collecting stock results', 'Collected stock results', ['Match orders with stock', 'List stock warnings'], { along: true }),
          work('profit', 'Collecting sales results', 'Collected sales results', ['Add up revenue and profit', 'Compare with last week'], { along: true }),
          say('feed', '41 feed errors fixed and 3 sold-out products paused.'),
          say('catalog', '64 products completed.'),
          say('stock', 'Every order matches your stock. I sent 2 stock warnings.'),
          say('profit', '€8,940 revenue and €3,110 profit. Both are up on last week.'),
          say('lifty', `That’s the week, ${v.owner}. The biggest thing to fix is stock: 3 best sellers are sold out, about €1,260 in sales at risk (estimate).`),
        ],
        ask: () => ({ title: '3 best sellers are sold out', options: [{ label: 'Ask for a reorder list', say: '@Order & Stock Specialist please make a reorder list.', to: 'reorder' }, { label: 'Nothing for now', say: 'Nothing for now, thanks.', to: 'fine' }] }),
      },
      reorder: {
        beats: () => [
          work('stock', 'Making the reorder list', 'Made the reorder list', ['Read how fast each product sells', 'Check what is sold out or low']),
          say('stock', 'Here is the list. I can’t order from your supplier, so this part is yours.', [['Merino base layer', 'Sold out'], ['Fleece midlayer', 'Sold out'], ['Trail Runner 2, size 44', 'Sold out'], ['Camping stove', '8 left, about 3 a day']]),
        ],
      },
      fine: { beats: () => [say('lifty', 'Good. The team carries on, and I’ll call you when something needs you.')] },
    },
  },
  {
    id: 'germany', lead: 'feed', growth: true, title: 'Sell in Germany', sub: 'German titles and a feed for Google in Germany', start: 'I want to sell in Germany.',
    words: /\bgermany\b/i, outcome: 'Sent your products to Google Shopping in Germany',
    first: (v) => (v.google ? 'prepare' : 'connect'),
    scenes: {
      connect: {
        beats: () => [say('feed', 'Germany uses the same Google account as the rest of your store. Connect it once and we can start. Nothing is sent without your yes.')],
        ask: () => ({ title: 'Connect Google for Germany', options: [{ label: 'Connect Google', to: 'prepare', effect: { google: true } }, NOT_NOW()] }),
      },
      prepare: {
        beats: (v) => [
          say('lifty', '@Catalog Specialist please translate the titles into German. @Feed Specialist please build the feed for Germany when they’re in.'),
          work('catalog', 'Translating the titles', 'Translated the titles', [`Translate ${v.eligible} product titles`, 'Check that sizes and colours stay right']),
          say('catalog', `@Feed Specialist all ${v.eligible} titles are in German. Your own titles stay as they are. A few examples:`, [['Down jacket', 'Daunenjacke'], ['Hiking poles', 'Wanderstöcke'], ['Rain trousers', 'Regenhose'], ['Camping stove', 'Campingkocher']]),
          work('feed', 'Building the Germany feed', 'Built the Germany feed', ['Add the German titles', 'Use your prices in euros', `Check ${v.eligible} products against Google’s rules`]),
          say('feed', `${v.eligible} products are ready for Germany. Two things to check yourself: shipping and VAT.`, [['Products', String(v.eligible)], ['Prices', 'The same as now'], ['Shipping to Germany', 'From your store’s settings'], ['German VAT', 'Ask your accountant']]),
        ],
        ask: (v) => ({ title: `Send ${v.eligible} products to Google in Germany`, options: [{ label: `Approve and send ${v.eligible} products`, say: `Approved. Send ${v.eligible} products to Google in Germany.`, to: 'sent' }, NOT_NOW('wait')] }),
      },
      sent: {
        beats: (v) => [
          work('feed', 'Sending to Google in Germany', 'Sent to Google in Germany', [`Send ${v.eligible} products`, 'Wait for Google to confirm']),
          say('feed', `Google has all ${v.eligible} products for Germany. They show there after Google’s own check. I’ll tell you if anything is rejected.`),
        ],
      },
      wait: later('OK. The Germany feed stays ready and nothing is sent.'),
      later: later('OK. Nothing changed. Ask me about Germany when you’re ready.'),
    },
  },
  {
    id: 'bundle', lead: 'profit', growth: true, title: 'Sell two products as a set', sub: 'Trail Runner 2 with trail socks', start: 'Make a set of Trail Runner 2 and trail socks.',
    words: /\b(bundles?|as a set|a set of)\b/i, outcome: 'Added a set of Trail Runner 2 and trail socks',
    first: () => 'prepare',
    scenes: {
      prepare: {
        beats: () => [
          say('lifty', '@Catalog Specialist please put Trail Runner 2 and the trail socks together. @Profit Analyst please suggest a price.'),
          work('catalog', 'Preparing the set', 'Prepared the set', ['Combine the two titles and descriptions', 'Keep every shoe size']),
          say('catalog', '@Profit Analyst the set is ready: “Trail Runner 2 with trail socks”. It needs a price.'),
          work('profit', 'Working out a price', 'Worked out a price', ['Add up both prices', 'Compare with orders that had both']),
          say('profit', 'I suggest €129. It’s a small discount, because 31% of buyers already take both at the full price.', [['Bought separately', '€138.00'], ['As a set', '€129.00'], ['The buyer saves', '€9.00'], ['Sets you can sell now', '12, because 12 packs of socks are left']]),
        ],
        ask: () => ({ title: 'Sell the set for €129', options: [{ label: 'Add the set for €129', say: 'Add the set for €129.', to: 'made' }, NOT_NOW()] }),
      },
      made: {
        beats: (v) => [
          work('catalog', 'Adding the set to your store', 'Added the set to your store', [`Create the product in ${v.source}`, 'Add both photos']),
          work('stock', 'Linking the stock', 'Linked the stock', ['Count one pair and one pack per set', 'Stop the set when either runs out']),
          say('profit', 'The set is in your store for €129. I compare it in 30 days, so you see if it brings bigger orders.'),
        ],
      },
      later: later('OK. Nothing changed in your store. The set can wait.'),
    },
  },
];

export const jobById = (id: string) => JOBS.find((j) => j.id === id)!;

/** One job in progress: the scenes so far, each with its clock and the owner's answer. */
export interface Run { id: string; job: string; vals: Vals; steps: { scene: string; at: string; t: number; said?: string; picked?: true }[]; undone?: number[]; /** Set once nothing more happens. */ over?: true }

export const sceneOf = (r: Run, i = r.steps.length - 1) => jobById(r.job).scenes[r.steps[i].scene];
/** What the run waits for from the owner; time jumps of the demo don't count. */
export const askOf = (r: Run) => (r.over ? undefined : sceneOf(r).ask?.(r.vals));

/** Who works in the current scene, and how far each one is (0 to 1). */
export const workNow = (r: Run) => {
  const beats = sceneOf(r).beats(r.vals);
  const { t, times } = playback(beats, r.steps[r.steps.length - 1].t);
  return beats.flatMap((b, i) => (b.kind === 'work' && times[i].start <= t && t < times[i].end ? [{ who: b.who, at: (t - times[i].start + 1) / b.steps.length }] : []));
};
/** All work in the current scene is finished, so its result may show. */
export const workDone = (r: Run) => {
  const beats = sceneOf(r).beats(r.vals);
  const { t, times } = playback(beats, r.steps[r.steps.length - 1].t);
  return beats.every((b, i) => b.kind !== 'work' || times[i].end <= t);
};

/** Amount typed by the owner: "38", "€38,50" or "38.50 euro". */
export const amountIn = (text: string) => {
  const m = text.match(/\d+(?:[.,]\d{1,2})?/);
  const n = m ? Number(m[0].replace(',', '.')) : NaN;
  return n > 0 && n < 10000 ? n : undefined;
};
console.assert(amountIn('€38,50') === 38.5 && amountIn('free') === undefined && stoveProfit(38) < 0 && stovePrice(38) === 61, 'jobs', stovePrice(38));
