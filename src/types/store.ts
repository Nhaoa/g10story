export type AppTab = 'home' | 'catalogo' | 'sobre' | 'pedidos';

export type CatalogSortOption =
  | 'featured'
  | 'price-asc'
  | 'price-desc'
  | 'name-asc';

export interface Category {
  id: string;
  name: string;
  description?: string;
}

export interface GitHubRepoConfig {
  owner: string;
  repo: string;
  branch: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  description: string;
  image: string;
  images?: string[];
  sizes: string[];
  featured?: boolean;
}

export interface CartItem {
  productId: string;
  sku: string;
  name: string;
  category: string;
  image: string;
  size: string;
  unitPrice: number;
  quantity: number;
}

export type DeliveryMethod = 'entrega' | 'retirada';

export type PaymentMethod = 'Pix' | 'Cartão na entrega' | 'Dinheiro';

export interface DeliveryAddress {
  customerName: string;
  street: string;
  number: string;
  neighborhood: string;
  reference: string;
  city: string;
}

export interface LocalOrder {
  id: string;
  createdAt: string;
  items: CartItem[];
  totalAmount: number;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: DeliveryAddress | null;
  paymentMethod: PaymentMethod;
  notes: string;
  whatsappMessage: string;
  whatsappUrl: string;
}

export interface StoreConfig {
  name: string;
  tagline: string;
  subtitle: string;
  addressLine: string;
  neighborhood: string;
  landmark: string;
  hours: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  instagramHandle: string;
  instagramUrl: string;
  mapsQuery: string;
  storefrontImage: string;
  logoImage: string;
}
