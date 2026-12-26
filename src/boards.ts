// What the setup preview shows for the jobs: where the store is connected, how each channel does, and how far the store has climbed.
import { ADS, EBAY, FIRST, LISTED, Run, WASTE, eur2, outOf, readyOf, stovePrice, stoveProfit, workDone } from './jobs';

export type Tone = 'ok' | 'warn' | 'info' | 'quiet';
export type ChannelId = 'google' | 'meta' | 'ebay' | 'ads' | 'visits';
/** How products or numbers move between Channel Lift and a channel. `in` only reads. */
export type Link = 'none' | 'linked' | 'out' | 'in' | 'stuck';
export interface ChannelState { text: string; tone: Tone; link: Link; /** Listings that are at the channel now. */ listings?: number }
export type Step = 'store' | 'check' | 'feed' | ChannelId | 'profit';

export const CHANNELS: { id: ChannelId; name: string; logo?: string; /** The employee who works there. */ who: string }[] = [
  { id: 'google', name: 'Google Shopping', logo: '/channel-logos/google.svg', who: 'feed' },
  { id: 'meta', name: 'Instagram & Facebook', logo: '/meta-logo.png', who: 'instagram' },
  { id: 'ebay', name: 'eBay', who: 'ebay' },
  { id: 'ads', name: 'Google Ads', logo: '/google-ads-logo.png', who: 'ads' },
  { id: 'visits', name: 'Google Analytics', logo: '/google-analytics-logo.png', who: 'ads' },
];
/** What the store reached with each step up. */
export const STEPS: Record<Step, string> = {
  store: 'Store connected', check: 'Products checked', feed: 'Feed built', google: 'Sent to Google', meta: 'Sent to Meta',
  ebay: 'Live on eBay', ads: 'Ads checked', visits: 'Visits checked', profit: 'Real profit known',
};

export interface Board {
  title: string;
  sub: string;
  channels: Partial<Record<ChannelId, ChannelState>>;
  /** Steps reached after setup, in the order the owner took them. */
  steps: Step[];
  /** The latest news about the store itself, such as its profit. */
  store?: [text: string, tone: Tone];
  /** Products that can be sold now; unset while the team still adds details. */
  ready?: number;
  /** The channel the newest job is about. */
  focus?: ChannelId;
}

const NOTHING = 'Nothing goes live without your yes.';
const orders = EBAY.reduce((n, x) => n + x.qty, 0);
const wasted = eur2(WASTE.reduce((n, x) => n + x.cost, 0));

/** What a finished or running scene means for its channel; undefined leaves the channel as it was. */
function channelOf(job: string, scene: string, done: boolean, n: number, eligible: number): ChannelState | undefined {
  const s = (text: string, tone: Tone, link: Link, listings?: number): ChannelState => ({ text, tone, link, listings });
  switch (`${job}.${scene}`) {
    case 'google.details': return s(`${eligible} ready`, 'info', 'none');
    case 'google.checked': case 'google.connect': return s(`${n} ready`, 'info', 'none');
    case 'google.ready': return s(`${n} wait for your yes`, 'info', 'linked');
    case 'google.sending': if (done) return s(`${FIRST} of ${n} arrived`, 'warn', 'stuck'); // falls through
    case 'google.sent': case 'google.retry': return done ? s(`${n} in review`, 'info', 'out', n) : s('Sending…', 'info', 'out');
    case 'google.answers': return done ? s(`${n - 1} live, 1 needs you`, 'warn', 'out', n - 1) : s(`${n} in review`, 'info', 'out', n);
    case 'google.fixed': return s(done ? `${n - 1} live, 1 in review` : `${n - 1} live`, 'ok', 'out', done ? n : n - 1);
    case 'google.left': return s(`${n - 1} live`, 'ok', 'out', n - 1);
    case 'meta.prepare': case 'meta.wait': return done ? s(`${eligible} ready`, 'info', 'linked') : s('Preparing…', 'info', 'linked');
    case 'meta.sent': return done ? s(`${eligible} in review`, 'info', 'out', eligible) : s('Sending…', 'info', 'out');
    case 'ebay.prepare': case 'ebay.wait': return done ? s(`${LISTED} ready`, 'info', 'linked') : s('Preparing…', 'info', 'linked');
    case 'ebay.list': return done ? s(`${LISTED} live`, 'ok', 'out', LISTED) : s('Sending…', 'info', 'out');
    case 'ebay.week': return done ? s(`${orders} orders, 1 runs low`, 'warn', 'out', LISTED) : s(`${LISTED} live`, 'ok', 'out', LISTED);
    case 'ebay.off': return s(`${orders} orders, ${LISTED - 1} live`, 'ok', 'out', LISTED - 1);
    case 'ebay.remind': return s(`${orders} orders, ${LISTED} live`, 'ok', 'out', LISTED);
    case 'ads.reading': return done ? s('Too early to judge', 'quiet', 'in') : s('Reading…', 'info', 'in');
    case 'ads.found': return done ? s(`${wasted} wasted`, 'warn', 'in') : s('Reading…', 'info', 'in');
    case 'ads.cut': return s(`${wasted} waste stopped`, 'ok', 'in');
    case 'ads.kept': case 'visits.kept': return s('Watching', 'quiet', 'in');
    case 'visits.found': return done ? s('231 views, 0 sales', 'warn', 'in') : s('Reading…', 'info', 'in');
    case 'visits.used': return s('Clearer text is live', 'ok', 'in');
    default: return undefined;
  }
}
const REACHED: Record<string, Step> = { 'google.sent': 'google', 'google.retry': 'google', 'meta.sent': 'meta', 'ebay.list': 'ebay', 'ads.found': 'ads', 'visits.found': 'visits', 'profit.result': 'profit' };

/** Title and line under it for the newest job. */
function wordsOf(run: Run, done: boolean, undone: boolean): [string, string] {
  const v = run.vals;
  const n = readyOf(v);
  const scene = run.steps[run.steps.length - 1].scene;
  switch (run.job) {
    case 'google': switch (scene) {
      case 'details': return done ? [`${v.eligible} products ready for Google`, 'The last 4 need a colour, and your yes.'] : ['Adding the 8 barcodes', 'Then these products can go to Google too.'];
      case 'checked': return [done ? `${n} products ready for Google` : 'Checking the team’s work', 'Every price is still the one from your store.'];
      case 'sent': return done ? [`${n} products sent to Google`, 'Google reviews them before shoppers see them.'] : ['Sending to Google', 'You approved this.'];
      case 'sending': return done ? ['Google stopped answering', `${FIRST} products arrived and ${n - FIRST} wait here. Nothing is lost.`] : ['Sending to Google', 'You approved this.'];
      case 'retry': return [done ? `${n} products sent to Google` : 'Sending the rest', 'Each product goes once.'];
      case 'answers': return done ? [`${n - 1} products are on Google Shopping`, 'One needs your decision.'] : ['Reading Google’s answers', 'One day later.'];
      case 'fixed': return undone ? ['The old price is back', 'The storm shell jacket stays off Google.'] : [`${n - 1} products are on Google Shopping`, 'Google checks the corrected one again.'];
      case 'left': return [`${n - 1} products are on Google Shopping`, 'The storm shell jacket stays off Google.'];
      case 'ready': return [`${n} products wait for your yes`, `${outOf(v) ? `${outOf(v)} are left out. ` : ''}${NOTHING}`];
      default: return [`${n} products ready for Google`, NOTHING];
    }
    case 'meta':
      if (scene === 'sent') return [done ? `${v.eligible} products sent to Meta` : 'Sending to Meta', 'Meta checks them before shoppers see them.'];
      if (scene === 'prepare' || scene === 'wait') return [done ? `${v.eligible} products ready for Meta` : 'Building your Meta catalog', 'The same product data, used again.'];
      return ['Your products, on Instagram too', NOTHING];
    case 'ads':
      if (scene === 'found') return done ? ['Two products cost money and sell nothing', `${WASTE.length} of ${ADS.length} advertised products, over ten days.`] : ['Checking ten days of ads', 'Cost, clicks and orders per product.'];
      if (scene === 'cut' && !undone) return ['Two products are out of your ads', 'They stay in the free listings.'];
      if (scene === 'cut' || scene === 'kept') return ['Your ads stay as they are', 'The Ads Analyst keeps watching.'];
      return ['Which ads earn their money?', 'Read-only. No budget or bid changes.'];
    case 'visits':
      if (scene === 'found' && done) return ['Seen 231 times, never bought', 'A clearer description may help.'];
      if (scene === 'used' && !undone) return ['The bottle has a new description', 'Compared again in 30 days.'];
      if (scene === 'used' || scene === 'kept') return ['The description stays the same', 'The Ads Analyst keeps watching.'];
      return ['What do visitors look at?', 'Read-only.'];
    case 'ebay':
      if (scene === 'week') return done ? [`${orders} orders in the first week`, 'One product runs out in about 3 days.'] : ['Reading the week’s orders', 'One week later.'];
      if (scene === 'off' && !undone) return ['The last 6 are kept for your store', 'Everything else stays on eBay.'];
      if (scene === 'off') return ['The socks are back on eBay', '6 left, about 3 days.'];
      if (scene === 'remind') return ['Reminder set', 'Stock is checked every day.'];
      if (scene === 'list') return [done ? 'Your best sellers are on eBay' : 'Sending to eBay', 'Stock stays the same everywhere.'];
      if (scene === 'prepare' || scene === 'wait') return [done ? 'Your eBay listings are ready' : 'Preparing your eBay listings', 'The same product data, used again.'];
      return ['Your best sellers, on eBay too', NOTHING];
    case 'profit': {
      const cost = v.cost ?? 0;
      const keeps = stoveProfit(cost);
      if (scene === 'costs') return done ? ['One number is missing', 'What you pay for a camping stove.'] : ['Collecting every cost', 'VAT, purchase price, shipping and fees.'];
      if (scene === 'raised' && !undone) return [`Each stove now earns ${eur2(stoveProfit(cost, stovePrice(cost)))}`, 'After every cost.'];
      return done ? [keeps < 0 ? `Each stove loses ${eur2(-keeps)}` : `Each stove earns ${eur2(keeps)}`, 'After VAT, purchase price, shipping and fees.'] : ['Working out the profit', 'After every cost.'];
    }
    case 'germany':
      if (scene === 'sent') return [done ? `${v.eligible} products sent to Google in Germany` : 'Sending to Google in Germany', 'Google checks them before shoppers see them.'];
      if (scene === 'prepare' || scene === 'wait') return [done ? `${v.eligible} products ready for Germany` : 'Getting ready for Germany', 'German titles, your own prices.'];
      return ['Your products, in Germany too', NOTHING];
    case 'bundle':
      if (scene === 'made') return [done ? 'The set is in your store' : 'Adding the set to your store', 'Trail Runner 2 with trail socks, €129.'];
      return [scene === 'prepare' && done ? 'The set is ready for €129' : 'Two products, one set', NOTHING];
    default: return scene === 'report' && !done ? ['Everyone reports', 'Sample numbers for one week.'] : ['€8,940 in sales, €3,110 profit', 'Sample numbers. Stock is the biggest thing to fix.'];
  }
}

/** Where each channel stands and which steps were reached, over all jobs. */
export function progressOfJobs(runs: Run[]): Pick<Board, 'channels' | 'steps'> {
  const channels: Board['channels'] = {};
  const steps: Step[] = [];
  for (const run of runs) run.steps.forEach(({ scene }, i) => {
    // An undone change leaves the channel as it was before.
    if (run.undone?.includes(i)) return;
    const done = i < run.steps.length - 1 || workDone(run);
    const state = channelOf(run.job, scene, done, readyOf(run.vals), run.vals.eligible);
    if (state) channels[run.job as ChannelId] = state;
    const step = REACHED[`${run.job}.${scene}`];
    if (step && done && !steps.includes(step)) steps.push(step);
  });
  return { channels, steps };
}

/** Everything the jobs reached so far, told by the newest one. */
export function boardOf(runs: Run[]): Board {
  const { channels, steps } = progressOfJobs(runs);
  const run = runs[runs.length - 1];
  const last = run.steps.length - 1;
  const done = workDone(run);
  const undone = !!run.undone?.includes(last);
  const { scene } = run.steps[last];
  const [title, sub] = wordsOf(run, done, undone);
  const cost = run.vals.cost ?? 0;
  const at = scene === 'raised' && !undone ? stovePrice(cost) : undefined;
  const keeps = stoveProfit(cost, at);
  const store: Board['store'] =
    run.job === 'week' && (scene !== 'report' || done) ? ['€8,940 this week', 'ok']
    : run.job !== 'profit' ? undefined
    : scene === 'costs' ? (done ? ['Cost needed', 'warn'] : undefined)
    : done || at ? [`Stove: ${eur2(keeps)}`, keeps < 4 ? 'warn' : 'ok'] : undefined;
  return { title, sub, channels, steps, store, ready: scene === 'details' && !done ? undefined : readyOf(run.vals), focus: CHANNELS.find((c) => c.id === run.job)?.id };
}
