import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesSource = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

test('firestore.rules includes default-deny global safety net first', () => {
  assert.match(rulesSource, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
});

test('firestore.rules covers all 6 blueprint collections', () => {
  for (const col of ['products', 'categories', 'menuSheets', 'orders', 'settings', 'admins']) {
    assert.ok(
      rulesSource.includes(`match /${col}/`),
      `Missing match block for collection /${col}`
    );
  }
});

test('firestore.rules enforces PII isolation on orders (no public read/list/update/delete)', () => {
  const ordersBlock = rulesSource.split('match /orders/{orderId}')[1]?.split('match /settings/')[0] ?? '';
  assert.match(ordersBlock, /allow get: if isSignedIn\(\) && isValidId\(orderId\) && isAdmin\(\);/);
  assert.match(ordersBlock, /allow list: if isSignedIn\(\) && isAdmin\(\)/);
  assert.match(ordersBlock, /incoming\(\)\.status == 'New'/);
  assert.match(ordersBlock, /incoming\(\)\.createdAt == request\.time/);
  assert.match(ordersBlock, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(ordersBlock, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(ordersBlock, /incoming\(\)\.orderNumber == existing\(\)\.orderNumber/);
});

test('firestore.rules guards against email spoofing and ID poisoning', () => {
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesSource, /id\.size\(\) <= 128 && id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
});

test('firestore.rules requires valid latitude and longitude for delivery orders', () => {
  assert.match(rulesSource, /'latitude' in data && data\.latitude is number && data\.latitude >= -90 && data\.latitude <= 90/);
  assert.match(rulesSource, /'longitude' in data && data\.longitude is number && data\.longitude >= -180 && data\.longitude <= 180/);
  assert.match(rulesSource, /function isValidDeliveryDetails/);
});

test('firestore.rules validates product reviewStatus, options, and extras cleanly', () => {
  assert.match(rulesSource, /'reviewStatus' in data\)\s*\|\|\s*data\.reviewStatus in \['needs_review', 'verified', 'approved'\]/);
  assert.match(rulesSource, /'options' in data/);
  assert.match(rulesSource, /'extras' in data/);
});
