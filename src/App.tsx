import { useCallback, useEffect, useMemo, useState } from 'react';
import { AboutLocationSection } from './components/AboutLocationSection';
import { CartDrawer } from './components/CartDrawer';
import { CatalogSection } from './components/CatalogSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomePage } from './components/HomePage';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OrdersPage } from './components/OrdersPage';
import { ProductDetailModal } from './components/ProductDetailModal';
import { useLocalStore } from './hooks/useLocalStore';
import type { AppTab, LocalOrder, Product } from './types/store';
import { calculateCartCount } from './utils/catalogLogic';

const HASH_TO_TAB: Record<string, AppTab> = {
  '#inicio': 'home',
  '#catalogo': 'catalogo',
  '#sobre': 'sobre',
  '#pedidos': 'pedidos',
};

const TAB_TO_HASH: Record<AppTab, string> = {
  home: '#inicio',
  catalogo: '#catalogo',
  sobre: '#sobre',
  pedidos: '#pedidos',
};

function readTabFromHash(): AppTab {
  if (typeof window === 'undefined') return 'home';
  return HASH_TO_TAB[window.location.hash.toLowerCase()] ?? 'home';
}

export default function App() {
  const {
    products,
    categories,
    cart,
    orders,
    savedAddress,
    storeWhatsapp,
    addToCart,
    updateCartItemQuantity,
    removeFromCart,
    clearCart,
    persistAddress,
    recordOrder,
    deleteOrder,
    clearOrderHistory,
  } = useLocalStore();

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [selectedCatalogCategory, setSelectedCatalogCategory] =
    useState<string>('Todos');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null,
  );
  const [cartOpen, setCartOpen] = useState(false);

  const navigateTab = useCallback((tab: AppTab) => {
    setActiveTab(tab);
    const targetHash = TAB_TO_HASH[tab];
    if (typeof window !== 'undefined') {
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, '', targetHash);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleOpenCategoryInCatalog = useCallback(
    (categoryName: string) => {
      setSelectedCatalogCategory(categoryName);
      navigateTab('catalogo');
    },
    [navigateTab],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.hash && window.location.hash.toLowerCase() !== '#inicio') {
      window.history.replaceState(null, '', '#inicio');
    }
    const handleHashChange = () => {
      setActiveTab(readTabFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const selectedProduct: Product | null = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId],
  );

  const cartCount = useMemo(() => calculateCartCount(cart), [cart]);

  const handleQuickOrderComplete = (order: LocalOrder) => {
    recordOrder(order, false);
  };

  const handleCartOrderFinalized = (order: LocalOrder) => {
    recordOrder(order, true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0B0D] text-[#F5F4F0]">
      <Header
        activeTab={activeTab}
        cartCount={cartCount}
        orderCount={orders.length}
        onSelectTab={navigateTab}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activeTab === 'home' && (
          <HomePage
            categories={categories}
            storeWhatsapp={storeWhatsapp}
            onNavigateTab={navigateTab}
            onOpenCategoryInCatalog={handleOpenCategoryInCatalog}
          />
        )}

        {activeTab === 'catalogo' && (
          <CatalogSection
            products={products}
            categories={categories}
            selectedCategory={selectedCatalogCategory}
            onSelectCategory={setSelectedCatalogCategory}
            onSelectProduct={(prod) => setSelectedProductId(prod.id)}
          />
        )}

        {activeTab === 'sobre' && (
          <AboutLocationSection storeWhatsapp={storeWhatsapp} />
        )}

        {activeTab === 'pedidos' && (
          <OrdersPage
            orders={orders}
            onDeleteOrder={deleteOrder}
            onClearHistory={clearOrderHistory}
            onExploreCatalog={() => navigateTab('catalogo')}
          />
        )}
      </main>

      <Footer onSelectTab={navigateTab} />

      <ProductDetailModal
        product={selectedProduct}
        storeWhatsapp={storeWhatsapp}
        savedAddress={savedAddress}
        onClose={() => setSelectedProductId(null)}
        onAddToCart={addToCart}
        onPersistAddress={persistAddress}
        onQuickOrderComplete={handleQuickOrderComplete}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        savedAddress={savedAddress}
        storeWhatsapp={storeWhatsapp}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={updateCartItemQuantity}
        onRemoveItem={removeFromCart}
        onClearCart={clearCart}
        onPersistAddress={persistAddress}
        onOrderFinalized={handleCartOrderFinalized}
        onOpenOrderHistory={() => navigateTab('pedidos')}
      />

      <OfflineIndicator />
    </div>
  );
}
