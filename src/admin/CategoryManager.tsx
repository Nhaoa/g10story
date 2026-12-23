import { Plus, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import type { Category, Product } from '../types/store';

interface CategoryManagerProps {
  categories: Category[];
  products: Product[];
  busy: boolean;
  onCreateCategory: (name: string, description: string) => Promise<boolean>;
  onDeleteCategory: (
    categoryId: string,
    reassignToName?: string,
  ) => Promise<boolean>;
}

export function CategoryManager({
  categories,
  products,
  busy,
  onCreateCategory,
  onDeleteCategory,
}: CategoryManagerProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [reassignTarget, setReassignTarget] = useState<string>('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError('Informe o nome da nova categoria.');
      return;
    }

    const ok = await onCreateCategory(name.trim(), description.trim());
    if (ok) {
      setName('');
      setDescription('');
    }
  };

  const countProductsIn = (categoryName: string) =>
    products.filter((p) => p.category === categoryName).length;

  const openDeleteConfirm = (category: Category) => {
    const others = categories.filter((c) => c.id !== category.id);
    setConfirmDeleteId(category.id);
    setReassignTarget(others[0]?.name ?? '');
  };

  return (
    <div className="space-y-8">
      {/* Create New Category Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-white/[0.08] bg-[#141417] p-6"
      >
        <h2 className="font-display text-lg font-bold text-[#F5F4F0]">
          Criar nova categoria
        </h2>
        <p className="mt-1 text-xs text-[#A1A09A]">
          Novas categorias aparecem automaticamente na barra de departamentos do
          catálogo e na página inicial da loja.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <label
              htmlFor="new-cat-name"
              className="block text-xs font-medium text-[#D6D4CE]"
            >
              Nome da categoria *
            </label>
            <input
              id="new-cat-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Ex: Jaquetas, Calças, Bonés"
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3.5 py-2 text-sm text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
            />
          </div>

          <div className="md:col-span-6">
            <label
              htmlFor="new-cat-desc"
              className="block text-xs font-medium text-[#D6D4CE]"
            >
              Descrição curta (opcional)
            </label>
            <input
              id="new-cat-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Peças leves e casacos urbanos para todas as ocasiões"
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3.5 py-2 text-sm text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
            />
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#D9A73E] px-4 py-2 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#E7B952] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Criar</span>
            </button>
          </div>
        </div>

        {formError && (
          <p className="mt-2.5 text-xs text-rose-400">{formError}</p>
        )}
      </form>

      {/* Existing Categories List */}
      <div>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-display text-lg font-bold text-[#F5F4F0]">
            Categorias ativas na loja
          </h2>
          <span className="text-xs tabular-nums text-[#8E8C86]">
            {categories.length}{' '}
            {categories.length === 1 ? 'categoria' : 'categorias'}
          </span>
        </div>

        <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#141417]">
          {categories.map((cat) => {
            const count = countProductsIn(cat.name);
            const isConfirming = confirmDeleteId === cat.id;
            const otherCategories = categories.filter((c) => c.id !== cat.id);
            const cannotDeleteLastWithProducts =
              count > 0 && otherCategories.length === 0;

            return (
              <div key={cat.id} className="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-3">
                      <h3 className="font-display text-base font-semibold text-[#F5F4F0]">
                        {cat.name}
                      </h3>
                      <span className="font-mono text-xs tabular-nums text-[#8E8C86]">
                        {count} {count === 1 ? 'peça' : 'peças'}
                      </span>
                    </div>
                    {cat.description && (
                      <p className="mt-1 text-xs text-[#A1A09A]">
                        {cat.description}
                      </p>
                    )}
                  </div>

                  {!isConfirming && (
                    <button
                      type="button"
                      disabled={busy || cannotDeleteLastWithProducts}
                      onClick={() => openDeleteConfirm(cat)}
                      aria-label={`Excluir categoria ${cat.name}`}
                      title={
                        cannotDeleteLastWithProducts
                          ? 'Crie outra categoria antes de excluir a única categoria com produtos.'
                          : `Excluir ${cat.name}`
                      }
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 self-start rounded-lg border border-white/10 px-3.5 py-1.5 text-xs font-medium text-[#D6D4CE] transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40 sm:self-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Excluir</span>
                    </button>
                  )}
                </div>

                {isConfirming && (
                  <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4">
                    <p className="text-xs font-medium text-rose-200">
                      {count > 0
                        ? `Existem ${count} ${count === 1 ? 'peça cadastrada' : 'peças cadastradas'} em "${cat.name}". Escolha para qual categoria mover antes de excluir:`
                        : `Tem certeza que deseja excluir a categoria "${cat.name}"?`}
                    </p>

                    {count > 0 && otherCategories.length > 0 && (
                      <div className="mt-3 max-w-xs">
                        <label
                          htmlFor={`reassign-${cat.id}`}
                          className="sr-only"
                        >
                          Categoria de destino
                        </label>
                        <select
                          id={`reassign-${cat.id}`}
                          value={reassignTarget}
                          onChange={(e) => setReassignTarget(e.target.value)}
                          className="min-h-[38px] w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3 py-1.5 text-xs text-[#F5F4F0] focus:border-[#D9A73E] focus:outline-none"
                        >
                          {otherCategories.map((other) => (
                            <option key={other.id} value={other.name}>
                              Mover para: {other.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          const ok = await onDeleteCategory(
                            cat.id,
                            count > 0 ? reassignTarget : undefined,
                          );
                          if (ok) {
                            setConfirmDeleteId(null);
                          }
                        }}
                        className="inline-flex min-h-[36px] items-center rounded-lg bg-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                      >
                        Confirmar exclusão
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(null)}
                        className="inline-flex min-h-[36px] items-center rounded-lg border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#D6D4CE] hover:bg-white/5"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
