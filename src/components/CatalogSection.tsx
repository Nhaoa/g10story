import { ArrowUpDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CatalogSortOption, Category, Product } from '../types/store';
import {
  filterProducts,
  getOrderedCategoryNames,
  getUniqueSizesForProducts,
  groupProductsBySection,
  sortProducts,
} from '../utils/catalogLogic';
import { ProductCard } from './ProductCard';

interface CatalogSectionProps {
  products: Product[];
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  onSelectProduct: (product: Product) => void;
}

const SORT_OPTIONS: Array<{ value: CatalogSortOption; label: string }> = [
  { value: 'featured', label: 'Destaques' },
  { value: 'price-asc', label: 'Menor preço' },
  { value: 'price-desc', label: 'Maior preço' },
  { value: 'name-asc', label: 'Nome A–Z' },
];

export function CatalogSection({
  products,
  categories,
  selectedCategory,
  onSelectCategory,
  onSelectProduct,
}: CatalogSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSize, setSelectedSize] = useState('Todos');
  const [sortBy, setSortBy] = useState<CatalogSortOption>('featured');

  const orderedCategoryNames = useMemo(
    () => getOrderedCategoryNames(categories, products),
    [categories, products],
  );

  const navCategories = useMemo(
    () => ['Todos', ...orderedCategoryNames],
    [orderedCategoryNames],
  );

  const activeCategory = navCategories.includes(selectedCategory)
    ? selectedCategory
    : 'Todos';

  const activeCategoryMeta = useMemo(
    () => categories.find((c) => c.name === activeCategory) ?? null,
    [categories, activeCategory],
  );

  // Count per department for fashion-store department nav
  const countByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    counts.set('Todos', products.length);
    for (const p of products) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    }
    return counts;
  }, [products]);

  // Available sizes within the currently selected department
  const departmentProducts = useMemo(
    () =>
      activeCategory === 'Todos'
        ? products
        : products.filter((p) => p.category === activeCategory),
    [products, activeCategory],
  );

  const availableSizes = useMemo(
    () => getUniqueSizesForProducts(departmentProducts),
    [departmentProducts],
  );

  const activeSize =
    selectedSize === 'Todos' || availableSizes.includes(selectedSize)
      ? selectedSize
      : 'Todos';

  const filteredAndSorted = useMemo(() => {
    const filtered = filterProducts(
      products,
      searchQuery,
      activeCategory,
      activeSize,
    );
    return sortProducts(filtered, sortBy);
  }, [products, searchQuery, activeCategory, activeSize, sortBy]);

  const groupedSections = useMemo(
    () => groupProductsBySection(filteredAndSorted, orderedCategoryNames),
    [filteredAndSorted, orderedCategoryNames],
  );

  const showGroupedBySection =
    activeCategory === 'Todos' &&
    searchQuery.trim() === '' &&
    activeSize === 'Todos' &&
    sortBy === 'featured';

  const hasActiveFilters =
    activeCategory !== 'Todos' ||
    searchQuery.trim() !== '' ||
    activeSize !== 'Todos';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedSize('Todos');
    setSortBy('featured');
    onSelectCategory('Todos');
  };

  return (
    <section id="catalogo" className="bg-[#0B0B0D]">
      {/* Fashion Store Department Sub-Navigation Bar */}
      <div className="border-b border-white/[0.08] bg-[#101014]">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div
            role="tablist"
            aria-label="Departamentos de roupas"
            className="flex items-center gap-6 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {navCategories.map((cat) => {
              const isActive = activeCategory === cat;
              const label = cat === 'Todos' ? 'Ver Tudo' : cat;
              const count = countByCategory.get(cat) ?? 0;

              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    onSelectCategory(cat);
                    setSelectedSize('Todos');
                  }}
                  className={`relative flex min-h-[48px] shrink-0 items-center gap-2 whitespace-nowrap text-sm transition-colors duration-150 ${
                    isActive
                      ? 'font-semibold text-[#F5F4F0] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#D9A73E]'
                      : 'font-medium text-[#9D9B95] hover:text-[#F5F4F0]'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isActive ? 'text-[#D9A73E]' : 'text-[#6D6B66]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:py-12">
        {/* Department Editorial Title + Search Row */}
        <div className="flex flex-col justify-between gap-6 border-b border-white/[0.08] pb-7 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-[0.12em] text-[#D9A73E]">
              {activeCategory === 'Todos'
                ? 'Catálogo G10 Story'
                : 'Departamento'}
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-[#F5F4F0] sm:text-4xl">
              {activeCategory === 'Todos' ? 'Toda a Coleção' : activeCategory}
            </h1>
            {activeCategoryMeta?.description ? (
              <p className="mt-2 text-sm leading-relaxed text-[#A1A09A]">
                {activeCategoryMeta.description}
              </p>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-[#A1A09A]">
                Explore nossas peças por departamento, filtre pelo seu tamanho e
                finalize direto pelo WhatsApp.
              </p>
            )}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:max-w-xs lg:max-w-sm">
            <label htmlFor="catalog-search" className="sr-only">
              Pesquisar produtos no catálogo
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8C86]"
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar peça, modelo ou tamanho..."
              className="min-h-[44px] w-full rounded-lg border border-white/10 bg-[#141417] py-2.5 pl-10 pr-10 text-sm text-[#F5F4F0] placeholder:text-[#7E7C76] transition-colors focus:border-[#D9A73E] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpar pesquisa"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#A1A09A] hover:bg-white/10 hover:text-[#F5F4F0]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Fashion Store Refine Bar: Size Filter + Count + Sort */}
        <div className="mt-5 flex flex-col justify-between gap-4 border-b border-white/[0.06] pb-5 lg:flex-row lg:items-center">
          {/* Size Filter Strip */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-medium text-[#8E8C86]">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tamanho:</span>
            </span>

            <button
              type="button"
              onClick={() => setSelectedSize('Todos')}
              aria-pressed={activeSize === 'Todos'}
              className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                activeSize === 'Todos'
                  ? 'border-[#D9A73E] bg-[#D9A73E]/15 text-[#F5F4F0]'
                  : 'border-white/10 bg-transparent text-[#A1A09A] hover:border-white/25 hover:text-[#F5F4F0]'
              }`}
            >
              Todos
            </button>

            {availableSizes.map((size) => {
              const isSelected = activeSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() =>
                    setSelectedSize(isSelected ? 'Todos' : size)
                  }
                  aria-pressed={isSelected}
                  className={`min-h-[34px] min-w-[36px] shrink-0 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'border-[#D9A73E] bg-[#D9A73E]/15 text-[#F5F4F0]'
                      : 'border-white/10 bg-transparent text-[#A1A09A] hover:border-white/25 hover:text-[#F5F4F0]'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>

          {/* Right: Piece count + Sort dropdown */}
          <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end">
            <span className="text-xs tabular-nums text-[#8E8C86]">
              {filteredAndSorted.length}{' '}
              {filteredAndSorted.length === 1
                ? 'peça encontrada'
                : 'peças encontradas'}
            </span>

            <div className="inline-flex items-center gap-2">
              <label
                htmlFor="catalog-sort"
                className="inline-flex items-center gap-1.5 text-xs text-[#8E8C86]"
              >
                <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ordenar:</span>
              </label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as CatalogSortOption)}
                className="min-h-[36px] rounded-lg border border-white/10 bg-[#141417] px-3 py-1.5 text-xs font-medium text-[#F5F4F0] transition-colors focus:border-[#D9A73E] focus:outline-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Catalog Results */}
        {filteredAndSorted.length === 0 ? (
          <div className="mt-12 rounded-xl border border-white/[0.08] bg-[#141417] px-6 py-14 text-center">
            <p className="font-display text-lg font-semibold text-[#F5F4F0]">
              Nenhuma peça encontrada
            </p>
            <p className="mt-2 text-sm text-[#A1A09A]">
              {hasActiveFilters
                ? 'Tente outro tamanho, termo de busca ou explore todos os departamentos.'
                : 'Esta categoria ainda não possui produtos cadastrados.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 inline-flex min-h-[42px] items-center rounded-lg bg-[#D9A73E] px-5 py-2.5 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#E7B952]"
              >
                Limpar filtros
              </button>
            )}
          </div>
        ) : showGroupedBySection ? (
          <div className="mt-10 space-y-14">
            {groupedSections.map(({ section, items }) => (
              <div key={section}>
                <div className="mb-6 flex items-baseline justify-between border-b border-white/[0.06] pb-3">
                  <div className="flex items-baseline gap-3">
                    <h2 className="font-display text-xl font-semibold text-[#F5F4F0]">
                      {section}
                    </h2>
                    <span className="text-xs tabular-nums text-[#8E8C86]">
                      {items.length} {items.length === 1 ? 'peça' : 'peças'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(section)}
                    className="text-xs font-medium text-[#D9A73E] hover:underline"
                  >
                    Ver departamento →
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onSelect={onSelectProduct}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAndSorted.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={onSelectProduct}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
