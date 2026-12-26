// What each agent can do, what the owner can add, and how agents answer in chat. Sample data, like data.ts.
import { ChannelId, progressOfJobs } from './boards';
import { Employee, Message, PRODUCTS, STORE, Task } from './data';
import { ADS, EBAY, Run, WASTE, eur2 } from './jobs';

export type Tint = 'primary' | 'info' | 'mint' | 'warning' | 'neutral';
export type AppId = 'store' | ChannelId;
/** What makes an agent the owner created different from the built-in ones. */
export interface MadeBy { face: string; tint: Tint; skills: [string, string][]; apps: AppId[]; asks: string[]; /** Template.id it started from. */ from?: string }
export interface Group { id: string; name: string; goal: string; members: string[] }

export const CATEGORIES = ['All', 'Product data', 'Channels', 'Sales', 'Marketing', 'Reports'];

export const SKILLS: Record<string, [string, string][]> = {
  lifty: [['Plan the work', 'Splits your goal into steps and picks the agents'], ['Check the result', 'Compares it with your original data'], ['Ask for approval', 'Nothing goes live without you'], ['Write the weekly summary', 'Every Monday']],
  catalog: [['Read products', 'Titles, photos, colours, sizes and prices'], ['Fill missing details', 'Only from your own data'], ['Improve descriptions', 'The original is always kept'], ['Say when it doesn’t know', 'It never guesses a size']],
  feed: [['Match categories', 'From your store to each channel'], ['Check channel rules', 'Before anything is sent'], ['Send and follow up', 'Reads rejections and finds the cause'], ['Prepare new channels', 'Reuses data you already approved']],
  ads: [['Read ad results', 'Cost, clicks and orders per product'], ['Find wasted spend', 'Only when there is enough data'], ['Find products people skip', 'Views without orders']],
  stock: [['Match orders with stock', 'Every order, every day'], ['Predict when stock runs out', 'Based on how fast it sells'], ['Keep stock in step', 'So nothing is sold twice']],
  profit: [['Work out real profit', 'After VAT, costs, fees, shipping and ads'], ['Find products that lose money', 'Per product and channel'], ['Suggest a price', 'You always decide']],
  instagram: [['Build your Meta catalog', 'From the product data you already approved'], ['Keep the shop in sync', 'Prices and stock follow your store'], ['Fix rejections', 'Finds the cause and corrects it']],
  ebay: [['Create listings', 'From your own titles and photos'], ['Keep stock in sync', 'So you never oversell'], ['Bring orders back', 'eBay orders show in your store']],
  seo: [['Rewrite titles', 'With the words shoppers search for'], ['Rewrite thin descriptions', 'Only with facts from your store'], ['Compare old and new', 'So you see what works']],
  market: [['Track competitor prices', 'On your top products'], ['Spot rising searches', 'In your own categories'], ['Write a weekly note', 'Every Monday']],
  pricing: [['Compare with the market', 'Per product'], ['Show the profit effect', 'Before you decide'], ['Respect your minimum', 'It never goes under your margin']],
};

export const APPS: Record<AppId, { name: string; how: string; glyph: 'doc' | 'layer' | 'people' | 'bag' | 'grid' | 'eye' }> = {
  store: { name: 'Your store', how: 'Read-only', glyph: 'doc' },
  google: { name: 'Google Merchant Center', how: 'Sends after you approve', glyph: 'layer' },
  meta: { name: 'Instagram and Facebook', how: 'Sends after you approve', glyph: 'people' },
  ebay: { name: 'eBay', how: 'Lists after you approve', glyph: 'bag' },
  ads: { name: 'Google Ads', how: 'Read-only', glyph: 'grid' },
  visits: { name: 'Google Analytics', how: 'Read-only', glyph: 'eye' },
};
const USES: Record<string, AppId[]> = { feed: ['store', 'google', 'meta'], ads: ['ads', 'visits'], stock: ['store', 'ebay'], profit: ['store', 'ads'], instagram: ['store', 'meta'], ebay: ['store', 'ebay'] };
export const appsOf = (e: Employee): AppId[] => e.made?.apps ?? USES[e.id] ?? ['store'];
export const skillsOf = (e: Employee) => e.made?.skills ?? SKILLS[e.id];

/** Agents that have nothing to set: they never act alone. */
export const NEVER: Record<string, string> = {
  lifty: 'Lifty never applies a change itself. It plans, checks and asks.',
  ads: 'Anything about ads or money is always your decision.',
  profit: 'It never changes a price. It shows the figures and you decide.',
  market: 'It only watches and reports. It never changes anything.',
  pricing: 'It never changes a price. It shows the figures and you decide.',
};
export const WATCH: Record<string, string[]> = {
  lifty: ['The work of every agent', 'Decisions that wait for you'],
  catalog: ['Missing and unclear product data', 'New products in your store'],
  feed: ['Channel rules', 'Rejected products', 'Prices that don’t match your product page'],
  ads: ['Ads that cost money without selling', 'Products people view but don’t buy'],
  stock: ['Low stock and best sellers', 'New orders'],
  profit: ['Products that lose money', 'Missing cost prices'],
  instagram: ['Rejected products', 'Prices and stock on Instagram'],
  ebay: ['New eBay orders', 'Stock on eBay'],
  seo: ['Short and unclear titles', 'New products without a description'],
  market: ['Competitor prices', 'Rising searches'],
  pricing: ['Products priced above the market', 'Products under your minimum margin'],
};

const ASKS: Record<string, string[]> = {
  lifty: ['What still needs fixing?', 'What did you change?', 'Who is on my team?'],
  catalog: ['What did you change?', 'What still needs fixing?', 'How do I undo a change?'],
  feed: ['How many products are ready?', 'Why start with Google?', 'Can we add Instagram?'],
  ads: ['Which ads waste money?', 'What do people view but not buy?'],
  stock: ['What is running out of stock?', 'How are my orders?'],
  profit: ['What did I earn this week?', 'Which products lose money?'],
};
/** Suggested questions for a chat. A group gets the ones the whole team can answer. */
export const asksOf = (e?: Employee) => (e ? e.made?.asks ?? ASKS[e.id] ?? ['What did you change?', 'What do you do first?'] : ['What still needs fixing?', 'What did you change?', 'How do I undo a change?']);

export const GROUP_IDEAS = [
  { name: 'New collection', goal: 'Get new products checked, written up and onto your channels', members: ['lifty', 'catalog', 'feed'] },
  { name: 'Peak season', goal: 'Keep ads, stock and profit in balance when sales go up', members: ['lifty', 'ads', 'stock', 'profit'] },
  { name: 'Price review', goal: 'Look at costs, fees and ads before you change a price', members: ['lifty', 'profit', 'ads'] },
];
export const AUTOMATIONS = [
  { id: 'feed', title: 'Daily feed check', text: 'Check every product against channel rules', when: 'Every morning', who: 'feed', glyph: 'layer', on: true },
  { id: 'data', title: 'New product check', text: 'Fill gaps when you add a product', when: 'When a product is added', who: 'catalog', glyph: 'box', on: true },
  { id: 'mail', title: 'Monday summary', text: 'What we did, what changed and what needs you', when: 'Every Monday', who: 'lifty', glyph: 'doc', on: true },
  { id: 'price', title: 'Price mismatch', text: 'Tell me when a feed price and a product page differ', when: 'Every hour', who: 'feed', glyph: 'bell', on: false },
  { id: 'views', title: 'Viewed but not bought', text: 'Find products that get views but no orders', when: 'Every week', who: 'ads', glyph: 'eye', on: false },
  { id: 'low', title: 'Low stock warning', text: 'Warn me before a product runs out', when: 'Every morning', who: 'stock', glyph: 'bag', on: false },
] as const;

/* ---------- Agents the owner can add ---------- */

export type Reply = Pick<Message, 'text' | 'table'>;
export interface Template { id: string; name: string; category: string; tint: Tint; job: string; skills: [string, string][]; apps: AppId[]; asks: string[]; /** Finds this template in the owner's own description. */ words: RegExp; reply: (text: string, c: Facts) => Reply }
const price = (title: string) => PRODUCTS.find((p) => p.title === title)!.price;
const HEADLINES = ['Trail shoes for every season', 'Backpacks that carry it all', 'Warm layers, light to carry', 'Camping gear, ready to go'];

export const TEMPLATES: Template[] = [
  { id: 'title', name: 'Title Writer', category: 'Product data', tint: 'mint', job: 'Writes product titles that match how shoppers search', skills: [['Rewrite titles', 'Uses the type, colour and sizes you already have'], ['Keep the original', 'Every title can be put back']], apps: ['store'], asks: ['Show me three better titles', 'What makes a good title?'], words: /title/i,
    reply: (t) => (/good title/i.test(t) ? { text: 'Say what it is first, then who it’s for, the colour and the size. Leave out words like “SALE!”, because Google rejects them.' } : { text: 'Here are three. I only used what your store already says, and nothing is changed yet.', table: { head: ['Now', 'Better'], rows: [['Down jacket', 'Down jacket for men, size M'], ['Hiking poles', 'Hiking poles, set of 2'], ['Head torch 400', 'Head torch, 400 lumen']] } }) },
  { id: 'lang', name: 'Translator', category: 'Product data', tint: 'info', job: 'Translates your products for a new country', skills: [['Translate titles', 'German and French in this prototype'], ['Keep sizes and colours right', 'Checks each value after translating']], apps: ['store'], asks: ['Translate my titles to German', 'Translate my titles to French'], words: /translat|german|french|language/i,
    reply: (t) => (/french|france/i.test(t) ? { text: 'Four examples. I can do the rest the same way.', table: { head: ['Now', 'French'], rows: [['Camping stove', 'Réchaud de camping'], ['Down jacket', 'Doudoune'], ['Hiking poles', 'Bâtons de randonnée'], ['Rain trousers', 'Pantalon de pluie']] } } : { text: 'Four examples. I can do the rest the same way.', table: { head: ['Now', 'German'], rows: [['Camping stove', 'Campingkocher'], ['Down jacket', 'Daunenjacke'], ['Hiking poles', 'Wanderstöcke'], ['Rain trousers', 'Regenhose']] } }) },
  { id: 'photo', name: 'Photo Checker', category: 'Product data', tint: 'warning', job: 'Finds photos that are hard to see on a channel', skills: [['Check every photo', 'Contrast, cropping and size'], ['Group similar problems', 'So you fix them in one go']], apps: ['store'], asks: ['Which photos need work?', 'What does a good photo need?'], words: /photo|image|picture/i,
    reply: (t) => (/good photo/i.test(t) ? { text: 'One product, the whole item in view, and a background that makes it stand out. No text or logos on the picture.' } : { text: 'Three photos are hard to see on a white background. A light grey background would fix them. The others look fine.', table: { head: ['Product', 'Problem'], rows: [['Trail socks (3 pack)', 'White on white'], ['Insulated bottle 1L', 'Cut off at the top'], ['Fleece midlayer', 'Too dark']] } }) },
  { id: 'rules', name: 'Rules Checker', category: 'Channels', tint: 'primary', job: 'Checks products against channel rules before you send', skills: [['Check required details', 'Size, colour, price and barcode'], ['Explain in plain words', 'What is wrong and how to fix it']], apps: ['store', 'google'], asks: ['Check my products', 'What does Google not allow?'], words: /rule|reject|complian/i,
    reply: (t, c) => (/not allow/i.test(t) ? { text: 'The usual reasons are a missing size, colour or barcode, a price that differs from the product page, and words like “SALE!” in a title.' } : { text: needsFixing(c) }) },
  { id: 'promo', name: 'Promotion Planner', category: 'Sales', tint: 'neutral', job: 'Suggests what to put on sale, based on your stock', skills: [['Find slow stock', 'Looks at what you have most of'], ['Suggest a price', 'You always decide']], apps: ['store'], asks: ['What should I put on sale?', 'Plan a January sale'], words: /sale\b|discount|promot/i,
    reply: (t) => ({ text: `${/january/i.test(t) ? 'I would run it for two weeks with these four.' : 'You have the most of these four.'} This is 15% off, and only a suggestion. I never change a price.`, table: { head: ['Product', 'In stock', 'Now', 'Sale'], rows: [...PRODUCTS].sort((a, b) => b.stock - a.stock).slice(0, 4).map((p) => [p.title, String(p.stock), eur2(p.price), eur2(p.price * 0.85)]) } }) },
  { id: 'bundle', name: 'Bundle Builder', category: 'Sales', tint: 'mint', job: 'Puts products together that sell well as a set', skills: [['Match what people buy together', 'From your own orders'], ['Work out the set price', 'Based on your current prices']], apps: ['store'], asks: ['Which products go together?', 'Make a set for under €150'], words: /bundle|\bset\b|together/i,
    reply: (t) => { const sets = [['Trail Runner 2', 'Trail socks (3 pack)'], ['Camping stove', 'Insulated bottle 1L'], ...(/150/.test(t) ? [] : [['Alpine 30L backpack', 'Hiking poles']])]; return { text: /150/.test(t) ? 'These sets stay under €150.' : 'People often buy these together, and all are in stock.', table: { head: ['Set', 'Together'], rows: sets.map((x) => [x.join(' + '), eur2(x.reduce((n, p) => n + price(p), 0))]) } }; } },
  { id: 'cap', name: 'Caption Writer', category: 'Marketing', tint: 'neutral', job: 'Writes captions for Facebook and Instagram posts', skills: [['Write in your tone', 'Short, clear and without empty claims'], ['Use real details', 'Only what your store says']], apps: ['store', 'meta'], asks: ['Write three captions', 'Write a caption for the camping stove'], words: /caption|instagram|facebook|social/i,
    reply: (t) => (/stove/i.test(t) ? { text: '“Coffee tastes better outside. The camping stove is ready when you are.”' } : { text: 'Three you can use this week:', table: { head: ['Product', 'Caption'], rows: [['Trail Runner 2', 'New trail, same shoes. Ready when you are.'], ['Hiking poles', 'Your knees will thank you on the way down.'], ['Insulated bottle 1L', 'One litre. Hot in winter, cold in summer.']] } }) },
  { id: 'copy', name: 'Ad Text Writer', category: 'Marketing', tint: 'warning', job: 'Writes short ad headlines that fit Google’s limits', skills: [['Write headlines', 'Each one fits in 30 characters'], ['Count every character', 'So nothing gets cut off']], apps: ['store', 'ads'], asks: ['Write four headlines', 'Is my store name too long?'], words: /headline|ad text|advert/i,
    reply: (t) => (/name/i.test(t) ? { text: `${STORE.name.length > 25 ? 'Yes' : 'No'}. “${STORE.name}” has ${STORE.name.length} characters, and a business name may have 25.` } : { text: 'All four fit in Google’s 30 characters:', table: { head: ['Headline', 'Characters'], rows: HEADLINES.map((x) => [x, String(x.length)]) } }) },
  { id: 'report', name: 'Report Writer', category: 'Reports', tint: 'info', job: 'Turns your store’s figures into a short report', skills: [['Collect the figures', 'Products, channels and changes'], ['Write it in plain words', 'One page you can forward']], apps: ['store', 'google'], asks: ['Write a report for my partner', 'What changed this week?'], words: /report|summary/i,
    reply: (_, c) => ({ text: `${STORE.name}, short report. ${c.decisions ? `${c.decisions} ${c.decisions === 1 ? 'decision is' : 'decisions are'} waiting for you on Today.` : 'Nothing is waiting for you.'}`, table: { head: ['What', 'Now'], rows: [['Products in the store', String(c.total)], ['Ready for Google', String(c.eligible)], ['Waiting for a detail', String(c.total - c.eligible)], ['Tasks finished by the team', String(c.tasks.filter((x) => x.status === 'done').length)]] } }) },
];
console.assert(HEADLINES.every((x) => x.length <= 30), 'headlines fit');
/** The template an owner's own words describe, if any. */
export const templateFor = (text: string) => TEMPLATES.find((t) => t.words.test(text));

/* ---------- Prepared answers that follow the store ---------- */

/** What an answer can use: the live state of the store and the team. */
export interface Facts { tasks: Task[]; runs: Run[]; names: string[]; total: number; eligible: number; barcodes: number; colours: number; decisions: number; connected: boolean; firstDay: boolean }

const needsFixing = (c: Facts) => {
  const parts = [c.barcodes && `${c.barcodes} need a barcode`, c.colours && `${c.colours} need a colour`].filter(Boolean);
  const wait = c.decisions ? ` ${c.decisions} ${c.decisions === 1 ? 'decision waits' : 'decisions wait'} for you on Today.` : '';
  return parts.length ? `${c.total - c.eligible} products can’t go to Google yet: ${parts.join(' and ')}.${wait}` : `All ${c.total} products have the details Google asks for. We keep checking.${wait}`;
};

/** An answer from the live state, or undefined when the question is about something else. `who` answers; built-in agents only speak for their own work. */
export function answer(who: Employee, text: string, c: Facts): Reply | undefined {
  if (who.made) {
    if (!c.connected) return { text: 'I need your products for that. Connect your store first, then ask me again.' };
    const t = TEMPLATES.find((x) => x.id === who.made!.from);
    if (t && (who.made.asks.includes(text.trim()) || t.words.test(text))) return t.reply(text, c);
    return /can you do|you do first/i.test(text) ? { text: `You described my job as: “${who.outcome}” In the real product I would do exactly that with your store’s data. In this prototype I only have prepared answers.` } : undefined;
  }
  if (!c.connected) return undefined;
  const say = (t: string): Reply => ({ text: t });
  const at = progressOfJobs(c.runs).channels;
  if (/undo|original/i.test(text)) return say('Every change shows the old value next to the new one, with Undo beside it. Sending products to a channel can’t be taken back fully, so that always waits for your yes.');
  if (/still needs|needs? fixing|unfinished/i.test(text)) return say(needsFixing(c));
  if (/did you change|what.*changed|have you done/i.test(text)) {
    const done = c.tasks.filter((t) => t.status === 'done' && (who.id === 'lifty' || t.who === who.id)).slice(0, 4);
    return done.length ? { text: `${who.id === 'lifty' ? 'The newest things the team finished' : 'The newest things I finished'}. No price changed without your yes.`, table: { head: ['What', 'When'], rows: done.map((t) => [t.title, t.time ?? '']) } } : say('Nothing yet. Everything I do shows under Work, in my details.');
  }
  if (/you do first/i.test(text) && who.firstTask) return say(`${who.firstTask}. I ask you before anything goes live.`);
  switch (who.id) {
    case 'lifty':
      return /who is on|who.*team/i.test(text) ? say(`Your team is ${c.names.slice(0, -1).join(', ')} and ${c.names[c.names.length - 1]}. I bring each one in when there’s work for them.`) : undefined;
    case 'feed':
      if (/why.*google/i.test(text)) return say('Google Shopping listings are free, and people there are already searching for what you sell. Other channels can use the same product data afterwards.');
      if (/instagram|facebook|meta/i.test(text)) return say(at.meta ? `They’re already set up: ${at.meta.text}.` : 'Yes. The same product data works there, so it’s little extra work. Ask for “Sell on Instagram and Facebook” in the Store team chat, and the Instagram Specialist joins us.');
      if (/ready|google|feed|publish/i.test(text)) return say(at.google ? `${c.eligible} of ${c.total} products pass every check. On Google Shopping right now: ${at.google.text}.` : `${c.eligible} of ${c.total} products pass every check. Nothing goes to Google until you connect it and say yes.`);
      return undefined;
    case 'ads': {
      if (/view|buy/i.test(text) && at.visits) return say(`Insulated bottle 1L had 231 views and no orders. Now: ${at.visits.text}.`);
      if (!/ads?\b|cost|spen[dt]|wast/i.test(text)) return undefined;
      if (at.ads?.text.includes('waste')) return say(`In ten days your ads cost ${eur2(ADS.reduce((n, x) => n + x.cost, 0))}. ${eur2(WASTE.reduce((n, x) => n + x.cost, 0))} of that went to ${WASTE.length} products that sold nothing.`);
      return say('There isn’t enough data to judge your ads yet. I tell you as soon as there is.');
    }
    case 'stock':
      if (/order/i.test(text)) return say(`${at.ebay?.text.includes('orders') ? `eBay brought ${EBAY.reduce((n, x) => n + x.qty, 0)} orders in its first week. ` : ''}Yesterday’s orders all match the stock in your store.`);
      return undefined;
    case 'profit':
      if (/earn|week/i.test(text)) return say(c.firstDay ? 'Your first week isn’t over yet. In 7 days I show your revenue and what is left of it after every cost.' : 'Last 7 days: €8,940 in sales and €3,110 profit, up 7%. It’s an estimate, because 4 products have no cost price.');
      if (/lose|losing/i.test(text)) return say('The camping stove is the one to watch. With its cost price filled in I can tell you exactly what each one earns.');
      return undefined;
    default: return undefined;
  }
}
