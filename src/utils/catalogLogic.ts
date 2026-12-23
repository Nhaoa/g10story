import type {
  CartItem,
  CatalogSortOption,
  Category,
  DeliveryAddress,
  DeliveryMethod,
  PaymentMethod,
  Product,
} from '../types/store';
import { resolveAssetUrl } from './assetPath';

export function formatCurrencyBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(safe);
}

export function getAvailableSizes(product: Product): string[] {
  return Array.isArray(product.sizes) ? product.sizes : [];
}

export function getDefaultSize(product: Product): string {
  return getAvailableSizes(product)[0] ?? '';
}

export function getProductImages(product: Product): string[] {
  const list: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (src?: string) => {
    const cleaned = resolveAssetUrl(src ?? '');
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      list.push(cleaned);
    }
  };

  if (Array.isArray(product.images) && product.images.length > 0) {
    for (const src of product.images) {
      pushUnique(src);
    }
  }
  pushUnique(product.image);

  return list;
}

export function getUniqueCategories(products: Product[]): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const product of products) {
    const cat = product.category.trim();
    if (cat && !seen.has(cat)) {
      seen.add(cat);
      ordered.push(cat);
    }
  }
  return ordered;
}

export function getOrderedCategoryNames(
  categories: Category[],
  products: Product[],
): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  for (const cat of categories) {
    const name = cat.name.trim();
    if (name && !seen.has(name)) {
      seen.add(name);
      ordered.push(name);
    }
  }

  for (const product of products) {
    const name = product.category.trim();
    if (name && !seen.has(name)) {
      seen.add(name);
      ordered.push(name);
    }
  }

  return ordered;
}

const SIZE_ORDER = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'G1', 'G2', 'Único'];

export function getUniqueSizesForProducts(products: Product[]): string[] {
  const seen = new Set<string>();
  for (const product of products) {
    for (const size of getAvailableSizes(product)) {
      const cleaned = size.trim();
      if (cleaned) seen.add(cleaned);
    }
  }

  return Array.from(seen).sort((a, b) => {
    const idxA = SIZE_ORDER.indexOf(a);
    const idxB = SIZE_ORDER.indexOf(b);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    const numA = Number(a);
    const numB = Number(b);
    if (!Number.isNaN(numA) && !Number.isNaN(numB)) return numA - numB;
    return a.localeCompare(b, 'pt-BR');
  });
}

export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function filterProducts(
  products: Product[],
  query: string,
  category: string,
  sizeFilter = 'Todos',
): Product[] {
  const normQuery = normalizeText(query);

  return products.filter((product) => {
    if (category !== 'Todos' && product.category !== category) {
      return false;
    }

    if (
      sizeFilter !== 'Todos' &&
      !getAvailableSizes(product).includes(sizeFilter)
    ) {
      return false;
    }

    if (!normQuery) {
      return true;
    }

    const sizesList = getAvailableSizes(product).join(' ');
    const haystack = normalizeText(
      `${product.name} ${product.sku} ${product.category} ${product.description} ${sizesList}`,
    );

    return haystack.includes(normQuery);
  });
}

export function sortProducts(
  products: Product[],
  sortBy: CatalogSortOption,
): Product[] {
  const copy = [...products];
  switch (sortBy) {
    case 'price-asc':
      return copy.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return copy.sort((a, b) => b.price - a.price);
    case 'name-asc':
      return copy.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    case 'featured':
    default:
      return copy.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }
}

export function groupProductsBySection(
  products: Product[],
  categoryOrder: string[] = [],
): Array<{ section: string; items: Product[] }> {
  const map = new Map<string, Product[]>();
  for (const product of products) {
    const section = product.category.trim() || 'Outros';
    const list = map.get(section) ?? [];
    list.push(product);
    map.set(section, list);
  }
  const entries = Array.from(map.entries()).map(([section, items]) => ({
    section,
    items,
  }));
  if (categoryOrder.length === 0) return entries;

  return entries.sort((a, b) => {
    const idxA = categoryOrder.indexOf(a.section);
    const idxB = categoryOrder.indexOf(b.section);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.section.localeCompare(b.section, 'pt-BR');
  });
}

export function calculateCartSubtotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}

export function calculateCartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export interface AddressValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof DeliveryAddress, string>>;
}

export function validateDeliveryAddress(
  method: DeliveryMethod,
  address: DeliveryAddress,
): AddressValidationResult {
  if (method === 'retirada') {
    return { valid: true, errors: {} };
  }

  const errors: Partial<Record<keyof DeliveryAddress, string>> = {};
  if (!address.street.trim()) {
    errors.street = 'Informe a rua ou avenida para entrega.';
  }
  if (!address.number.trim()) {
    errors.number = 'Informe o número do imóvel (ou S/N).';
  }
  if (!address.neighborhood.trim()) {
    errors.neighborhood = 'Informe o bairro.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function resolvePublicImageUrl(
  imagePath: string,
  origin?: string,
): string {
  if (!imagePath) return '';
  if (/^https?:\/\//i.test(imagePath)) return imagePath;
  if (imagePath.startsWith('data:')) return '(imagem anexada no catálogo)';
  const resolvedPath = resolveAssetUrl(imagePath);
  const base =
    origin ??
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : '');
  if (!base) return resolvedPath;
  return `${base.replace(/\/$/, '')}/${resolvedPath.replace(/^\//, '')}`;
}

export interface BuildWhatsAppMessageParams {
  orderId: string;
  storeName: string;
  storeAddress: string;
  items: CartItem[];
  deliveryMethod: DeliveryMethod;
  deliveryAddress: DeliveryAddress | null;
  paymentMethod: PaymentMethod;
  notes?: string;
  origin?: string;
}

export function buildWhatsAppOrderMessage(
  params: BuildWhatsAppMessageParams,
): string {
  const {
    orderId,
    storeName,
    storeAddress,
    items,
    deliveryMethod,
    deliveryAddress,
    paymentMethod,
    notes,
    origin,
  } = params;

  const total = calculateCartSubtotal(items);
  const lines: string[] = [
    `*NOVO PEDIDO — ${storeName.toUpperCase()}*`,
    `Pedido: *${orderId}*`,
    '',
    '*ITENS SELECIONADOS:*',
  ];

  items.forEach((item, index) => {
    const lineTotal = item.unitPrice * item.quantity;
    const imgUrl = resolvePublicImageUrl(item.image, origin);
    lines.push(
      `${index + 1}. *${item.name}*`,
      `   • Tamanho: *${item.size}* | Qtd: *${item.quantity}*`,
      `   • Valor: ${formatCurrencyBRL(item.unitPrice)} (Subtotal: ${formatCurrencyBRL(lineTotal)})`,
    );
    if (imgUrl) {
      lines.push(`   • Foto do produto: ${imgUrl}`);
    }
  });

  lines.push('', `*VALOR TOTAL DO PEDIDO: ${formatCurrencyBRL(total)}*`);
  lines.push(`Forma de pagamento: *${paymentMethod}*`);

  if (deliveryMethod === 'entrega' && deliveryAddress) {
    const streetLine = `${deliveryAddress.street.trim()}, nº ${deliveryAddress.number.trim()}`;
    const citySuffix = deliveryAddress.city.trim()
      ? ` — ${deliveryAddress.city.trim()}`
      : '';
    lines.push('', '*ENDEREÇO PARA ENTREGA:*');
    if (deliveryAddress.customerName.trim()) {
      lines.push(`• Cliente: ${deliveryAddress.customerName.trim()}`);
    }
    lines.push(`• Endereço: ${streetLine}`);
    lines.push(`• Bairro: ${deliveryAddress.neighborhood.trim()}${citySuffix}`);
    if (deliveryAddress.reference.trim()) {
      lines.push(`• Referência: ${deliveryAddress.reference.trim()}`);
    }
  } else {
    lines.push('', '*RETIRADA NA LOJA:*', `• ${storeAddress}`);
    if (deliveryAddress?.customerName.trim()) {
      lines.push(`• Cliente: ${deliveryAddress.customerName.trim()}`);
    }
  }

  if (notes && notes.trim()) {
    lines.push('', `*Observações:* ${notes.trim()}`);
  }

  lines.push('', 'Enviado pelo Catálogo G10 Story.');
  return lines.join('\n');
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const cleanDigits = phoneNumber.replace(/\D/g, '');
  return `https://api.whatsapp.com/send?phone=${cleanDigits}&text=${encodeURIComponent(message)}`;
}

export function generateOrderId(): string {
  const now = new Date();
  const suffix = String(now.getTime()).slice(-4);
  const rand = Math.floor(10 + Math.random() * 89);
  return `#G10-${suffix}${rand}`;
}
