// What the jobs did to each channel, and which results the store reached.
import { EBAY, FIRST, LISTED, Run, WASTE, eur2, readyOf, workDone } from './jobs';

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
/** Where each channel stands after the jobs, and the steps the store reached, in the order the owner took them. */
export interface Board {
  channels: Partial<Record<ChannelId, ChannelState>>;
  steps: Step[];
}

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

/** Where each channel stands and which steps were reached, over all jobs. */
export function progressOfJobs(runs: Run[]): Board {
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
