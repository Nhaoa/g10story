import {
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FolderPlus,
  Github,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import {
  DEFAULT_CATALOG,
  DEFAULT_CATEGORIES,
  STORE_CONFIG,
} from '../data/defaultCatalog';
import type { Category, GitHubRepoConfig, Product } from '../types/store';
import {
  formatCurrencyBRL,
  getProductImages,
  normalizeText,
} from '../utils/catalogLogic';
import { getBasePath, resolveAssetUrl } from '../utils/assetPath';
import {
  addCategoryToList,
  commitGitHubTextFile,
  deleteCategoryFromList,
  deleteProductFromList,
  fetchGitHubFile,
  GITHUB_CATEGORIES_PATH,
  GITHUB_PRODUCTS_PATH,
  type GitHubUserInfo,
  parseAndValidateGitHubConfig,
  uploadGitHubImageBase64,
  upsertProductInList,
  verifyGitHubAccess,
} from '../utils/githubApi';
import { CategoryManager } from './CategoryManager';
import {
  type ProductFormSubmitPayload,
  ProductFormModal,
} from './ProductFormModal';

type AdminTab = 'produtos' | 'categorias';

interface AdminSession {
  mode: 'github' | 'demo';
  config?: GitHubRepoConfig;
  /** Held strictly in JS memory for the active tab — never persisted to localStorage/sessionStorage */
  token?: string;
  user?: GitHubUserInfo;
  productsSha?: string;
  categoriesSha?: string;
}

const REPO_HINT_STORAGE_KEY = 'g10story_admin_repo_hint_v1';

function readRepoHint(): { repo: string; branch: string } {
  try {
    const raw = window.localStorage.getItem(REPO_HINT_STORAGE_KEY);
    if (!raw) return { repo: '', branch: 'main' };
    const parsed = JSON.parse(raw) as { repo?: string; branch?: string };
    return {
      repo: typeof parsed.repo === 'string' ? parsed.repo : '',
      branch:
        typeof parsed.branch === 'string' && parsed.branch.trim()
          ? parsed.branch
          : 'main',
    };
  } catch {
    return { repo: '', branch: 'main' };
  }
}

function saveRepoHint(repo: string, branch: string): void {
  try {
    window.localStorage.setItem(
      REPO_HINT_STORAGE_KEY,
      JSON.stringify({ repo, branch }),
    );
  } catch {
    // Ignore storage errors
  }
}

function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([`${JSON.stringify(data, null, 2)}\n`], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function AdminApp() {
  const initialHint = useMemo(() => readRepoHint(), []);
  const [repoInput, setRepoInput] = useState(initialHint.repo);
  const [branchInput, setBranchInput] = useState(initialHint.branch);
  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [showTokenGuide, setShowTokenGuide] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [session, setSession] = useState<AdminSession | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('produtos');
  const [products, setProducts] = useState<Product[]>(DEFAULT_CATALOG);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todos');
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<string | null>(
    null,
  );

  const [busy, setBusy] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    kind: 'success' | 'error';
    message: string;
    commitUrl?: string;
  } | null>(null);

  const loadRepoData = async (
    config: GitHubRepoConfig,
    token: string,
  ): Promise<{
    loadedProducts: Product[];
    loadedCategories: Category[];
    productsSha?: string;
    categoriesSha?: string;
  }> => {
    const [prodFile, catFile] = await Promise.all([
      fetchGitHubFile(config, token, GITHUB_PRODUCTS_PATH),
      fetchGitHubFile(config, token, GITHUB_CATEGORIES_PATH),
    ]);

    let loadedProducts = DEFAULT_CATALOG;
    let loadedCategories = DEFAULT_CATEGORIES;

    if (prodFile) {
      const parsed = JSON.parse(prodFile.content) as unknown;
      if (Array.isArray(parsed)) {
        loadedProducts = parsed as Product[];
      }
    }

    if (catFile) {
      const parsed = JSON.parse(catFile.content) as unknown;
      if (Array.isArray(parsed)) {
        loadedCategories = parsed as Category[];
      }
    }

    return {
      loadedProducts,
      loadedCategories,
      productsSha: prodFile?.sha,
      categoriesSha: catFile?.sha,
    };
  };

  const handleGitHubSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const validated = parseAndValidateGitHubConfig(repoInput, branchInput);
    if (!validated.valid || !validated.config) {
      setAuthError(validated.error ?? 'Dados do repositório inválidos.');
      return;
    }

    const trimmedToken = tokenInput.trim();
    if (!trimmedToken) {
      setAuthError('Informe seu Fine-Grained Token do GitHub.');
      return;
    }

    setAuthLoading(true);
    try {
      const user = await verifyGitHubAccess(validated.config, trimmedToken);
      const repoData = await loadRepoData(validated.config, trimmedToken);

      saveRepoHint(
        `${validated.config.owner}/${validated.config.repo}`,
        validated.config.branch,
      );

      setProducts(repoData.loadedProducts);
      setCategories(repoData.loadedCategories);
      setSession({
        mode: 'github',
        config: validated.config,
        token: trimmedToken,
        user,
        productsSha: repoData.productsSha,
        categoriesSha: repoData.categoriesSha,
      });
      setTokenInput('');
      setStatusBanner({
        kind: 'success',
        message: `Conectado ao repositório ${user.repoFullName} (${validated.config.branch}).`,
      });
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Não foi possível autenticar com a API do GitHub.',
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEnterDemoMode = () => {
    setAuthError(null);
    setProducts(DEFAULT_CATALOG);
    setCategories(DEFAULT_CATEGORIES);
    setSession({ mode: 'demo' });
    setStatusBanner({
      kind: 'success',
      message:
        'Modo demonstração ativo. Suas alterações ficam em memória local e você pode baixar os arquivos JSON prontos.',
    });
  };

  const handleSignOut = () => {
    setSession(null);
    setTokenInput('');
    setStatusBanner(null);
    setFormOpen(false);
    setEditingProduct(null);
    setConfirmDeleteProdId(null);
  };

  const handleRefreshFromGitHub = async () => {
    if (!session || session.mode !== 'github' || !session.config || !session.token) {
      return;
    }
    setBusy(true);
    setStatusBanner(null);
    try {
      const repoData = await loadRepoData(session.config, session.token);
      setProducts(repoData.loadedProducts);
      setCategories(repoData.loadedCategories);
      setSession((prev) =>
        prev
          ? {
              ...prev,
              productsSha: repoData.productsSha,
              categoriesSha: repoData.categoriesSha,
            }
          : null,
      );
      setStatusBanner({
        kind: 'success',
        message: 'Catálogo e categorias recarregados do GitHub.',
      });
    } catch (err) {
      setStatusBanner({
        kind: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Erro ao recarregar dados do GitHub.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProduct = async (
    payload: ProductFormSubmitPayload,
  ): Promise<boolean> => {
    if (!session) return false;
    setBusy(true);
    setStatusBanner(null);

    try {
      const finalImages: string[] = [];

      for (const entry of payload.photos) {
        if (entry.existingSrc) {
          finalImages.push(entry.existingSrc);
        } else if (entry.pendingUpload) {
          if (session.mode === 'github' && session.config && session.token) {
            const uploaded = await uploadGitHubImageBase64(
              session.config,
              session.token,
              entry.pendingUpload.filename,
              entry.pendingUpload.base64Content,
              `foto: adicionar imagem ${entry.pendingUpload.filename}`,
            );
            finalImages.push(uploaded.publicPath);
          } else {
            finalImages.push(entry.previewUrl);
          }
        }
      }

      const result = upsertProductInList(products, {
        id: payload.id,
        sku: payload.sku,
        name: payload.name,
        category: payload.category,
        price: payload.price,
        description: payload.description,
        sizes: payload.sizes,
        images: finalImages,
        featured: payload.featured,
      });

      if (!result.ok || !result.saved) {
        setStatusBanner({
          kind: 'error',
          message: result.error ?? 'Não foi possível validar o produto.',
        });
        return false;
      }

      if (session.mode === 'github' && session.config && session.token) {
        const actionVerb = payload.id ? 'atualizar' : 'adicionar';
        const commitRes = await commitGitHubTextFile(
          session.config,
          session.token,
          GITHUB_PRODUCTS_PATH,
          `${JSON.stringify(result.products, null, 2)}\n`,
          `catalogo: ${actionVerb} ${result.saved.name}`,
          session.productsSha,
        );
        setSession((prev) =>
          prev ? { ...prev, productsSha: commitRes.sha } : null,
        );
        setProducts(result.products);
        setStatusBanner({
          kind: 'success',
          message: `"${result.saved.name}" publicado no GitHub. A loja será atualizada automaticamente em instantes.`,
          commitUrl: commitRes.commitUrl,
        });
      } else {
        setProducts(result.products);
        setStatusBanner({
          kind: 'success',
          message: `"${result.saved.name}" salvo no modo demonstração.`,
        });
      }

      return true;
    } catch (err) {
      setStatusBanner({
        kind: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Erro ao salvar produto no GitHub.',
      });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!session) return;
    setBusy(true);
    setStatusBanner(null);

    try {
      const nextProducts = deleteProductFromList(products, product.id);

      if (session.mode === 'github' && session.config && session.token) {
        const commitRes = await commitGitHubTextFile(
          session.config,
          session.token,
          GITHUB_PRODUCTS_PATH,
          `${JSON.stringify(nextProducts, null, 2)}\n`,
          `catalogo: remover ${product.name}`,
          session.productsSha,
        );
        setSession((prev) =>
          prev ? { ...prev, productsSha: commitRes.sha } : null,
        );
        setProducts(nextProducts);
        setStatusBanner({
          kind: 'success',
          message: `"${product.name}" removido do GitHub. A loja será republicada automaticamente.`,
          commitUrl: commitRes.commitUrl,
        });
      } else {
        setProducts(nextProducts);
        setStatusBanner({
          kind: 'success',
          message: `"${product.name}" removido no modo demonstração.`,
        });
      }
      setConfirmDeleteProdId(null);
    } catch (err) {
      setStatusBanner({
        kind: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Erro ao remover produto do GitHub.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCategory = async (
    name: string,
    description: string,
  ): Promise<boolean> => {
    if (!session) return false;
    setStatusBanner(null);

    const result = addCategoryToList(categories, name, description);
    if (!result.ok || !result.created) {
      setStatusBanner({
        kind: 'error',
        message: result.error ?? 'Não foi possível criar a categoria.',
      });
      return false;
    }

    setBusy(true);
    try {
      if (session.mode === 'github' && session.config && session.token) {
        const commitRes = await commitGitHubTextFile(
          session.config,
          session.token,
          GITHUB_CATEGORIES_PATH,
          `${JSON.stringify(result.categories, null, 2)}\n`,
          `categorias: criar ${result.created.name}`,
          session.categoriesSha,
        );
        setSession((prev) =>
          prev ? { ...prev, categoriesSha: commitRes.sha } : null,
        );
        setCategories(result.categories);
        setStatusBanner({
          kind: 'success',
          message: `Categoria "${result.created.name}" criada e publicada no GitHub.`,
          commitUrl: commitRes.commitUrl,
        });
      } else {
        setCategories(result.categories);
        setStatusBanner({
          kind: 'success',
          message: `Categoria "${result.created.name}" criada no modo demonstração.`,
        });
      }
      return true;
    } catch (err) {
      setStatusBanner({
        kind: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Erro ao salvar categoria no GitHub.',
      });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCategory = async (
    categoryId: string,
    reassignToName?: string,
  ): Promise<boolean> => {
    if (!session) return false;
    setStatusBanner(null);

    const target = categories.find((c) => c.id === categoryId);
    const result = deleteCategoryFromList(
      categories,
      products,
      categoryId,
      reassignToName,
    );

    if (!result.ok) {
      setStatusBanner({
        kind: 'error',
        message: result.error ?? 'Não foi possível excluir a categoria.',
      });
      return false;
    }

    setBusy(true);
    try {
      if (session.mode === 'github' && session.config && session.token) {
        let nextProdSha = session.productsSha;
        if (result.reassignedCount > 0) {
          const prodCommit = await commitGitHubTextFile(
            session.config,
            session.token,
            GITHUB_PRODUCTS_PATH,
            `${JSON.stringify(result.products, null, 2)}\n`,
            `catalogo: mover peças de ${target?.name ?? 'categoria removida'}`,
            session.productsSha,
          );
          nextProdSha = prodCommit.sha;
        }

        const catCommit = await commitGitHubTextFile(
          session.config,
          session.token,
          GITHUB_CATEGORIES_PATH,
          `${JSON.stringify(result.categories, null, 2)}\n`,
          `categorias: excluir ${target?.name ?? categoryId}`,
          session.categoriesSha,
        );

        setSession((prev) =>
          prev
            ? {
                ...prev,
                productsSha: nextProdSha,
                categoriesSha: catCommit.sha,
              }
            : null,
        );
        setProducts(result.products);
        setCategories(result.categories);
        setStatusBanner({
          kind: 'success',
          message:
            result.reassignedCount > 0
              ? `Categoria "${target?.name}" excluída e ${result.reassignedCount} ${result.reassignedCount === 1 ? 'peça movida' : 'peças movidas'} no GitHub.`
              : `Categoria "${target?.name}" excluída do GitHub.`,
          commitUrl: catCommit.commitUrl,
        });
      } else {
        setProducts(result.products);
        setCategories(result.categories);
        setStatusBanner({
          kind: 'success',
          message:
            result.reassignedCount > 0
              ? `Categoria "${target?.name}" excluída (${result.reassignedCount} ${result.reassignedCount === 1 ? 'peça movida' : 'peças movidas'}).`
              : `Categoria "${target?.name}" excluída no modo demonstração.`,
        });
      }

      if (target && categoryFilter === target.name) {
        setCategoryFilter('Todos');
      }
      return true;
    } catch (err) {
      setStatusBanner({
        kind: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Erro ao excluir categoria no GitHub.',
      });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = normalizeText(searchQuery);
    return products.filter((p) => {
      if (categoryFilter !== 'Todos' && p.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return normalizeText(`${p.name} ${p.sku} ${p.category}`).includes(q);
    });
  }, [products, searchQuery, categoryFilter]);

  /* ---------------- SIGN-IN GATE ---------------- */
  if (!session) {
    return (
      <div className="flex min-h-screen flex-col bg-[#0B0B0D] text-[#F5F4F0]">
        <header className="border-b border-white/[0.08] bg-[#0B0B0D]">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6">
            <div className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-lg font-bold tracking-tight">
              <img
                src={STORE_CONFIG.logoImage}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="h-8 w-auto object-contain"
              />
              <span>
                <span className="text-[#D9A73E]">G10</span> Story Admin
              </span>
            </div>

            <a
              href={getBasePath()}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#D6D4CE] transition-colors hover:border-[#D9A73E]/60 hover:text-[#D9A73E]"
            >
              <span>Voltar para a Loja</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-12 sm:px-6">
          <div className="rounded-2xl border border-white/[0.08] bg-[#141417] p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-medium tracking-[0.12em] text-[#D9A73E]">
              <Github className="h-4 w-4" aria-hidden="true" />
              <span>Acesso Administrativo via GitHub</span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F5F4F0]">
              Gerenciar Catálogo da Loja
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A09A]">
              Conecte o repositório da loja no GitHub para adicionar produtos,
              subir fotos e criar ou excluir categorias sem mexer em código.
            </p>

            <form onSubmit={handleGitHubSignIn} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="gh-repo"
                  className="block text-xs font-medium text-[#D6D4CE]"
                >
                  Repositório no GitHub *
                </label>
                <input
                  id="gh-repo"
                  type="text"
                  autoComplete="off"
                  value={repoInput}
                  onChange={(e) => setRepoInput(e.target.value)}
                  placeholder="Ex: seusuario/g10-story-loja"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3.5 py-2 text-sm text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="gh-branch"
                  className="block text-xs font-medium text-[#D6D4CE]"
                >
                  Branch principal
                </label>
                <input
                  id="gh-branch"
                  type="text"
                  autoComplete="off"
                  value={branchInput}
                  onChange={(e) => setBranchInput(e.target.value)}
                  placeholder="main"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3.5 py-2 font-mono text-sm text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="gh-token"
                  className="block text-xs font-medium text-[#D6D4CE]"
                >
                  Token de Acesso do GitHub (Fine-Grained) *
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="gh-token"
                    type={showToken ? 'text' : 'password'}
                    autoComplete="off"
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder="github_pat_..."
                    className="min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0B0B0D] py-2 pl-3.5 pr-11 font-mono text-sm text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken((prev) => !prev)}
                    aria-label={showToken ? 'Ocultar token' : 'Mostrar token'}
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#8E8C86] hover:text-[#F5F4F0]"
                  >
                    {showToken ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#8E8C86]">
                  <ShieldCheck
                    className="h-3.5 w-3.5 shrink-0 text-[#D9A73E]"
                    aria-hidden="true"
                  />
                  <span>
                    Seu token fica apenas na memória desta aba e nunca é salvo
                    no navegador.
                  </span>
                </p>
              </div>

              {authError && (
                <p
                  role="alert"
                  className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
                >
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#D9A73E] px-5 py-2.5 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#E7B952] disabled:opacity-50"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                <span>
                  {authLoading ? 'Conectando ao GitHub...' : 'Conectar ao GitHub'}
                </span>
              </button>
            </form>

            {/* Step-by-step guide disclosure */}
            <div className="mt-5 border-t border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={() => setShowTokenGuide((p) => !p)}
                aria-expanded={showTokenGuide}
                className="flex w-full items-center justify-between text-xs font-medium text-[#D9A73E] hover:underline"
              >
                <span>Como gerar o Token seguro no GitHub (1 minuto)</span>
                {showTokenGuide ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {showTokenGuide && (
                <ol className="mt-3 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-[#A1A09A]">
                  <li>
                    Acesse no GitHub:{' '}
                    <strong className="text-[#F5F4F0]">
                      Settings → Developer settings → Personal access tokens →
                      Fine-grained tokens
                    </strong>
                    .
                  </li>
                  <li>
                    Clique em <strong className="text-[#F5F4F0]">Generate new token</strong>{' '}
                    e selecione <strong className="text-[#F5F4F0]">Only select repositories</strong>{' '}
                    escolhendo apenas o repositório da loja.
                  </li>
                  <li>
                    Em <strong className="text-[#F5F4F0]">Repository permissions</strong>,
                    marque <strong className="text-[#F5F4F0]">Contents → Read and write</strong>.
                  </li>
                  <li>
                    Gere o token, copie e cole acima. Cada produto salvo aqui
                    envia um commit automático e publica a loja no ar.
                  </li>
                </ol>
              )}
            </div>

            {/* Demo / Preview Mode Entry */}
            <div className="mt-5 border-t border-white/[0.08] pt-4 text-center">
              <button
                type="button"
                onClick={handleEnterDemoMode}
                className="inline-flex min-h-[40px] w-full items-center justify-center rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#D6D4CE] transition-colors hover:border-[#D9A73E]/50 hover:text-[#F5F4F0]"
              >
                Testar painel sem conectar ao GitHub (modo demonstração)
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  /* ---------------- AUTHENTICATED ADMIN WORKSPACE ---------------- */
  return (
    <div className="flex min-h-screen flex-col bg-[#0B0B0D] text-[#F5F4F0]">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B0B0D]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand */}
          <div className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-lg font-bold tracking-tight">
            <img
              src={STORE_CONFIG.logoImage}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="h-8 w-auto object-contain"
            />
            <span>
              <span className="text-[#D9A73E]">G10</span> Story Admin
            </span>
          </div>

          {/* Zone 2: Clean Tabs */}
          <nav
            aria-label="Navegação do painel"
            role="tablist"
            className="flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'produtos'}
              onClick={() => setActiveTab('produtos')}
              className={`relative shrink-0 whitespace-nowrap py-2 transition-colors ${
                activeTab === 'produtos'
                  ? 'font-semibold text-[#F5F4F0] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#D9A73E]'
                  : 'text-[#A1A09A] hover:text-[#F5F4F0]'
              }`}
            >
              Produtos ({products.length})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'categorias'}
              onClick={() => setActiveTab('categorias')}
              className={`relative shrink-0 whitespace-nowrap py-2 transition-colors ${
                activeTab === 'categorias'
                  ? 'font-semibold text-[#F5F4F0] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#D9A73E]'
                  : 'text-[#A1A09A] hover:text-[#F5F4F0]'
              }`}
            >
              Categorias ({categories.length})
            </button>

            <a
              href={getBasePath()}
              className="hidden shrink-0 items-center gap-1 whitespace-nowrap py-2 text-[#A1A09A] transition-colors hover:text-[#D9A73E] sm:inline-flex"
            >
              <span>Ver Loja</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </nav>

          {/* Zone 3: Single Exit Action */}
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#D6D4CE] transition-colors hover:border-rose-500/50 hover:text-rose-300"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sair</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6 lg:py-10">
        {/* Connection Context Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-5 text-xs text-[#A1A09A]">
          <div className="flex flex-wrap items-center gap-2">
            <Github className="h-4 w-4 text-[#D9A73E]" aria-hidden="true" />
            {session.mode === 'github' && session.user && session.config ? (
              <span>
                Conectado a{' '}
                <strong className="font-mono text-[#F5F4F0]">
                  {session.user.repoFullName}
                </strong>{' '}
                · branch{' '}
                <strong className="font-mono text-[#F5F4F0]">
                  {session.config.branch}
                </strong>
              </span>
            ) : (
              <span>
                <strong className="text-[#D9A73E]">Modo Demonstração</strong> ·
                Teste livremente ou baixe os arquivos JSON atualizados para
                enviar ao GitHub
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {session.mode === 'github' ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleRefreshFromGitHub}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[#D6D4CE] hover:bg-white/5 disabled:opacity-40"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Sincronizar do GitHub</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => downloadJsonFile('produtos.json', products)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[#D6D4CE] hover:bg-white/5"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Baixar produtos.json</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadJsonFile('categorias.json', categories)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[#D6D4CE] hover:bg-white/5"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Baixar categorias.json</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Status Feedback Banner */}
        {statusBanner && (
          <div
            role="status"
            className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
              statusBanner.kind === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {statusBanner.kind === 'success' && (
                <Check className="h-4 w-4 shrink-0 text-emerald-400" />
              )}
              <span>{statusBanner.message}</span>
            </div>
            {statusBanner.commitUrl && (
              <a
                href={statusBanner.commitUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#D9A73E] hover:underline"
              >
                <span>Ver commit no GitHub</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        )}

        {/* TAB 1: PRODUTOS */}
        {activeTab === 'produtos' && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium tracking-[0.12em] text-[#D9A73E]">
                  Catálogo de Peças
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold text-[#F5F4F0] sm:text-3xl">
                  Produtos da Loja
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('categorias')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#F5F4F0] transition-colors hover:border-[#D9A73E]/50 hover:text-[#D9A73E]"
                >
                  <FolderPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Gerenciar Categorias</span>
                </button>
                <button
                  type="button"
                  disabled={busy || categories.length === 0}
                  onClick={() => {
                    setEditingProduct(null);
                    setFormOpen(true);
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#D9A73E] px-4 py-2 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#E7B952] disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Novo Produto</span>
                </button>
              </div>
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <label htmlFor="admin-search" className="sr-only">
                  Buscar produto
                </label>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8C86]"
                  aria-hidden="true"
                />
                <input
                  id="admin-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nome, código ou categoria..."
                  className="min-h-[42px] w-full rounded-lg border border-white/10 bg-[#141417] py-2 pl-10 pr-4 text-sm text-[#F5F4F0] placeholder:text-[#7E7C76] focus:border-[#D9A73E] focus:outline-none"
                />
              </div>

              <select
                aria-label="Filtrar por categoria"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="min-h-[42px] rounded-lg border border-white/10 bg-[#141417] px-3.5 py-2 text-sm text-[#F5F4F0] focus:border-[#D9A73E] focus:outline-none"
              >
                <option value="Todos">Todas as categorias</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Product List */}
            {filteredProducts.length === 0 ? (
              <div className="rounded-xl border border-white/[0.08] bg-[#141417] px-6 py-14 text-center">
                <p className="font-display text-base font-semibold text-[#F5F4F0]">
                  Nenhum produto encontrado
                </p>
                <p className="mt-1.5 text-xs text-[#A1A09A]">
                  Clique em &ldquo;Novo Produto&rdquo; para cadastrar uma peça
                  no catálogo da loja.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#141417]">
                {filteredProducts.map((product) => {
                  const photoCount = getProductImages(product).length;
                  const isConfirmingDelete = confirmDeleteProdId === product.id;

                  return (
                    <div
                      key={product.id}
                      className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <img
                          src={resolveAssetUrl(product.image)}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="h-16 w-20 shrink-0 rounded-lg bg-[#1C1C21] object-cover"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#8E8C86]">
                            <span className="text-[#D9A73E]">
                              {product.category}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{product.sku}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {photoCount} {photoCount === 1 ? 'foto' : 'fotos'}
                            </span>
                          </div>
                          <h2 className="mt-0.5 truncate font-display text-base font-semibold text-[#F5F4F0]">
                            {product.name}
                          </h2>
                          <p className="mt-0.5 text-xs text-[#A1A09A] tabular-nums">
                            <strong className="font-semibold text-[#F5F4F0]">
                              {formatCurrencyBRL(product.price)}
                            </strong>{' '}
                            · Tam: {product.sizes.join(', ')}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {isConfirmingDelete ? (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteProduct(product)}
                              className="min-h-[36px] rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmDeleteProdId(null)}
                              className="min-h-[36px] rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#D6D4CE] hover:bg-white/5"
                            >
                              Cancelar
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setEditingProduct(product);
                                setFormOpen(true);
                              }}
                              aria-label={`Editar ${product.name}`}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[#F5F4F0] hover:border-[#D9A73E]/60 hover:text-[#D9A73E] disabled:opacity-40"
                            >
                              <Pencil
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Editar</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmDeleteProdId(product.id)}
                              aria-label={`Excluir ${product.name}`}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[#A1A09A] hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-40"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Excluir</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CATEGORIAS */}
        {activeTab === 'categorias' && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-medium tracking-[0.12em] text-[#D9A73E]">
                Departamentos da Loja
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#F5F4F0] sm:text-3xl">
                Gerenciar Categorias
              </h1>
            </div>

            <CategoryManager
              categories={categories}
              products={products}
              busy={busy}
              onCreateCategory={handleCreateCategory}
              onDeleteCategory={handleDeleteCategory}
            />
          </div>
        )}
      </main>

      <ProductFormModal
        open={formOpen}
        editingProduct={editingProduct}
        categories={categories}
        busy={busy}
        isGitHubMode={session.mode === 'github'}
        onClose={() => {
          setFormOpen(false);
          setEditingProduct(null);
        }}
        onSubmit={handleSaveProduct}
      />
    </div>
  );
}
