import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CATALOG,
  DEFAULT_CATEGORIES,
  STORE_CONFIG,
} from '../data/defaultCatalog';
import { resolveAssetUrl } from './assetPath';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  calculateCartCount,
  calculateCartSubtotal,
  filterProducts,
  formatCurrencyBRL,
  getAvailableSizes,
  getDefaultSize,
  getOrderedCategoryNames,
  getProductImages,
  getUniqueSizesForProducts,
  groupProductsBySection,
  sortProducts,
  validateDeliveryAddress,
} from './catalogLogic';

test('formatCurrencyBRL formats Brazilian Real values cleanly', () => {
  assert.match(formatCurrencyBRL(129.9), /129,90/);
  assert.match(formatCurrencyBRL(1250), /1\.250,00/);
});

test('filterProducts filters by fashion department, size, and accent-insensitive query', () => {
  const poloSearch = filterProducts(DEFAULT_CATALOG, 'piquet', 'Todos');
  assert.equal(poloSearch.length, 1);
  assert.equal(poloSearch[0].sku, 'G10-POL-003');

  const sizeSearch = filterProducts(DEFAULT_CATALOG, '', 'Todos', '42');
  assert.equal(sizeSearch.length, 2);

  const camisetas = filterProducts(DEFAULT_CATALOG, '', 'Camisetas');
  assert.equal(camisetas.length, 2);

  const orderedCats = getOrderedCategoryNames(
    DEFAULT_CATEGORIES,
    DEFAULT_CATALOG,
  );
  assert.deepEqual(orderedCats, [
    'Camisetas',
    'Polos',
    'Bermudas',
    'Calçados',
    'Acessórios',
  ]);

  const grouped = groupProductsBySection(DEFAULT_CATALOG, orderedCats);
  assert.equal(grouped.length, 5);
  assert.equal(grouped[0].section, 'Camisetas');
  assert.equal(grouped[0].items.length, 2);

  const sizes = getUniqueSizesForProducts(DEFAULT_CATALOG);
  assert.equal(sizes[0], 'P');

  const asc = sortProducts(DEFAULT_CATALOG, 'price-asc');
  assert.ok(asc[0].price <= asc[asc.length - 1].price);
  const desc = sortProducts(DEFAULT_CATALOG, 'price-desc');
  assert.ok(desc[0].price >= desc[desc.length - 1].price);
});

test('size and multi-photo helpers return clean lists without stock numbers', () => {
  const first = DEFAULT_CATALOG[0];
  assert.deepEqual(getAvailableSizes(first), ['P', 'M', 'G', 'GG']);
  assert.equal(getDefaultSize(first), 'P');
  assert.equal(getProductImages(first).length, 1);

  const multi = getProductImages({
    ...first,
    images: [first.image, '/foto-costas.jpg', '/foto-detalhe.jpg'],
  });
  assert.equal(multi.length, 3);
});

test('validateDeliveryAddress enforces required fields for entrega and skips for retirada', () => {
  const invalid = validateDeliveryAddress('entrega', {
    customerName: 'Lucas',
    street: '',
    number: '',
    neighborhood: '',
    reference: '',
    city: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.street);
  assert.ok(invalid.errors.number);
  assert.ok(invalid.errors.neighborhood);

  const validPickup = validateDeliveryAddress('retirada', {
    customerName: '',
    street: '',
    number: '',
    neighborhood: '',
    reference: '',
    city: '',
  });
  assert.equal(validPickup.valid, true);
});

test('buildWhatsAppOrderMessage includes product image, name, size, total, and delivery address', () => {
  const items = [
    {
      productId: 'g10-cam-002',
      sku: 'G10-CAM-002',
      name: 'Camiseta Oversized Essential Gold',
      category: 'Camisetas & Polos',
      image: '/src/assets/images/product_oversized_black_tee_1796669823335.jpg',
      size: 'G',
      unitPrice: 129.9,
      quantity: 2,
    },
  ];
  assert.equal(calculateCartSubtotal(items), 259.8);
  assert.equal(calculateCartCount(items), 2);

  const msg = buildWhatsAppOrderMessage({
    orderId: '#G10-4821',
    storeName: STORE_CONFIG.name,
    storeAddress: `${STORE_CONFIG.addressLine} — ${STORE_CONFIG.neighborhood}`,
    items,
    deliveryMethod: 'entrega',
    deliveryAddress: {
      customerName: 'Rafael Silva',
      street: 'Av. Presidente Vargas',
      number: '450',
      neighborhood: 'Centro',
      reference: 'Em frente à praça',
      city: 'Castanhal - PA',
    },
    paymentMethod: 'Pix',
    origin: 'https://g10story.local',
  });

  assert.match(msg, /#G10-4821/);
  assert.match(msg, /Camiseta Oversized Essential Gold/);
  assert.match(msg, /Tamanho: \*G\* \| Qtd: \*2\*/);
  assert.match(
    msg,
    /https:\/\/g10story\.local\/src\/assets\/images\/product_oversized_black_tee_1796669823335\.jpg/,
  );
  assert.match(msg, /259,80/);
  assert.match(msg, /Av\. Presidente Vargas, nº 450/);
  assert.match(msg, /Em frente à praça/);

  const url = buildWhatsAppUrl(STORE_CONFIG.whatsappNumber, msg);
  assert.ok(
    url.startsWith('https://api.whatsapp.com/send?phone=5591981918983&text='),
  );
});

test('resolveAssetUrl supports root and GitHub Pages subpath bases without double-prefixing', () => {
  assert.equal(
    resolveAssetUrl('/assets/logo/g10-layer-g.png', '/'),
    '/assets/logo/g10-layer-g.png',
  );
  assert.equal(
    resolveAssetUrl('/assets/logo/g10-layer-g.png', '/g10story/'),
    '/g10story/assets/logo/g10-layer-g.png',
  );
  assert.equal(
    resolveAssetUrl('/g10story/uploads/foto.jpg', '/g10story/'),
    '/g10story/uploads/foto.jpg',
  );
  assert.equal(
    resolveAssetUrl('https://cdn.example.com/item.jpg', '/g10story/'),
    'https://cdn.example.com/item.jpg',
  );
  assert.equal(
    resolveAssetUrl('data:image/jpeg;base64,abc', '/g10story/'),
    'data:image/jpeg;base64,abc',
  );
});
