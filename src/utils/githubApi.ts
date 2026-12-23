import type { Category, GitHubRepoConfig, Product } from '../types/store';
import { normalizeText } from './catalogLogic';

export const GITHUB_PRODUCTS_PATH = 'src/data/produtos.json';
export const GITHUB_CATEGORIES_PATH = 'src/data/categorias.json';
export const GITHUB_UPLOADS_DIR = 'public/uploads';

const GITHUB_API_BASE = 'https://api.github.com';
const SAFE_OWNER_REPO_REGEX = /^[A-Za-z0-9_.-]{1,100}$/;
const SAFE_BRANCH_REGEX = /^[A-Za-z0-9._/-]{1,100}$/;

export interface RepoValidationResult {
  valid: boolean;
  config?: GitHubRepoConfig;
  error?: string;
}

/**
 * Parses either "owner/repo" or full GitHub URL into validated owner, repo, and branch.
 */
export function parseAndValidateGitHubConfig(
  repoInput: string,
  branchInput: string,
): RepoValidationResult {
  const cleanedRepo = repoInput
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');

  const parts = cleanedRepo.split('/');
  if (parts.length !== 2) {
    return {
      valid: false,
      error: 'Informe o repositório no formato usuario/nome-do-repositorio.',
    };
  }

  const [owner, repo] = parts;
  if (!SAFE_OWNER_REPO_REGEX.test(owner) || owner === '.' || owner === '..') {
    return { valid: false, error: 'Nome de usuário/organização do GitHub inválido.' };
  }
  if (!SAFE_OWNER_REPO_REGEX.test(repo) || repo === '.' || repo === '..') {
    return { valid: false, error: 'Nome do repositório do GitHub inválido.' };
  }

  const branch = (branchInput.trim() || 'main').replace(/^\/+|\/+$/g, '');
  if (
    !SAFE_BRANCH_REGEX.test(branch) ||
    branch.includes('..') ||
    branch.includes('//')
  ) {
    return { valid: false, error: 'Nome de branch inválido.' };
  }

  return {
    valid: true,
    config: { owner, repo, branch },
  };
}

export function isSafeImageSrc(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('..')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function slugifyText(input: string): string {
  return normalizeText(input)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'item';
}

export function parsePriceBRL(raw: string | number): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw > 0 ? Math.round(raw * 100) / 100 : null;
  }
  const cleaned = raw
    .replace(/[R$\s]/g, '')
    .replace(/\.(?=\d{3}(?:[,.]|$))/g, '')
    .replace(',', '.')
    .trim();
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.round(parsed * 100) / 100;
}

export function encodeUtf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function decodeBase64ToUtf8(base64: string): string {
  const cleaned = base64.replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Pure domain helpers for category & product mutations
 */
export function addCategoryToList(
  categories: Category[],
  name: string,
  description = '',
): { ok: boolean; categories: Category[]; created?: Category; error?: string } {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return { ok: false, categories, error: 'Informe o nome da categoria.' };
  }
  const norm = normalizeText(trimmedName);
  const exists = categories.some((c) => normalizeText(c.name) === norm);
  if (exists) {
    return {
      ok: false,
      categories,
      error: `A categoria "${trimmedName}" já existe.`,
    };
  }
  const created: Category = {
    id: `cat-${slugifyText(trimmedName)}-${Date.now().toString(36).slice(-4)}`,
    name: trimmedName,
    description: description.trim() || undefined,
  };
  return {
    ok: true,
    categories: [...categories, created],
    created,
  };
}

export function deleteCategoryFromList(
  categories: Category[],
  products: Product[],
  categoryId: string,
  reassignToCategoryName?: string,
): {
  ok: boolean;
  categories: Category[];
  products: Product[];
  reassignedCount: number;
  error?: string;
} {
  const target = categories.find((c) => c.id === categoryId);
  if (!target) {
    return {
      ok: false,
      categories,
      products,
      reassignedCount: 0,
      error: 'Categoria não encontrada.',
    };
  }

  const remaining = categories.filter((c) => c.id !== categoryId);
  const affectedProducts = products.filter((p) => p.category === target.name);

  if (affectedProducts.length > 0 && remaining.length === 0) {
    return {
      ok: false,
      categories,
      products,
      reassignedCount: 0,
      error:
        'Crie outra categoria antes de excluir a última categoria com produtos.',
    };
  }

  let nextProducts = products;
  let reassignedCount = 0;

  if (affectedProducts.length > 0) {
    const fallbackName =
      reassignToCategoryName &&
      remaining.some((c) => c.name === reassignToCategoryName)
        ? reassignToCategoryName
        : remaining[0].name;

    nextProducts = products.map((p) =>
      p.category === target.name ? { ...p, category: fallbackName } : p,
    );
    reassignedCount = affectedProducts.length;
  }

  return {
    ok: true,
    categories: remaining,
    products: nextProducts,
    reassignedCount,
  };
}

export interface ProductDraftInput {
  id?: string;
  sku?: string;
  name: string;
  category: string;
  price: number;
  description: string;
  sizes: string[];
  images: string[];
  featured?: boolean;
}

export function upsertProductInList(
  products: Product[],
  draft: ProductDraftInput,
): { ok: boolean; products: Product[]; saved?: Product; error?: string } {
  const name = draft.name.trim();
  const category = draft.category.trim();
  const sizes = Array.from(
    new Set(draft.sizes.map((s) => s.trim()).filter(Boolean)),
  );
  const images = Array.from(
    new Set(draft.images.map((img) => img.trim()).filter(Boolean)),
  );

  if (!name) {
    return { ok: false, products, error: 'Informe o nome do produto.' };
  }
  if (!category) {
    return { ok: false, products, error: 'Selecione uma categoria.' };
  }
  if (!Number.isFinite(draft.price) || draft.price <= 0) {
    return { ok: false, products, error: 'Informe um preço válido maior que zero.' };
  }
  if (sizes.length === 0) {
    return { ok: false, products, error: 'Selecione pelo menos um tamanho.' };
  }
  if (images.length === 0) {
    return { ok: false, products, error: 'Adicione pelo menos uma foto do produto.' };
  }

  const existingIndex = draft.id
    ? products.findIndex((p) => p.id === draft.id)
    : -1;

  const id =
    existingIndex >= 0
      ? products[existingIndex].id
      : `g10-${slugifyText(name).slice(0, 12)}-${Date.now().toString(36).slice(-4)}`;

  const sku =
    draft.sku?.trim() ||
    (existingIndex >= 0
      ? products[existingIndex].sku
      : `G10-${slugifyText(category).slice(0, 3).toUpperCase()}-${String(products.length + 1).padStart(3, '0')}`);

  const saved: Product = {
    id,
    sku,
    name,
    category,
    price: Math.round(draft.price * 100) / 100,
    description: draft.description.trim() || `${name} — Coleção G10 Story.`,
    image: images[0],
    images,
    sizes,
    featured: Boolean(draft.featured),
  };

  const nextProducts =
    existingIndex >= 0
      ? products.map((p, idx) => (idx === existingIndex ? saved : p))
      : [saved, ...products];

  return { ok: true, products: nextProducts, saved };
}

export function deleteProductFromList(
  products: Product[],
  productId: string,
): Product[] {
  return products.filter((p) => p.id !== productId);
}

/**
 * GitHub REST API client (runs directly against https://api.github.com with Bearer token in memory)
 */
export interface GitHubUserInfo {
  login: string;
  avatarUrl: string;
  repoFullName: string;
  defaultBranch: string;
  canPush: boolean;
}

function githubHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

function buildContentsUrl(config: GitHubRepoConfig, filePath: string): string {
  const safePath = filePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `${GITHUB_API_BASE}/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${safePath}`;
}

export async function verifyGitHubAccess(
  config: GitHubRepoConfig,
  token: string,
): Promise<GitHubUserInfo> {
  const trimmedToken = token.trim();
  if (!trimmedToken) {
    throw new Error('Informe o Token de Acesso do GitHub.');
  }

  const [userRes, repoRes] = await Promise.all([
    fetch(`${GITHUB_API_BASE}/user`, {
      headers: githubHeaders(trimmedToken),
    }),
    fetch(
      `${GITHUB_API_BASE}/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}`,
      {
        headers: githubHeaders(trimmedToken),
      },
    ),
  ]);

  if (userRes.status === 401 || repoRes.status === 401) {
    throw new Error(
      'Token inválido ou expirado. Gere um novo Fine-Grained Token no GitHub.',
    );
  }
  if (repoRes.status === 404) {
    throw new Error(
      `Repositório "${config.owner}/${config.repo}" não encontrado ou sem permissão para este token.`,
    );
  }
  if (!userRes.ok || !repoRes.ok) {
    throw new Error(
      `Falha ao conectar com a API do GitHub (HTTP ${repoRes.status}).`,
    );
  }

  const userJson = (await userRes.json()) as {
    login?: string;
    avatar_url?: string;
  };
  const repoJson = (await repoRes.json()) as {
    full_name?: string;
    default_branch?: string;
    permissions?: { push?: boolean };
  };

  if (repoJson.permissions && repoJson.permissions.push === false) {
    throw new Error(
      'Este token tem apenas leitura. Ative a permissão "Contents: Read and write" no repositório.',
    );
  }

  return {
    login: userJson.login ?? config.owner,
    avatarUrl: userJson.avatar_url ?? '',
    repoFullName: repoJson.full_name ?? `${config.owner}/${config.repo}`,
    defaultBranch: repoJson.default_branch ?? config.branch,
    canPush: repoJson.permissions?.push ?? true,
  };
}

export interface GitHubFileResponse {
  content: string;
  sha: string;
}

export async function fetchGitHubFile(
  config: GitHubRepoConfig,
  token: string,
  filePath: string,
): Promise<GitHubFileResponse | null> {
  const url = `${buildContentsUrl(config, filePath)}?ref=${encodeURIComponent(config.branch)}`;
  const res = await fetch(url, {
    headers: githubHeaders(token.trim()),
    cache: 'no-store',
  });

  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(
      `Não foi possível ler "${filePath}" no GitHub (HTTP ${res.status}).`,
    );
  }

  const data = (await res.json()) as { content?: string; sha?: string };
  if (!data.content || !data.sha) {
    throw new Error(`Resposta inesperada ao ler "${filePath}" do GitHub.`);
  }

  return {
    content: decodeBase64ToUtf8(data.content),
    sha: data.sha,
  };
}

export async function commitGitHubTextFile(
  config: GitHubRepoConfig,
  token: string,
  filePath: string,
  textContent: string,
  commitMessage: string,
  existingSha?: string,
): Promise<{ sha: string; commitUrl?: string }> {
  let sha = existingSha;
  if (!sha) {
    const current = await fetchGitHubFile(config, token, filePath);
    sha = current?.sha;
  }

  const body: Record<string, string> = {
    message: commitMessage,
    content: encodeUtf8ToBase64(textContent),
    branch: config.branch,
  };
  if (sha) {
    body.sha = sha;
  }

  const res = await fetch(buildContentsUrl(config, filePath), {
    method: 'PUT',
    headers: {
      ...githubHeaders(token.trim()),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errPayload = (await res.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(
      errPayload.message
        ? `Erro ao salvar no GitHub: ${errPayload.message}`
        : `Falha ao atualizar "${filePath}" no GitHub (HTTP ${res.status}).`,
    );
  }

  const json = (await res.json()) as {
    content?: { sha?: string };
    commit?: { html_url?: string };
  };

  return {
    sha: json.content?.sha ?? '',
    commitUrl: json.commit?.html_url,
  };
}

export async function uploadGitHubImageBase64(
  config: GitHubRepoConfig,
  token: string,
  filename: string,
  pureBase64Data: string,
  commitMessage: string,
): Promise<{ publicPath: string; repoPath: string }> {
  const safeFilename = filename.replace(/[^A-Za-z0-9._-]/g, '-');
  const repoPath = `${GITHUB_UPLOADS_DIR}/${safeFilename}`;

  const res = await fetch(buildContentsUrl(config, repoPath), {
    method: 'PUT',
    headers: {
      ...githubHeaders(token.trim()),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: commitMessage,
      content: pureBase64Data,
      branch: config.branch,
    }),
  });

  if (!res.ok) {
    const errPayload = (await res.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(
      errPayload.message
        ? `Erro ao enviar foto "${safeFilename}": ${errPayload.message}`
        : `Falha ao enviar foto para o GitHub (HTTP ${res.status}).`,
    );
  }

  return {
    repoPath,
    publicPath: `/uploads/${safeFilename}`,
  };
}
