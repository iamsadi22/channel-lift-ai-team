// Sample data for the prototype. Nothing here is a real store, order or person.
window.DEMO = {
  store: { name: 'Northwind Outdoor', platform: 'Shopify', products: 248, orders12m: 1312 },

  agents: {
    lifty: { name: 'Lifty', role: 'Head of Commerce', tint: 'blue', core: true,
      owns: 'Runs the team. Plans the week, settles conflicts between employees, writes your daily standup and suggests new hires and channels.',
      perms: [
        { id: 'plan', label: 'Give work to employees', def: 'quiet' },
        { id: 'hire', label: 'Hire an employee', locked: 'Spends money' },
        { id: 'channel', label: 'Add a channel or market', locked: 'Changes where you sell' } ] },
    gia: { name: 'Gia', role: 'Google Shopping manager', tint: 'mint', core: true,
      owns: 'Owns your Google Merchant Center feed: product data, validation, disapprovals and fixes. You never have to open Merchant Center.',
      perms: [
        { id: 'fix', label: 'Fix feed errors from your own product data', def: 'tell' },
        { id: 'pause', label: 'Pause out-of-stock products', def: 'quiet' },
        { id: 'resend', label: 'Re-send changed products to Google', def: 'quiet' },
        { id: 'publish', label: 'First publish of a feed', locked: 'First publish to a channel' },
        { id: 'remove', label: 'Remove a product from Google', locked: 'Removes a product from a channel' } ] },
    theo: { name: 'Theo', role: 'Catalog & stock manager', tint: 'info', core: true,
      owns: 'Keeps the catalog complete and the stock true: missing attributes, categories, low stock and restock alerts.',
      perms: [
        { id: 'attributes', label: 'Fill missing attributes from your descriptions', def: 'ask' },
        { id: 'category', label: 'Map products to channel categories', def: 'tell' },
        { id: 'stock', label: 'Warn about low stock', def: 'quiet' } ] },
    penny: { name: 'Penny', role: 'Sales & profit analyst', tint: 'warning', core: true,
      owns: 'Watches sales, margins and sales blockers. Finds where profit leaks and where it can grow.',
      perms: [
        { id: 'report', label: 'Send weekly results', def: 'quiet' },
        { id: 'blocker', label: 'Open a task for a sales blocker', def: 'tell' },
        { id: 'price', label: 'Change a price', locked: 'Changes a price' } ] },
    mika: { name: 'Mika', role: 'Meta Shop & Ads manager', tint: 'rose', price: 19,
      owns: 'Runs your Facebook and Instagram catalog: feed, product sets for ads and catalog errors.',
      does: ['Builds and keeps your Meta catalog in sync', 'Makes product sets for your best sellers', 'Fixes catalog rejections'],
      needs: 'Your Meta business account (one sign-in)',
      first: { title: 'Build the Meta catalog from 236 ready products', progress: 10 },
      perms: [
        { id: 'fix', label: 'Fix catalog errors', def: 'tell' },
        { id: 'publish', label: 'First publish of the catalog', locked: 'First publish to a channel' } ] },
    sage: { name: 'Sage', role: 'Product SEO writer', tint: 'mint', price: 19,
      owns: 'Writes titles and descriptions that rank on Google and convert, in your brand voice.',
      does: ['Rewrites weak product titles', 'Adds size, material and use to descriptions', 'Tests new titles on low-click products'],
      needs: 'Products and Google clicks (already connected)',
      first: { title: 'Rewrite 140 weak titles, best sellers first', progress: 5 },
      perms: [
        { id: 'titles', label: 'Change titles in channel feeds', def: 'ask' },
        { id: 'store', label: 'Change titles in your Shopify store', def: 'ask' } ] },
    iris: { name: 'Iris', role: 'Market intelligence', tint: 'info', price: 20,
      owns: 'Watches competitor prices and demand trends for your products and tells the team what moves.',
      does: ['Tracks competitor prices on your top 50 products', 'Spots rising searches in your categories', 'Weekly market brief'],
      needs: 'Products (already connected)',
      first: { title: 'Find competitors for the top 50 products', progress: 5 },
      perms: [ { id: 'brief', label: 'Send the weekly market brief', def: 'quiet' } ] },
    eddie: { name: 'Eddie', role: 'eBay marketplace manager', tint: 'warning', price: 24,
      owns: 'Lists your products on eBay, keeps stock in sync and brings eBay orders into your store.',
      does: ['Lists products with the right eBay category', 'Syncs stock both ways', 'Imports eBay orders'],
      needs: 'Your eBay seller account (one sign-in)',
      first: { title: 'Check which products fit eBay categories', progress: 5 },
      perms: [ { id: 'list', label: 'List a new product on eBay', locked: 'Adds products to a channel' } ] },
    otto: { name: 'Otto', role: 'Pricing watcher', tint: 'rose', price: 15,
      owns: 'Suggests price changes from margin, stock and demand. Never changes a price without you.',
      does: ['Flags products priced below margin', 'Suggests clearance prices for slow stock', 'Watches promotions end on time'],
      needs: 'Products and costs (already connected)',
      first: { title: 'Check margins on all 248 products', progress: 5 },
      perms: [ { id: 'price', label: 'Change a price', locked: 'Changes a price' } ] }
  },

  core: ['lifty', 'gia', 'theo', 'penny'],
  market: ['mika', 'sage', 'iris', 'eddie', 'otto'],
  recommended: { sage: '140 products have titles under 40 characters', mika: '62% of your sales are apparel and footwear, which sell well on Instagram' },

  products: [
    { name: 'Trail Runner 2 shoes', sku: 'NW-TR2-42', stock: 34, price: 139, cost: 61, sold: 88, google: 'Active' },
    { name: 'Merino base layer', sku: 'NW-MBL-M', stock: 0, price: 79, cost: 31, sold: 64, google: 'Paused by Gia', note: 'Out of stock in M and L' },
    { name: 'Alpine 30L backpack', sku: 'NW-ALP-30', stock: 51, price: 129, cost: 58, sold: 22, google: 'Active', note: 'Sales down 38% in 30 days' },
    { name: 'Featherlight down jacket', sku: 'NW-FDJ-S', stock: 12, price: 219, cost: 96, sold: 41, google: 'Active' },
    { name: 'Carbon trekking poles', sku: 'NW-CTP-01', stock: 27, price: 89, cost: 33, sold: 19, google: 'Missing GTIN' },
    { name: 'Insulated bottle 750 ml', sku: 'NW-IB-750', stock: 140, price: 32, cost: 9, sold: 120, google: 'Active' },
    { name: 'Storm rain shell', sku: 'NW-SRS-L', stock: 0, price: 159, cost: 70, sold: 37, google: 'Paused by Gia', note: 'Restock due Jan 4' },
    { name: 'Wool hiking socks, 3 pack', sku: 'NW-WHS-3', stock: 210, price: 29, cost: 8, sold: 156, google: 'Active' },
    { name: 'Compact camping stove', sku: 'NW-CCS-01', stock: 8, price: 69, cost: 0, sold: 14, google: 'Active', note: 'No cost entered' },
    { name: 'Headlamp 400', sku: 'NW-HL-400', stock: 66, price: 45, cost: 15, sold: 73, google: 'Active' },
    { name: 'Sleeping bag −5 °C', sku: 'NW-SB-5', stock: 0, price: 189, cost: 82, sold: 9, google: 'Discontinued' },
    { name: 'Classic hiking cap', sku: 'NW-CHC-01', stock: 95, price: 25, cost: 7, sold: 47, google: 'Missing color' }
  ],

  orders: [
    { id: '#4821', time: 'Today 09:12', channel: 'Google Shopping', items: 'Trail Runner 2 shoes', total: 139, profit: 52 },
    { id: '#4820', time: 'Today 08:47', channel: 'Online store', items: 'Wool hiking socks ×2, Headlamp 400', total: 103, profit: 58 },
    { id: '#4819', time: 'Today 07:30', channel: 'Google Shopping', items: 'Featherlight down jacket', total: 219, profit: 87 },
    { id: '#4818', time: 'Yesterday 22:05', channel: 'Online store', items: 'Insulated bottle 750 ml', total: 32, profit: 17 },
    { id: '#4817', time: 'Yesterday 19:41', channel: 'Google Shopping', items: 'Alpine 30L backpack', total: 129, profit: 48 },
    { id: '#4816', time: 'Yesterday 16:13', channel: 'Online store', items: 'Classic hiking cap, Wool hiking socks', total: 54, profit: 30 },
    { id: '#4815', time: 'Yesterday 11:58', channel: 'Google Shopping', items: 'Headlamp 400 ×2', total: 90, profit: 51 },
    { id: '#4814', time: 'Dec 24 18:20', channel: 'Online store', items: 'Compact camping stove', total: 69, profit: null }
  ],

  kpis: [
    { label: 'Revenue, last 7 days', value: '€8,940', change: 'Up 12% on the week before' },
    { label: 'Net profit, last 7 days', value: '€3,110', change: 'Up 7%, 4 products have no cost' },
    { label: 'Sales at risk', value: '€1,260', change: '3 best sellers out of stock' }
  ],

  tasks: [
    { id: 't1', agent: 'gia', title: 'Re-send 6 products with a price mismatch', status: 'working', progress: 60, done: 'Re-sent 6 products to Google. The price mismatch is gone.' },
    { id: 't2', agent: 'theo', title: 'Map 31 new products to Google categories', status: 'working', progress: 30, done: 'Mapped 31 new products to Google categories.' },
    { id: 't3', agent: 'penny', title: 'Find why Alpine 30L backpack sales dropped', status: 'working', progress: 15, done: 'Alpine 30L sales dropped because 2 shops sell it for €10 less. I sent a price suggestion to your approvals.' },
    { id: 't4', agent: 'gia', title: 'Find GTINs for 8 products', status: 'handoff', from: 'gia', to: 'theo', note: 'Gia asked Theo: the barcode is in the supplier sheet' },
    { id: 't5', agent: 'gia', title: 'Paused 3 out-of-stock products in the Google feed', status: 'done', time: '08:02' },
    { id: 't6', agent: 'theo', title: 'Warned about low stock: camping stove (8 left)', status: 'done', time: '07:45' },
    { id: 't7', agent: 'penny', title: 'Weekly results sent to your standup', status: 'done', time: '07:00' }
  ],

  approvals: [
    { id: 'a1', agent: 'gia', kind: 'Publish', title: 'Publish your Google Shopping feed',
      why: '236 of 248 products passed every Google check. 12 stay out until they are fixed (8 missing GTIN, 4 discontinued).',
      lock: 'First publish to a channel always needs you.', undo: 'You can pause the feed at any time.',
      rows: [['Products sent', '0', '236'], ['Excluded', '—', '12, with reasons'], ['Updates', '—', 'Every 6 hours']], effect: 'publish' },
    { id: 'a2', agent: 'penny', kind: 'Price', title: 'Lower Alpine 30L backpack to €119',
      why: 'Sales dropped 38% in 30 days. Two shops sell the same backpack for €118 and €121. At €119 you still make €61 per sale.',
      lock: 'Price changes always need you.', undo: 'Penny can change it back in one step.',
      rows: [['Price', '€129', '€119'], ['Profit per sale', '€71', '€61'], ['Expected sales per month', '22', 'About 34']], effect: 'price' },
    { id: 'a3', agent: 'theo', kind: 'Catalog', title: 'Fill the missing color on 18 products',
      why: 'Google asks for color on clothing. Theo read it from your own product descriptions, for example "classic hiking cap in forest green".',
      lock: 'You set Theo to ask first for attributes.', undo: 'Theo can undo this in one step.',
      rows: [['Classic hiking cap', 'empty', 'Forest green'], ['Merino base layer', 'empty', 'Charcoal'], ['Storm rain shell', 'empty', 'Navy']], effect: 'fill', always: 'theo.attributes' },
    { id: 'a4', agent: 'gia', kind: 'Remove', title: 'Remove 4 discontinued products from Google',
      why: 'They are marked discontinued in Shopify and have had no stock for 60 days. Keeping them paused costs nothing, but they clutter the feed.',
      lock: 'Removing products from a channel always needs you.', undo: 'Gia can add them back, but Google re-reviews them.',
      rows: [['Sleeping bag −5 °C', 'Paused', 'Removed'], ['Summit gaiters', 'Paused', 'Removed'], ['+2 more', 'Paused', 'Removed']], effect: 'remove' },
    { id: 'a5', agent: 'lifty', kind: 'Hire', title: 'Hire Sage, Product SEO writer, for $19 a month',
      why: '140 products have titles under 40 characters, and they get 3 times fewer clicks on Google than your other products.',
      lock: 'Hiring spends money, so it always needs you.', undo: 'Cancel any time. You pay until the end of the month.',
      rows: [['Team', '4 employees', '5 employees'], ['Monthly cost', '$0 extra', '$19 extra']], effect: 'hire', hire: 'sage' },
    { id: 'a6', agent: 'lifty', kind: 'Expand', title: 'Start selling on Instagram and Facebook',
      why: '62% of your sales are apparel and footwear, which sell well on Instagram. Your feed is ready, so Mika can launch in about a day.',
      lock: 'A new channel always needs you.', undo: 'You can remove the channel and cancel Mika any time.',
      rows: [['Channels', 'Google Shopping', '+ Meta Shop'], ['New employee', '—', 'Mika, $19 a month'], ['Your work', '—', 'One Meta sign-in']], effect: 'hire', hire: 'mika' }
  ],

  chat: [
    { from: 'lifty', text: 'Good morning. Here is the plan for today: Gia finishes the Google fixes, Theo maps the new products, Penny looks into the backpack sales drop.', time: '07:00' },
    { from: 'penny', text: 'Weekly results: revenue €8,940, up 12%. Net profit €3,110. Four products have no cost, so profit is a little higher than I can show.', time: '07:01' },
    { from: 'theo', text: 'Heads up: Compact camping stove has 8 left. At the current pace that is 2 weeks.', time: '07:45' },
    { from: 'gia', text: 'I paused Merino base layer, Storm rain shell and Sleeping bag −5 °C in Google because they are out of stock. They come back on their own when stock returns.', time: '08:02' },
    { from: 'gia', to: 'theo', text: '@Theo 8 products have no GTIN. Can you find the barcodes? I think they are in the supplier sheet.', time: '08:05' },
    { from: 'theo', to: 'gia', text: '@Gia On it. I will hand them back to you when they are filled.', time: '08:06' }
  ],

  activity: [
    { agent: 'gia', text: 'Paused 3 out-of-stock products in Google', time: '08:02', undo: true },
    { agent: 'theo', text: 'Mapped 12 products to Google categories', time: '07:52', undo: true },
    { agent: 'penny', text: 'Opened a sales blocker task: Alpine 30L backpack', time: '07:20' },
    { agent: 'lifty', text: 'Planned today\u2019s work for the team', time: '07:00' }
  ],

  replies: {
    gia: [[/click|traffic|drop|down/i, 'Google clicks fell 9% on Tuesday. Six products got a price mismatch when your Shopify sale started. I re-sent them and clicks are back to normal. I will keep watching for 24 hours.'],
          [/error|issue|disapprov|problem/i, 'Right now: 8 products miss a GTIN (Theo is on it) and 4 discontinued products wait for your decision in Approvals. Everything else passes.']],
    theo: [[/stock|restock|inventory/i, 'Three products are out of stock: Merino base layer (M, L), Storm rain shell and Sleeping bag −5 °C. Rain shell restock is due Jan 4. Camping stove is low with 8 left.']],
    penny: [[/profit|margin|money|earn/i, 'Last 7 days: €3,110 net profit on €8,940 revenue, a 35% margin. Best earner: Featherlight down jacket. Camping stove has no cost, so its profit is missing.'],
            [/sale|sell|revenue/i, 'Revenue is up 12% on last week. Google Shopping brought 58% of orders. The only drop is the Alpine 30L backpack, and I sent you a price suggestion.']],
    lifty: [[/hire|team|employee|help/i, 'I would hire Sage next: 140 products have weak titles. After that, Mika for Instagram and Facebook. Both suggestions are in your Approvals.'],
            [/.*/, 'Here is where we are: Google feed is ready to publish, 3 products are paused for stock, and the team needs 6 decisions from you. Want me to walk you through them?']]
  }
};
