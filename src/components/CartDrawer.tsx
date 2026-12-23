import {
  Check,
  Copy,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import { STORE_CONFIG } from '../data/defaultCatalog';
import type {
  CartItem,
  DeliveryAddress,
  DeliveryMethod,
  LocalOrder,
  PaymentMethod,
} from '../types/store';
import { resolveAssetUrl } from '../utils/assetPath';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  calculateCartCount,
  calculateCartSubtotal,
  formatCurrencyBRL,
  generateOrderId,
  validateDeliveryAddress,
} from '../utils/catalogLogic';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  savedAddress: DeliveryAddress;
  storeWhatsapp: string;
  onClose: () => void;
  onUpdateQuantity: (productId: string, size: string, qty: number) => void;
  onRemoveItem: (productId: string, size: string) => void;
  onClearCart: () => void;
  onPersistAddress: (address: DeliveryAddress) => void;
  onOrderFinalized: (order: LocalOrder) => void;
  onOpenOrderHistory: () => void;
}

const PAYMENT_OPTIONS: PaymentMethod[] = [
  'Pix',
  'Cartão na entrega',
  'Dinheiro',
];

export function CartDrawer({
  open,
  items,
  savedAddress,
  storeWhatsapp,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onPersistAddress,
  onOrderFinalized,
  onOpenOrderHistory,
}: CartDrawerProps) {
  const [deliveryMethod, setDeliveryMethod] =
    useState<DeliveryMethod>('entrega');
  const [address, setAddress] = useState<DeliveryAddress>(savedAddress);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Pix');
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState<
    Partial<Record<keyof DeliveryAddress, string>>
  >({});
  const [pendingOrderId, setPendingOrderId] = useState<string>(() =>
    generateOrderId(),
  );
  const [showMessagePreview, setShowMessagePreview] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<LocalOrder | null>(null);
  const [copied, setCopied] = useState(false);
  const submittingRef = useRef(false);

  const savedAddressRef = useRef(savedAddress);
  savedAddressRef.current = savedAddress;

  useEffect(() => {
    if (open) {
      setAddress(savedAddressRef.current);
      setPendingOrderId(generateOrderId());
      setFormErrors({});
      setCopied(false);
      submittingRef.current = false;
    } else {
      setCompletedOrder(null);
      setShowMessagePreview(false);
      submittingRef.current = false;
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const subtotal = useMemo(() => calculateCartSubtotal(items), [items]);
  const totalCount = useMemo(() => calculateCartCount(items), [items]);

  const previewMessage = useMemo(() => {
    if (items.length === 0) return '';
    return buildWhatsAppOrderMessage({
      orderId: pendingOrderId,
      storeName: STORE_CONFIG.name,
      storeAddress: `${STORE_CONFIG.addressLine} — ${STORE_CONFIG.neighborhood}`,
      items,
      deliveryMethod,
      deliveryAddress: deliveryMethod === 'entrega' ? address : null,
      paymentMethod,
      notes,
    });
  }, [items, pendingOrderId, deliveryMethod, address, paymentMethod, notes]);

  const liveWhatsappUrl = useMemo(
    () => (previewMessage ? buildWhatsAppUrl(storeWhatsapp, previewMessage) : ''),
    [storeWhatsapp, previewMessage],
  );

  if (!open) return null;

  const handleFinalizeOrder = (e: MouseEvent<HTMLAnchorElement>) => {
    if (items.length === 0 || submittingRef.current) {
      e.preventDefault();
      return;
    }

    const validation = validateDeliveryAddress(deliveryMethod, address);
    if (!validation.valid) {
      e.preventDefault();
      setFormErrors(validation.errors);
      return;
    }
    setFormErrors({});
    submittingRef.current = true;

    const addressSnapshot =
      deliveryMethod === 'entrega' ? { ...address } : null;

    const order: LocalOrder = {
      id: pendingOrderId,
      createdAt: new Date().toISOString(),
      items: items.map((i) => ({ ...i })),
      totalAmount: subtotal,
      deliveryMethod,
      deliveryAddress: addressSnapshot,
      paymentMethod,
      notes: notes.trim(),
      whatsappMessage: previewMessage,
      whatsappUrl: liveWhatsappUrl,
    };

    // Defer unmounting the <a> element until after the browser processes the native click navigation
    window.setTimeout(() => {
      if (addressSnapshot) {
        onPersistAddress(addressSnapshot);
      }
      onOrderFinalized(order);
      setCompletedOrder(order);
      setPendingOrderId(generateOrderId());
      setNotes('');
      submittingRef.current = false;
    }, 0);
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-white/10 bg-[#111114] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-5">
          <div>
            <h2
              id="cart-drawer-title"
              className="font-display text-xl font-bold text-[#F5F4F0]"
            >
              Resumo da Sacola
            </h2>
            <p className="mt-0.5 text-xs text-[#A1A09A] tabular-nums">
              {completedOrder
                ? `Pedido ${completedOrder.id} registrado`
                : totalCount > 0
                  ? `${totalCount} ${totalCount === 1 ? 'item selecionado' : 'itens selecionados'}`
                  : 'Nenhum item selecionado'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar sacola"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-[#F5F4F0] transition-colors hover:border-[#D9A73E] hover:text-[#D9A73E]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {completedOrder ? (
            <div className="space-y-5">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5">
                <div className="flex items-center gap-2 text-base font-semibold text-emerald-300">
                  <Check className="h-5 w-5" aria-hidden="true" />
                  <span>Pedido {completedOrder.id} registrado</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#D6D4CE]">
                  Seu pedido foi salvo em Meus Pedidos. Caso o WhatsApp não
                  tenha aberto automaticamente, toque abaixo ou copie a mensagem
                  pronta.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#F5F4F0]">
                    Mensagem automática gerada
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopy(completedOrder.whatsappMessage)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D9A73E] hover:underline"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copiar mensagem</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-[#0B0B0D] p-4 font-mono text-xs leading-relaxed text-[#D6D4CE]">
                  {completedOrder.whatsappMessage}
                </pre>
              </div>

              <div className="flex flex-col gap-3">
                <a
                  href={completedOrder.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#25D366] px-5 py-3 text-sm font-semibold text-[#0B0B0D] transition-opacity hover:opacity-90"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Abrir WhatsApp novamente</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOrderHistory();
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-[#F5F4F0] hover:bg-white/5"
                >
                  Ver em Meus Pedidos
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <ShoppingBag
                className="h-10 w-10 text-[#666560]"
                aria-hidden="true"
              />
              <p className="mt-4 font-display text-lg font-semibold text-[#F5F4F0]">
                Sua sacola está vazia
              </p>
              <p className="mt-1.5 max-w-xs text-sm text-[#A1A09A]">
                Escolha peças no catálogo, selecione o tamanho ideal e finalize
                seu pedido direto pelo WhatsApp.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 inline-flex min-h-[42px] items-center rounded-lg bg-[#D9A73E] px-5 py-2.5 text-sm font-semibold text-[#0B0B0D] hover:bg-[#E7B952]"
              >
                Explorar Catálogo
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Itemized List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#A1A09A]">
                    Itens do pedido
                  </h3>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="text-xs text-[#8E8C86] hover:text-rose-400"
                  >
                    Limpar sacola
                  </button>
                </div>

                {items.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}`}
                    className="flex gap-3.5 rounded-xl border border-white/[0.08] bg-[#17171B] p-3.5"
                  >
                    <img
                      src={resolveAssetUrl(item.image)}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="h-20 w-20 shrink-0 rounded-lg bg-[#1D1D22] object-cover"
                    />
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#F5F4F0]">
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-xs tabular-nums text-[#A1A09A]">
                            Tam. {item.size} ·{' '}
                            {formatCurrencyBRL(item.unitPrice)} un.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onRemoveItem(item.productId, item.size)
                          }
                          aria-label={`Remover ${item.name} tamanho ${item.size}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#8E8C86] hover:bg-white/5 hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-white/10 bg-[#111114]">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(
                                item.productId,
                                item.size,
                                item.quantity - 1,
                              )
                            }
                            aria-label={`Diminuir quantidade de ${item.name}`}
                            className="flex h-8 w-8 items-center justify-center text-[#F5F4F0]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(
                                item.productId,
                                item.size,
                                item.quantity + 1,
                              )
                            }
                            aria-label={`Aumentar quantidade de ${item.name}`}
                            className="flex h-8 w-8 items-center justify-center text-[#F5F4F0]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <p className="font-display text-sm font-bold tabular-nums text-[#D9A73E]">
                          {formatCurrencyBRL(item.unitPrice * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery vs Pickup */}
              <div className="border-t border-white/[0.08] pt-5">
                <h3 className="text-sm font-semibold text-[#F5F4F0]">
                  Entrega ou Retirada
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryMethod('entrega');
                      setFormErrors({});
                    }}
                    aria-pressed={deliveryMethod === 'entrega'}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                      deliveryMethod === 'entrega'
                        ? 'border-[#D9A73E] bg-[#D9A73E]/15 text-[#F5F4F0]'
                        : 'border-white/10 bg-[#17171B] text-[#A1A09A] hover:text-[#F5F4F0]'
                    }`}
                  >
                    <MapPin className="h-4 w-4 text-[#D9A73E]" />
                    <span>Entrega no endereço</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryMethod('retirada');
                      setFormErrors({});
                    }}
                    aria-pressed={deliveryMethod === 'retirada'}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                      deliveryMethod === 'retirada'
                        ? 'border-[#D9A73E] bg-[#D9A73E]/15 text-[#F5F4F0]'
                        : 'border-white/10 bg-[#17171B] text-[#A1A09A] hover:text-[#F5F4F0]'
                    }`}
                  >
                    <Store className="h-4 w-4 text-[#D9A73E]" />
                    <span>Retirar na loja</span>
                  </button>
                </div>

                {deliveryMethod === 'entrega' ? (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="cart-customer-name"
                        className="block text-xs text-[#A1A09A]"
                      >
                        Nome de quem recebe (opcional)
                      </label>
                      <input
                        id="cart-customer-name"
                        type="text"
                        value={address.customerName}
                        onChange={(e) =>
                          setAddress({
                            ...address,
                            customerName: e.target.value,
                          })
                        }
                        placeholder="Ex: Carlos Henrique"
                        className="mt-1 w-full min-h-[40px] rounded-lg border border-white/10 bg-[#17171B] px-3 py-2 text-sm text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cart-street"
                        className="block text-xs text-[#A1A09A]"
                      >
                        Rua / Avenida *
                      </label>
                      <input
                        id="cart-street"
                        type="text"
                        value={address.street}
                        onChange={(e) => {
                          setAddress({ ...address, street: e.target.value });
                          if (formErrors.street) {
                            setFormErrors((prev) => ({
                              ...prev,
                              street: undefined,
                            }));
                          }
                        }}
                        placeholder="Ex: Av. Barão do Rio Branco"
                        className="mt-1 w-full min-h-[40px] rounded-lg border border-white/10 bg-[#17171B] px-3 py-2 text-sm text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
                      />
                      {formErrors.street && (
                        <p className="mt-1 text-xs text-rose-400">
                          {formErrors.street}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="cart-number"
                        className="block text-xs text-[#A1A09A]"
                      >
                        Número *
                      </label>
                      <input
                        id="cart-number"
                        type="text"
                        value={address.number}
                        onChange={(e) => {
                          setAddress({ ...address, number: e.target.value });
                          if (formErrors.number) {
                            setFormErrors((prev) => ({
                              ...prev,
                              number: undefined,
                            }));
                          }
                        }}
                        placeholder="Ex: 1921"
                        className="mt-1 w-full min-h-[40px] rounded-lg border border-white/10 bg-[#17171B] px-3 py-2 text-sm text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
                      />
                      {formErrors.number && (
                        <p className="mt-1 text-xs text-rose-400">
                          {formErrors.number}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="cart-neighborhood"
                        className="block text-xs text-[#A1A09A]"
                      >
                        Bairro *
                      </label>
                      <input
                        id="cart-neighborhood"
                        type="text"
                        value={address.neighborhood}
                        onChange={(e) => {
                          setAddress({
                            ...address,
                            neighborhood: e.target.value,
                          });
                          if (formErrors.neighborhood) {
                            setFormErrors((prev) => ({
                              ...prev,
                              neighborhood: undefined,
                            }));
                          }
                        }}
                        placeholder="Ex: Centro"
                        className="mt-1 w-full min-h-[40px] rounded-lg border border-white/10 bg-[#17171B] px-3 py-2 text-sm text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
                      />
                      {formErrors.neighborhood && (
                        <p className="mt-1 text-xs text-rose-400">
                          {formErrors.neighborhood}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="cart-city"
                        className="block text-xs text-[#A1A09A]"
                      >
                        Cidade
                      </label>
                      <input
                        id="cart-city"
                        type="text"
                        value={address.city}
                        onChange={(e) =>
                          setAddress({ ...address, city: e.target.value })
                        }
                        placeholder="Ex: Castanhal - PA"
                        className="mt-1 w-full min-h-[40px] rounded-lg border border-white/10 bg-[#17171B] px-3 py-2 text-sm text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="cart-reference"
                        className="block text-xs text-[#A1A09A]"
                      >
                        Complemento / Ponto de referência
                      </label>
                      <input
                        id="cart-reference"
                        type="text"
                        value={address.reference}
                        onChange={(e) =>
                          setAddress({ ...address, reference: e.target.value })
                        }
                        placeholder="Ex: Próximo ao Posto Smart, casa portão preto"
                        className="mt-1 w-full min-h-[40px] rounded-lg border border-white/10 bg-[#17171B] px-3 py-2 text-sm text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 rounded-xl border border-white/[0.08] bg-[#17171B] p-4 text-xs leading-relaxed text-[#B5B3AD]">
                    <p className="font-semibold text-[#F5F4F0]">
                      Retirada presencial na {STORE_CONFIG.name}
                    </p>
                    <p className="mt-1">
                      {STORE_CONFIG.addressLine} — {STORE_CONFIG.neighborhood}
                    </p>
                    <p className="text-[#8E8C86]">{STORE_CONFIG.landmark}</p>
                  </div>
                )}
              </div>

              {/* Payment & Notes */}
              <div className="space-y-4 border-t border-white/[0.08] pt-5">
                <div>
                  <span className="block text-xs font-semibold text-[#F5F4F0]">
                    Forma de pagamento
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {PAYMENT_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setPaymentMethod(option)}
                        aria-pressed={paymentMethod === option}
                        className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                          paymentMethod === option
                            ? 'border-[#D9A73E] bg-[#D9A73E]/15 text-[#F5F4F0]'
                            : 'border-white/10 bg-[#17171B] text-[#A1A09A] hover:text-[#F5F4F0]'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cart-notes"
                    className="block text-xs text-[#A1A09A]"
                  >
                    Observações do pedido (opcional)
                  </label>
                  <input
                    id="cart-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex: Entregar após as 14h"
                    className="mt-1 w-full min-h-[40px] rounded-lg border border-white/10 bg-[#17171B] px-3 py-2 text-sm text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
                  />
                </div>

                {/* Live WhatsApp Message Preview Disclosure */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowMessagePreview((p) => !p)}
                    aria-expanded={showMessagePreview}
                    className="text-xs font-medium text-[#D9A73E] hover:underline"
                  >
                    {showMessagePreview
                      ? 'Ocultar prévia da mensagem WhatsApp'
                      : 'Ver prévia da mensagem que irá para o WhatsApp'}
                  </button>
                  {showMessagePreview && (
                    <pre className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-[#0B0B0D] p-3.5 font-mono text-[11px] leading-relaxed text-[#C9C7C1]">
                      {previewMessage}
                    </pre>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Checkout Footer */}
        {!completedOrder && items.length > 0 && (
          <div className="border-t border-white/[0.08] bg-[#0F0F12] px-6 py-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-[#A1A09A]">
                Total ({totalCount} {totalCount === 1 ? 'peça' : 'peças'})
              </span>
              <span className="font-display text-2xl font-bold tabular-nums text-[#F5F4F0]">
                {formatCurrencyBRL(subtotal)}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#8E8C86]">
              Endereço e resumo incluídos automaticamente na mensagem do
              WhatsApp.
            </p>
            <a
              href={liveWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleFinalizeOrder}
              className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#25D366] px-5 py-3 text-sm font-semibold text-[#0B0B0D] transition-opacity hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Finalizar e Abrir WhatsApp</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
