import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from 'lucide-react';
import { type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import { STORE_CONFIG } from '../data/defaultCatalog';
import type {
  DeliveryAddress,
  DeliveryMethod,
  LocalOrder,
  PaymentMethod,
  Product,
} from '../types/store';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  formatCurrencyBRL,
  generateOrderId,
  getAvailableSizes,
  getDefaultSize,
  getProductImages,
  validateDeliveryAddress,
} from '../utils/catalogLogic';

interface ProductDetailModalProps {
  product: Product | null;
  storeWhatsapp: string;
  savedAddress: DeliveryAddress;
  onClose: () => void;
  onAddToCart: (
    product: Product,
    size: string,
    quantity: number,
  ) => { ok: boolean; reason?: string };
  onPersistAddress: (address: DeliveryAddress) => void;
  onQuickOrderComplete: (order: LocalOrder) => void;
}

const PAYMENT_OPTIONS: PaymentMethod[] = [
  'Pix',
  'Cartão na entrega',
  'Dinheiro',
];

export function ProductDetailModal({
  product,
  storeWhatsapp,
  savedAddress,
  onClose,
  onAddToCart,
  onPersistAddress,
  onQuickOrderComplete,
}: ProductDetailModalProps) {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);
  const [bagFeedback, setBagFeedback] = useState<string | null>(null);

  // Direct WhatsApp Checkout state
  const [includeDeliveryAddress, setIncludeDeliveryAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Pix');
  const [address, setAddress] = useState<DeliveryAddress>(savedAddress);
  const [formErrors, setFormErrors] = useState<
    Partial<Record<keyof DeliveryAddress, string>>
  >({});
  const [pendingOrderId, setPendingOrderId] = useState<string>(() =>
    generateOrderId(),
  );
  const [confirmedOrder, setConfirmedOrder] = useState<LocalOrder | null>(null);
  const [copied, setCopied] = useState(false);
  const submittingRef = useRef(false);

  const images = useMemo(
    () => (product ? getProductImages(product) : []),
    [product],
  );

  const savedAddressRef = useRef(savedAddress);
  savedAddressRef.current = savedAddress;

  const productId = product?.id ?? null;

  useEffect(() => {
    if (!productId || !product) return;
    const first = getDefaultSize(product);
    setSelectedSize(first);
    setQuantity(1);
    setActivePhotoIndex(0);
    setBagFeedback(null);
    setIncludeDeliveryAddress(false);
    setPendingOrderId(generateOrderId());
    setConfirmedOrder(null);
    setFormErrors({});
    setCopied(false);
    setAddress(savedAddressRef.current);
    submittingRef.current = false;
    // Only reset modal session when opening a different product
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  useEffect(() => {
    if (activePhotoIndex >= images.length && images.length > 0) {
      setActivePhotoIndex(0);
    }
  }, [activePhotoIndex, images.length]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (images.length > 1 && e.key === 'ArrowRight') {
        setActivePhotoIndex((i) => (i + 1) % images.length);
      } else if (images.length > 1 && e.key === 'ArrowLeft') {
        setActivePhotoIndex((i) => (i - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, images.length, onClose]);

  const sizes = useMemo(
    () => (product ? getAvailableSizes(product) : []),
    [product],
  );

  const currentPhoto = product
    ? (images[activePhotoIndex] ?? product.image)
    : '';
  const deliveryMethod: DeliveryMethod = includeDeliveryAddress
    ? 'entrega'
    : 'retirada';

  const liveDirectOrder = useMemo(() => {
    if (!product || !selectedSize) return null;
    const item = {
      productId: product.id,
      sku: product.sku,
      name: product.name,
      category: product.category,
      image: currentPhoto,
      size: selectedSize,
      unitPrice: product.price,
      quantity,
    };
    const message = buildWhatsAppOrderMessage({
      orderId: pendingOrderId,
      storeName: STORE_CONFIG.name,
      storeAddress: `${STORE_CONFIG.addressLine} — ${STORE_CONFIG.neighborhood}`,
      items: [item],
      deliveryMethod,
      deliveryAddress: includeDeliveryAddress ? address : null,
      paymentMethod,
    });
    const whatsappUrl = buildWhatsAppUrl(storeWhatsapp, message);
    return { item, message, whatsappUrl };
  }, [
    product,
    selectedSize,
    currentPhoto,
    quantity,
    pendingOrderId,
    deliveryMethod,
    includeDeliveryAddress,
    address,
    paymentMethod,
    storeWhatsapp,
  ]);

  if (!product) return null;

  const lineTotal = product.price * quantity;
  const canOrder = selectedSize !== '';

  const handleAddToBag = () => {
    if (!canOrder) return;
    const res = onAddToCart(product, selectedSize, quantity);
    setBagFeedback(
      res.ok
        ? `Adicionado à sacola: ${quantity}x Tam. ${selectedSize}`
        : (res.reason ?? 'Não foi possível adicionar.'),
    );
  };

  const handleDirectWhatsAppClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!canOrder || !liveDirectOrder || submittingRef.current) {
      e.preventDefault();
      return;
    }

    if (includeDeliveryAddress) {
      const validation = validateDeliveryAddress('entrega', address);
      if (!validation.valid) {
        e.preventDefault();
        setFormErrors(validation.errors);
        return;
      }
      setFormErrors({});
    }

    submittingRef.current = true;
    const addressSnapshot = includeDeliveryAddress ? { ...address } : null;

    const newOrder: LocalOrder = {
      id: pendingOrderId,
      createdAt: new Date().toISOString(),
      items: [liveDirectOrder.item],
      totalAmount: lineTotal,
      deliveryMethod,
      deliveryAddress: addressSnapshot,
      paymentMethod,
      notes: '',
      whatsappMessage: liveDirectOrder.message,
      whatsappUrl: liveDirectOrder.whatsappUrl,
    };

    // Keep the <a> mounted during click dispatch so the browser reliably opens WhatsApp
    window.setTimeout(() => {
      if (addressSnapshot) {
        onPersistAddress(addressSnapshot);
      }
      onQuickOrderComplete(newOrder);
      setConfirmedOrder(newOrder);
      setPendingOrderId(generateOrderId());
      submittingRef.current = false;
    }, 0);
  };

  const handleCopyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be blocked in restricted contexts
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/10 bg-[#121215] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar detalhes do produto"
          className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#0B0B0D]/80 text-[#F5F4F0] transition-colors hover:border-[#D9A73E] hover:text-[#D9A73E]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Studio Product Gallery */}
          <div className="flex flex-col bg-[#18181D] lg:col-span-6">
            <div className="relative aspect-[4/3] w-full flex-1 lg:aspect-auto lg:min-h-[380px]">
              <img
                src={currentPhoto}
                alt={`${product.name} — foto ${activePhotoIndex + 1} de ${Math.max(1, images.length)}`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePhotoIndex(
                        (i) => (i - 1 + images.length) % images.length,
                      )
                    }
                    aria-label="Foto anterior"
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg border border-white/15 bg-[#0B0B0D]/80 text-[#F5F4F0] backdrop-blur-sm transition-colors hover:border-[#D9A73E] hover:text-[#D9A73E]"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePhotoIndex((i) => (i + 1) % images.length)
                    }
                    aria-label="Próxima foto"
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg border border-white/15 bg-[#0B0B0D]/80 text-[#F5F4F0] backdrop-blur-sm transition-colors hover:border-[#D9A73E] hover:text-[#D9A73E]"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <span
                    aria-live="polite"
                    className="absolute bottom-3 right-3 rounded-md bg-[#0B0B0D]/80 px-2.5 py-1 font-mono text-xs tabular-nums text-[#F5F4F0] backdrop-blur-sm"
                  >
                    {activePhotoIndex + 1} / {images.length}
                  </span>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div
                aria-label="Miniaturas das fotos do produto"
                className="flex gap-2 overflow-x-auto border-t border-white/[0.08] bg-[#121215] p-3"
              >
                {images.map((src, idx) => {
                  const isActive = idx === activePhotoIndex;
                  return (
                    <button
                      key={`${product.id}-thumb-${idx}`}
                      type="button"
                      onClick={() => setActivePhotoIndex(idx)}
                      aria-label={`Ver foto ${idx + 1} de ${product.name}`}
                      aria-pressed={isActive}
                      className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                        isActive
                          ? 'border-[#D9A73E] opacity-100'
                          : 'border-white/10 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={src}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#A1A09A]">
                <span>{product.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{product.sku}</span>
              </div>

              <h2
                id="product-modal-title"
                className="mt-2 pr-10 font-display text-2xl font-bold leading-tight text-[#F5F4F0]"
              >
                {product.name}
              </h2>

              <div className="mt-3 flex items-baseline gap-3">
                <span className="font-display text-2xl font-bold tabular-nums text-[#D9A73E]">
                  {formatCurrencyBRL(product.price)}
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#B5B3AD]">
                {product.description}
              </p>

              {confirmedOrder ? (
                <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Pedido {confirmedOrder.id} registrado</span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#D6D4CE]">
                    Caso o WhatsApp não tenha aberto automaticamente, toque no
                    botão abaixo ou copie a mensagem pronta.
                  </p>

                  <pre className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg bg-[#0B0B0D] p-3 font-mono text-[11px] leading-relaxed text-[#D6D4CE]">
                    {confirmedOrder.whatsappMessage}
                  </pre>

                  <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                    <a
                      href={confirmedOrder.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-[#0B0B0D] transition-opacity hover:opacity-90"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Abrir WhatsApp novamente</span>
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyMessage(confirmedOrder.whatsappMessage)
                      }
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 px-4 py-2.5 text-xs font-medium text-[#F5F4F0] hover:bg-white/5"
                    >
                      {copied ? (
                        <>
                          <Check className="h-4 w-4 text-emerald-400" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>Copiar texto</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Size selector */}
                  <div className="mt-6">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#F5F4F0]">
                        Selecione o tamanho
                      </span>
                      {selectedSize && (
                        <span className="text-[#A1A09A]">
                          Selecionado:{' '}
                          <strong className="text-[#F5F4F0]">
                            {selectedSize}
                          </strong>
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 grid grid-cols-4 gap-2">
                      {sizes.map((size) => {
                        const isSelected = selectedSize === size;

                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() => {
                              setSelectedSize(size);
                              setBagFeedback(null);
                            }}
                            aria-pressed={isSelected}
                            className={`flex min-h-[44px] items-center justify-center rounded-lg border px-2 py-2 text-center text-sm font-semibold transition-colors ${
                              isSelected
                                ? 'border-[#D9A73E] bg-[#D9A73E]/15 text-[#F5F4F0]'
                                : 'border-white/10 bg-[#18181D] text-[#D6D4CE] hover:border-white/25'
                            }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quantity & Line Total */}
                  <div className="mt-5 flex items-center justify-between border-y border-white/[0.08] py-4">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium text-[#A1A09A]">
                        Quantidade
                      </span>
                      <div className="inline-flex items-center rounded-lg border border-white/10 bg-[#18181D]">
                        <button
                          type="button"
                          disabled={!canOrder || quantity <= 1}
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          aria-label="Diminuir quantidade"
                          className="flex h-10 w-10 items-center justify-center text-[#F5F4F0] disabled:opacity-35"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span
                          className="w-9 text-center font-mono text-sm font-semibold tabular-nums"
                          aria-live="polite"
                        >
                          {canOrder ? quantity : 0}
                        </span>
                        <button
                          type="button"
                          disabled={!canOrder}
                          onClick={() => setQuantity((q) => q + 1)}
                          aria-label="Aumentar quantidade"
                          className="flex h-10 w-10 items-center justify-center text-[#F5F4F0] disabled:opacity-35"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-[#8E8C86]">Total</p>
                      <p className="font-display text-lg font-bold tabular-nums text-[#F5F4F0]">
                        {formatCurrencyBRL(canOrder ? lineTotal : 0)}
                      </p>
                    </div>
                  </div>

                  {/* Optional Delivery Address Toggle for Direct WhatsApp */}
                  {canOrder && (
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => {
                          setIncludeDeliveryAddress((prev) => !prev);
                          setFormErrors({});
                        }}
                        aria-expanded={includeDeliveryAddress}
                        className="text-xs font-medium text-[#D9A73E] hover:underline"
                      >
                        {includeDeliveryAddress
                          ? '− Remover endereço de entrega (retirar na loja)'
                          : '+ Informar endereço para entrega no pedido'}
                      </button>

                      {includeDeliveryAddress && (
                        <div className="mt-3 space-y-3 rounded-xl border border-white/10 bg-[#18181D] p-4">
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                              <label
                                htmlFor="quick-name"
                                className="block text-[11px] text-[#A1A09A]"
                              >
                                Seu nome (opcional)
                              </label>
                              <input
                                id="quick-name"
                                type="text"
                                value={address.customerName}
                                onChange={(e) =>
                                  setAddress({
                                    ...address,
                                    customerName: e.target.value,
                                  })
                                }
                                placeholder="Ex: João Pedro"
                                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3 py-2 text-xs text-[#F5F4F0] placeholder:text-[#666560]"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="quick-street"
                                className="block text-[11px] text-[#A1A09A]"
                              >
                                Rua / Avenida *
                              </label>
                              <input
                                id="quick-street"
                                type="text"
                                value={address.street}
                                onChange={(e) => {
                                  setAddress({
                                    ...address,
                                    street: e.target.value,
                                  });
                                  if (formErrors.street) {
                                    setFormErrors((prev) => ({
                                      ...prev,
                                      street: undefined,
                                    }));
                                  }
                                }}
                                placeholder="Ex: Av. Barão do Rio Branco"
                                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3 py-2 text-xs text-[#F5F4F0] placeholder:text-[#666560]"
                              />
                              {formErrors.street && (
                                <p className="mt-1 text-[11px] text-rose-400">
                                  {formErrors.street}
                                </p>
                              )}
                            </div>
                            <div>
                              <label
                                htmlFor="quick-number"
                                className="block text-[11px] text-[#A1A09A]"
                              >
                                Número *
                              </label>
                              <input
                                id="quick-number"
                                type="text"
                                value={address.number}
                                onChange={(e) => {
                                  setAddress({
                                    ...address,
                                    number: e.target.value,
                                  });
                                  if (formErrors.number) {
                                    setFormErrors((prev) => ({
                                      ...prev,
                                      number: undefined,
                                    }));
                                  }
                                }}
                                placeholder="Ex: 1921"
                                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3 py-2 text-xs text-[#F5F4F0] placeholder:text-[#666560]"
                              />
                              {formErrors.number && (
                                <p className="mt-1 text-[11px] text-rose-400">
                                  {formErrors.number}
                                </p>
                              )}
                            </div>
                            <div>
                              <label
                                htmlFor="quick-neighborhood"
                                className="block text-[11px] text-[#A1A09A]"
                              >
                                Bairro *
                              </label>
                              <input
                                id="quick-neighborhood"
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
                                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3 py-2 text-xs text-[#F5F4F0] placeholder:text-[#666560]"
                              />
                              {formErrors.neighborhood && (
                                <p className="mt-1 text-[11px] text-rose-400">
                                  {formErrors.neighborhood}
                                </p>
                              )}
                            </div>
                            <div>
                              <label
                                htmlFor="quick-ref"
                                className="block text-[11px] text-[#A1A09A]"
                              >
                                Ponto de referência
                              </label>
                              <input
                                id="quick-ref"
                                type="text"
                                value={address.reference}
                                onChange={(e) =>
                                  setAddress({
                                    ...address,
                                    reference: e.target.value,
                                  })
                                }
                                placeholder="Ex: Próximo ao Posto Smart"
                                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3 py-2 text-xs text-[#F5F4F0] placeholder:text-[#666560]"
                              />
                            </div>
                          </div>

                          <div>
                            <span className="block text-[11px] text-[#A1A09A]">
                              Pagamento preferido
                            </span>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {PAYMENT_OPTIONS.map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => setPaymentMethod(opt)}
                                  className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                                    paymentMethod === opt
                                      ? 'border-[#D9A73E] bg-[#D9A73E]/15 text-[#F5F4F0]'
                                      : 'border-white/10 text-[#A1A09A]'
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Primary Action Buttons */}
                  <div className="mt-5 flex flex-col gap-3">
                    <button
                      type="button"
                      disabled={!canOrder}
                      onClick={handleAddToBag}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#D9A73E] px-5 py-3 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#E7B952] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                      <span>Adicionar à Sacola</span>
                    </button>

                    {canOrder && liveDirectOrder ? (
                      <a
                        href={liveDirectOrder.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={handleDirectWhatsAppClick}
                        className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#25D366] px-5 py-3 text-sm font-semibold text-[#0B0B0D] transition-opacity hover:opacity-90"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Pedir agora pelo WhatsApp</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="inline-flex min-h-[46px] w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-[#666560]"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Pedir agora pelo WhatsApp</span>
                      </button>
                    )}

                    {bagFeedback && (
                      <p
                        role="status"
                        className="text-center text-xs font-medium text-emerald-400"
                      >
                        {bagFeedback}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
