import { mkdir, copyFile, rm } from 'node:fs/promises';

const files = [
  'index.html',
  'interactive.css',
  'config.js',
  'auth.js',
  'billing.js',
  'admin.js',
  'story-app.js',
  'privacy.html',
  'terms.html',
  'delete-account.html',
  'contact.html',
  'international.html'
];

await rm('www', { recursive: true, force: true });
await mkdir('www', { recursive: true });
for (const file of files) {
  await copyFile(file, `www/${file}`);
}
console.log(`Prepared ${files.length} SAVORA web assets in www/.`);
