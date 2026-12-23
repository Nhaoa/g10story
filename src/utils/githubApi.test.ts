import assert from 'node:assert/strict';
import test from 'node:test';
import type { Category, Product } from '../types/store';
import {
  addCategoryToList,
  decodeBase64ToUtf8,
  deleteCategoryFromList,
  deleteProductFromList,
  encodeUtf8ToBase64,
  isSafeImageSrc,
  parseAndValidateGitHubConfig,
  parsePriceBRL,
  upsertProductInList,
} from './githubApi';

const SAMPLE_CATEGORIES: Category[] = [
  { id: 'cat-camisetas', name: 'Camisetas' },
  { id: 'cat-bermudas', name: 'Bermudas' },
];

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'p1',
    sku: 'G10-CAM-001',
    name: 'Camiseta Preta',
    category: 'Camisetas',
    price: 119.9,
    description: 'Algodão penteado.',
    image: '/uploads/a.jpg',
    images: ['/uploads/a.jpg'],
    sizes: ['P', 'M', 'G'],
  },
];

test('parseAndValidateGitHubConfig accepts owner/repo and full GitHub URLs and rejects traversal', () => {
  const shortRes = parseAndValidateGitHubConfig('g10story/loja', 'main');
  assert.equal(shortRes.valid, true);
  assert.deepEqual(shortRes.config, {
    owner: 'g10story',
    repo: 'loja',
    branch: 'main',
  });

  const urlRes = parseAndValidateGitHubConfig(
    'https://github.com/g10story/loja.git',
    'release/v1',
  );
  assert.equal(urlRes.valid, true);
  assert.deepEqual(urlRes.config, {
    owner: 'g10story',
    repo: 'loja',
    branch: 'release/v1',
  });

  const badBranch = parseAndValidateGitHubConfig('g10story/loja', '../secret');
  assert.equal(badBranch.valid, false);

  const badRepo = parseAndValidateGitHubConfig('only-owner', 'main');
  assert.equal(badRepo.valid, false);
});

test('isSafeImageSrc allows relative root paths and https URLs and blocks javascript/traversal', () => {
  assert.equal(isSafeImageSrc('/uploads/foto.jpg'), true);
  assert.equal(isSafeImageSrc('https://cdn.example.com/img.jpg'), true);
  assert.equal(isSafeImageSrc('javascript:alert(1)'), false);
  assert.equal(isSafeImageSrc('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeImageSrc('/../etc/passwd'), false);
  assert.equal(isSafeImageSrc('//evil.com/x.jpg'), false);
});

test('UTF-8 base64 round-trip preserves Portuguese accents and currency symbols', () => {
  const original = JSON.stringify({
    name: 'Calção & Boné Exclusivo — Edição G10 (R$ 149,90)',
  });
  const encoded = encodeUtf8ToBase64(original);
  assert.equal(decodeBase64ToUtf8(encoded), original);
});

test('parsePriceBRL parses Brazilian comma decimals and rejects invalid values', () => {
  assert.equal(parsePriceBRL('129,90'), 129.9);
  assert.equal(parsePriceBRL('R$ 1.250,50'), 1250.5);
  assert.equal(parsePriceBRL('0'), null);
  assert.equal(parsePriceBRL('-50'), null);
  assert.equal(parsePriceBRL('abc'), null);
});

test('addCategoryToList and deleteCategoryFromList manage categories and safely reassign products', () => {
  const added = addCategoryToList(SAMPLE_CATEGORIES, 'Jaquetas', 'Inverno');
  assert.equal(added.ok, true);
  assert.equal(added.categories.length, 3);

  const dup = addCategoryToList(added.categories, 'jáquetas');
  assert.equal(dup.ok, false);

  const deleted = deleteCategoryFromList(
    added.categories,
    SAMPLE_PRODUCTS,
    'cat-camisetas',
    'Jaquetas',
  );
  assert.equal(deleted.ok, true);
  assert.equal(deleted.categories.length, 2);
  assert.equal(deleted.reassignedCount, 1);
  assert.equal(deleted.products[0].category, 'Jaquetas');

  // Cannot delete the last category when products still exist
  const singleCatOnly = [{ id: 'cat-only', name: 'Jaquetas' }];
  const blocked = deleteCategoryFromList(
    singleCatOnly,
    deleted.products,
    'cat-only',
  );
  assert.equal(blocked.ok, false);
});

test('upsertProductInList creates, updates, and deleteProductFromList removes products', () => {
  const created = upsertProductInList(SAMPLE_PRODUCTS, {
    name: 'Boné Preto Gold',
    category: 'Acessórios',
    price: 99.9,
    description: 'Aba curva.',
    sizes: ['Único'],
    images: ['/uploads/bone-1.jpg', '/uploads/bone-2.jpg'],
    featured: true,
  });
  assert.equal(created.ok, true);
  assert.equal(created.products.length, 2);
  assert.equal(created.saved?.image, '/uploads/bone-1.jpg');
  assert.equal(created.saved?.images?.length, 2);

  const updated = upsertProductInList(created.products, {
    id: created.saved!.id,
    name: 'Boné Preto Gold Edição 2',
    category: 'Acessórios',
    price: 109.9,
    description: 'Aba curva premium.',
    sizes: ['Único'],
    images: ['/uploads/bone-2.jpg'],
  });
  assert.equal(updated.ok, true);
  assert.equal(updated.products.length, 2);
  assert.equal(updated.products[0].price, 109.9);

  const afterDelete = deleteProductFromList(updated.products, created.saved!.id);
  assert.equal(afterDelete.length, 1);
});
