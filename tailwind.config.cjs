const path = require('node:path');
const repo = path.resolve(__dirname, '../channel-lift');

/** Same preset as apps/web, so every token and class matches the product. */
module.exports = {
  presets: [require(path.join(repo, 'packages/ui/tailwind-preset.js'))],
  content: [
    path.join(__dirname, 'index.html'),
    path.join(__dirname, 'src/**/*.{ts,tsx}'),
    path.join(repo, 'packages/ui/src/**/*.{ts,tsx}'),
    '!' + path.join(repo, 'packages/ui/src/**/*.test.{ts,tsx}'),
  ],
};
