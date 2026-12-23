import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  MessageCircle,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type { LocalOrder } from '../types/store';
import { resolveAssetUrl } from '../utils/assetPath';
import { formatCurrencyBRL } from '../utils/catalogLogic';

interface OrdersPageProps {
  orders: LocalOrder[];
  onDeleteOrder: (orderId: string) => void;
  onClearHistory: () => void;
  onExploreCatalog: () => void;
}

function formatDateTimeBR(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function OrdersPage({
  orders,
  onDeleteOrder,
  onClearHistory,
  onExploreCatalog,
}: OrdersPageProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleCopy = async (order: LocalOrder) => {
    try {
      await navigator.clipboard.writeText(order.whatsappMessage);
      setCopiedId(order.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <section
      id="pedidos"
      className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:py-16"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium tracking-[0.12em] text-[#D9A73E]">
            Histórico de Pedidos
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F5F4F0]">
            Meus Pedidos
          </h1>
          <p className="mt-1.5 text-sm text-[#A1A09A]">
            Consulte seus pedidos enviados pelo WhatsApp e reenvie quando
            precisar.
          </p>
        </div>

        {orders.length > 0 && (
          <div className="flex items-center gap-4">
            <span className="text-xs tabular-nums text-[#8E8C86]">
              {orders.length}{' '}
              {orders.length === 1 ? 'pedido salvo' : 'pedidos salvos'}
            </span>
            {confirmClear ? (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="text-xs font-semibold text-rose-400 hover:underline"
                >
                  Confirmar exclusão
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="text-xs text-[#A1A09A] hover:text-[#F5F4F0]"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="text-xs font-medium text-[#8E8C86] transition-colors hover:text-rose-400"
              >
                Limpar histórico
              </button>
            )}
          </div>
        )}
      </div>

      {orders.length === 0 ? (
        <div className="mt-12 flex flex-col items-center justify-center rounded-xl border border-white/[0.08] bg-[#141417] px-6 py-16 text-center">
          <Clock className="h-10 w-10 text-[#666560]" aria-hidden="true" />
          <h2 className="mt-4 font-display text-lg font-semibold text-[#F5F4F0]">
            Nenhum pedido salvo ainda
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#A1A09A]">
            Assim que você realizar um pedido pelo WhatsApp, o resumo completo
            ficará disponível nesta aba para consulta rápida.
          </p>
          <button
            type="button"
            onClick={onExploreCatalog}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D9A73E] px-5 py-2.5 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#E7B952]"
          >
            <span>Explorar Catálogo</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {orders.map((order) => (
            <article
              key={order.id}
              className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#141417] p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] pb-3.5">
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#D9A73E]">
                      {order.id}
                    </p>
                    <p className="mt-0.5 text-xs tabular-nums text-[#8E8C86]">
                      {formatDateTimeBR(order.createdAt)} · {order.paymentMethod}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="font-display text-base font-bold tabular-nums text-[#F5F4F0]">
                      {formatCurrencyBRL(order.totalAmount)}
                    </p>
                    <button
                      type="button"
                      onClick={() => onDeleteOrder(order.id)}
                      aria-label={`Excluir pedido ${order.id}`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-[#8E8C86] transition-colors hover:bg-white/5 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Items */}
                <ul className="mt-3.5 space-y-2.5">
                  {order.items.map((item, idx) => (
                    <li
                      key={`${order.id}-${item.productId}-${item.size}-${idx}`}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={resolveAssetUrl(item.image)}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-10 w-10 shrink-0 rounded-md bg-[#111114] object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#F5F4F0]">
                            {item.name}
                          </p>
                          <p className="tabular-nums text-[#8E8C86]">
                            Tam. {item.size} · {item.quantity}x{' '}
                            {formatCurrencyBRL(item.unitPrice)}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono tabular-nums text-[#D6D4CE]">
                        {formatCurrencyBRL(item.unitPrice * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Delivery Info */}
                <div className="mt-4 border-t border-white/[0.06] pt-3 text-xs text-[#A1A09A]">
                  {order.deliveryMethod === 'entrega' &&
                  order.deliveryAddress ? (
                    <p>
                      <strong className="text-[#D6D4CE]">Entrega:</strong>{' '}
                      {order.deliveryAddress.street}, nº{' '}
                      {order.deliveryAddress.number} —{' '}
                      {order.deliveryAddress.neighborhood}
                      {order.deliveryAddress.reference
                        ? ` (${order.deliveryAddress.reference})`
                        : ''}
                    </p>
                  ) : (
                    <p>
                      <strong className="text-[#D6D4CE]">
                        Retirada na loja:
                      </strong>{' '}
                      Av. Barão do Rio Branco, 1921 — Centro
                    </p>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="mt-4 flex flex-wrap gap-2.5 pt-2">
                <a
                  href={order.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#25D366]/15 px-3.5 py-2 text-xs font-semibold text-[#6EE7A0] transition-colors hover:bg-[#25D366]/25"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reenviar no WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(order)}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-white/10 px-3.5 py-2 text-xs font-medium text-[#D6D4CE] transition-colors hover:bg-white/5"
                >
                  {copiedId === order.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
