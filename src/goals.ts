// The goals on Growth ideas. Each step is a real job or an agent to add, so progress follows what the team did. Sample data, like data.ts.
export interface GoalStep {
  title: string;
  who: string;
  /** JOBS id that does this step. */
  job?: string;
  /** Scene of the job where this agent's work finishes the step; without it the whole job must be finished. */
  scene?: string;
}
export interface Goal { id: string; title: string; text: string; why: string; steps: GoalStep[] }

// Order matters: Today shows the first open goal, so the ones that need an extra agent come later.
export const GOALS: Goal[] = [
  { id: 'channels', title: 'Sell in more places', text: 'Put the same clean product data to work on Google, Instagram and eBay.', why: '62% of your sales are apparel and footwear, which sell well on Instagram.', steps: [
    { title: 'Publish on Google Shopping', who: 'feed', job: 'google' },
    { title: 'Sell on Instagram and Facebook', who: 'instagram', job: 'meta' },
    { title: 'Sell on eBay', who: 'ebay', job: 'ebay' },
  ] },
  { id: 'germany', title: 'Expand into Germany', text: 'German product titles and a separate feed for Google Shopping in Germany.', why: '14% of your store visits come from Germany, and you don’t sell there yet.', steps: [
    { title: 'Translate your titles into German', who: 'catalog', job: 'germany', scene: 'prepare' },
    { title: 'Build and send the Germany feed', who: 'feed', job: 'germany' },
  ] },
  { id: 'ads', title: 'Get more from your ads', text: 'Stop paying for products that don’t sell, and fix the ones people only look at.', why: 'Your ads haven’t been checked yet, so you can’t see which products earn back their cost.', steps: [
    { title: 'Find wasted ad spend', who: 'ads', job: 'ads' },
    { title: 'Fix products people view but don’t buy', who: 'ads', job: 'visits' },
  ] },
  { id: 'profit', title: 'Protect your profit', text: 'Know what each product really earns, and keep your prices in line with the market.', why: '4 products have no cost price, so their profit is only an estimate.', steps: [
    { title: 'See what a product really earns', who: 'profit', job: 'profit' },
    { title: 'Compare your prices with the market', who: 'pricing' },
  ] },
  { id: 'bundle', title: 'Get bigger orders', text: 'Offer Trail Runner 2 and trail socks as one set.', why: '31% of Trail Runner 2 orders already include trail socks.', steps: [
    { title: 'Put the set together', who: 'catalog', job: 'bundle', scene: 'prepare' },
    { title: 'Set a fair price and add it to your store', who: 'profit', job: 'bundle' },
  ] },
];
