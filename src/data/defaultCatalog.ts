import type { Category, Product, StoreConfig } from '../types/store';
import { resolveAssetUrl } from '../utils/assetPath';
import categoriasData from './categorias.json';
import produtosData from './produtos.json';

export const STORE_CONFIG: StoreConfig = {
  name: 'G10 Story',
  tagline: 'Aqui, a moda é você quem faz',
  subtitle: 'Roupas e Acessórios',
  addressLine: 'Avenida Barão do Rio Branco, 1921',
  neighborhood: 'Centro',
  landmark: 'Próximo ao Posto Smart, ao lado da Dragon Tattoo',
  hours: 'Segunda a Sábado · 08h30 às 19h00',
  whatsappNumber: '5591981918983',
  whatsappDisplay: '(91) 98191-8983',
  instagramHandle: '@g10story_reserva',
  instagramUrl: 'https://www.instagram.com/g10story_reserva/',
  mapsQuery: 'Avenida Barão do Rio Branco, 1921, Centro, Castanhal - PA',
  storefrontImage: resolveAssetUrl('/assets/aistudio/image_e70deb52.png'),
  logoImage: resolveAssetUrl('/assets/logo/g10-logo-full.png'),
};

export const DEFAULT_CATEGORIES: Category[] = categoriasData as Category[];
export const DEFAULT_CATALOG: Product[] = produtosData as Product[];

export const DEFAULT_EMPTY_ADDRESS = {
  customerName: '',
  street: '',
  number: '',
  neighborhood: '',
  reference: '',
  city: 'Castanhal - PA',
};
