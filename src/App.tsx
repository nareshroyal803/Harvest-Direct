import { APIProvider } from '@vis.gl/react-google-maps';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import {
  EMPTY_CUSTOMER_PROFILE,
  EMPTY_SELLER_ACCOUNT,
  PRODUCTS,
  readCart,
  writeCart,
} from './data/harvestData';
import { auth, googleProvider, testFirestoreConnection } from './firebase';
import { AccountPage } from './pages/AccountPage';
import { CartOrderPage } from './pages/CartOrderPage';
import { HomePage } from './pages/HomePage';
import { MarketplacePage } from './pages/MarketplacePage';
import { OurFarmersPage } from './pages/OurFarmersPage';
import {
  assignOrderToDriver,
  checkDriverProfile,
  checkIsAdminUser,
  createDirectOrder,
  createDriverMember,
  deleteDriverMember,
  deleteStoreProduct,
  driverClaimOrder,
  driverMarkDelivered,
  fetchCustomerProfile,
  fetchDriverMembers,
  fetchStorePaymentAccount,
  fetchStoreProducts,
  saveCustomerProfile,
  saveStorePaymentAccount,
  saveStoreProduct,
  seedDefaultStoreProducts,
  subscribeToOrders,
  updateDriverMember,
  updateOrderDriverLocation,
  updateOrderStatus,
} from './services/harvestFirestore';
import type {
  CartItem,
  ConfirmedOrder,
  CustomerProfile,
  DriverMember,
  OrderStatus,
  PageRoute,
  Product,
  SellerAccountDetails,
} from './types';

const PAGE_TITLES: Record<PageRoute, string> = {
  home: 'Home — HarvestDirect',
  marketplace: 'Marketplace — HarvestDirect',
  farmers: 'Our Farmers — HarvestDirect',
  account: 'Portals & Account — HarvestDirect',
  cart: 'Cart & Direct Order — HarvestDirect',
};

function parseRouteFromHash(): PageRoute {
  const hash = window.location.hash.replace(/^#/, '').toLowerCase();
  if (
    hash === 'marketplace' ||
    hash === 'farmers' ||
    hash === 'account' ||
    hash === 'cart' ||
    hash === 'home'
  ) {
    return hash;
  }
  return 'home';
}

export default function App() {
  const [activePage, setActivePage] = useState<PageRoute>(parseRouteFromHash);
  const [cart, setCart] = useState<CartItem[]>(readCart);
  const [marketplaceSearch, setMarketplaceSearch] = useState('');

  // Firebase Auth & Role State
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [driverProfile, setDriverProfile] = useState<DriverMember | null>(null);

  // Cloud Firestore State
  const [sellerAccount, setSellerAccount] = useState<SellerAccountDetails>(EMPTY_SELLER_ACCOUNT);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile>(EMPTY_CUSTOMER_PROFILE);
  const [orders, setOrders] = useState<ConfirmedOrder[]>([]);
  const [drivers, setDrivers] = useState<DriverMember[]>([]);
  const [cloudProducts, setCloudProducts] = useState<Product[]>([]);
  const [asyncError, setAsyncError] = useState<Error | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    writeCart(cart);
  }, [cart]);

  useEffect(() => {
    document.title = PAGE_TITLES[activePage];
  }, [activePage]);

  useEffect(() => {
    function handleHashChange() {
      setActivePage(parseRouteFromHash());
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Boot connection test + initial public storefront reads
  useEffect(() => {
    void testFirestoreConnection();

    let cancelled = false;
    async function loadStorefront() {
      try {
        const [accountDoc, productList] = await Promise.all([
          fetchStorePaymentAccount(),
          fetchStoreProducts(),
        ]);
        if (cancelled) return;
        if (accountDoc) setSellerAccount(accountDoc);
        setCloudProducts(productList);
      } catch (err) {
        if (!cancelled) {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    }
    void loadStorefront();
    return () => {
      cancelled = true;
    };
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async currentUser => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const [adminFlag, driverDoc, profile] = await Promise.all([
            checkIsAdminUser(currentUser),
            checkDriverProfile(currentUser),
            fetchCustomerProfile(currentUser.uid),
          ]);
          setIsAdmin(adminFlag);
          setDriverProfile(driverDoc);
          setCustomerProfile(profile ?? EMPTY_CUSTOMER_PROFILE);
          if (adminFlag) {
            const driverList = await fetchDriverMembers();
            setDrivers(driverList);
          } else {
            setDrivers([]);
          }
        } catch (err) {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        }
      } else {
        setIsAdmin(false);
        setDriverProfile(null);
        setCustomerProfile(EMPTY_CUSTOMER_PROFILE);
        setDrivers([]);
        setOrders([]);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Real-time orders listener gated on authReady & user
  const uid = user?.uid ?? '';
  const orderSubscriptionRole: 'admin' | 'driver' | 'customer' = isAdmin
    ? 'admin'
    : driverProfile
      ? 'driver'
      : 'customer';

  useEffect(() => {
    if (!authReady || !uid) return;
    const unsubscribe = subscribeToOrders(
      orderSubscriptionRole,
      uid,
      liveOrders => setOrders(liveOrders),
      err => setAsyncError(err),
    );
    return unsubscribe;
  }, [authReady, uid, orderSubscriptionRole]);

  const handleSignIn = useCallback(async (): Promise<User | null> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch {
      return null;
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  const navigate = useCallback((page: PageRoute) => {
    if (page === 'marketplace') {
      setMarketplaceSearch('');
    }
    setActivePage(page);
    if (window.location.hash !== `#${page}`) {
      window.location.hash = page;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleShopFarmer = useCallback((farmKeyword: string) => {
    setMarketplaceSearch(farmKeyword);
    setActivePage('marketplace');
    if (window.location.hash !== '#marketplace') {
      window.location.hash = 'marketplace';
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAddToCart = useCallback((product: Product, qty = 1) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.id === product.id ? { ...item, qty: item.qty + qty } : item,
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          farm: product.farm,
          price: product.price,
          unit: product.unit,
          qty,
          image: product.image,
        },
      ];
    });
  }, []);

  const handleUpdateQty = useCallback((id: string, delta: number) => {
    setCart(prev =>
      prev
        .map(item => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter(item => item.qty > 0),
    );
  }, []);

  const handleRemoveItem = useCallback((id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const handleSaveSellerAccount = useCallback(
    async (details: SellerAccountDetails) => {
      if (!user) throw new Error('Sign in required to save seller account details.');
      await saveStorePaymentAccount(user.uid, details);
      const refreshed = await fetchStorePaymentAccount();
      if (refreshed) setSellerAccount(refreshed);
    },
    [user],
  );

  const handleSaveCustomerProfile = useCallback(
    async (profile: CustomerProfile) => {
      if (!user) throw new Error('Sign in required to save customer profile.');
      await saveCustomerProfile(user.uid, profile);
      setCustomerProfile(profile);
    },
    [user],
  );

  const handlePlaceOrder = useCallback(
    async (orderInput: Omit<ConfirmedOrder, 'id' | 'placedAt' | 'status'>) => {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Sign in with Google to place a direct order.');
      }
      return createDirectOrder(currentUser.uid, orderInput);
    },
    [],
  );

  const handleUpdateOrderStatus = useCallback(
    async (orderDocId: string, status: OrderStatus) => {
      await updateOrderStatus(orderDocId, status);
    },
    [],
  );

  const handleAssignDriver = useCallback(
    async (orderDocId: string, driverUid: string, driverName: string) => {
      await assignOrderToDriver(orderDocId, driverUid, driverName);
    },
    [],
  );

  const handleDriverClaimOrder = useCallback(
    async (orderDocId: string, driverUid: string, driverName: string) => {
      await driverClaimOrder(orderDocId, driverUid, driverName);
    },
    [],
  );

  const handleDriverMarkDelivered = useCallback(
    async (orderDocId: string, deliveryNote: string) => {
      await driverMarkDelivered(orderDocId, deliveryNote);
    },
    [],
  );

  const handleUpdateDriverLocation = useCallback(
    async (orderDocId: string, lat: number, lng: number) => {
      await updateOrderDriverLocation(orderDocId, lat, lng);
    },
    [],
  );

  const handleAddDriver = useCallback(async (driver: DriverMember) => {
    await createDriverMember(driver);
    const fresh = await fetchDriverMembers();
    setDrivers(fresh);
  }, []);

  const handleToggleDriverActive = useCallback(async (driver: DriverMember) => {
    await updateDriverMember({ ...driver, active: !driver.active });
    const fresh = await fetchDriverMembers();
    setDrivers(fresh);
  }, []);

  const handleDeleteDriver = useCallback(async (driverUid: string) => {
    await deleteDriverMember(driverUid);
    const fresh = await fetchDriverMembers();
    setDrivers(fresh);
  }, []);

  const handleSeedCatalog = useCallback(async () => {
    await seedDefaultStoreProducts();
    const fresh = await fetchStoreProducts();
    setCloudProducts(fresh);
  }, []);

  const handleSaveProduct = useCallback(async (product: Product) => {
    await saveStoreProduct(product);
    const fresh = await fetchStoreProducts();
    setCloudProducts(fresh);
  }, []);

  const handleDeleteProduct = useCallback(async (productId: string) => {
    await deleteStoreProduct(productId);
    const fresh = await fetchStoreProducts();
    setCloudProducts(fresh);
  }, []);

  const usingDefaultCatalog = cloudProducts.length === 0;
  const activeProducts = usingDefaultCatalog ? PRODUCTS : cloudProducts;
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  const appShell = (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar activePage={activePage} cartCount={cartCount} onNavigate={navigate} />

      {activePage === 'home' && (
        <HomePage onAddToCart={handleAddToCart} onNavigate={navigate} />
      )}

      {activePage === 'marketplace' && (
        <MarketplacePage
          products={activeProducts}
          onAddToCart={handleAddToCart}
          searchQuery={marketplaceSearch}
          onSearchQueryChange={setMarketplaceSearch}
        />
      )}

      {activePage === 'farmers' && <OurFarmersPage onShopFarmer={handleShopFarmer} />}

      {activePage === 'account' && (
        <AccountPage
          user={user}
          authReady={authReady}
          isAdmin={isAdmin}
          driverProfile={driverProfile}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          sellerAccount={sellerAccount}
          onSaveSellerAccount={handleSaveSellerAccount}
          customerProfile={customerProfile}
          onSaveCustomerProfile={handleSaveCustomerProfile}
          orders={orders}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onAssignDriver={handleAssignDriver}
          onDriverClaimOrder={handleDriverClaimOrder}
          onDriverMarkDelivered={handleDriverMarkDelivered}
          onUpdateDriverLocation={handleUpdateDriverLocation}
          drivers={drivers}
          onAddDriver={handleAddDriver}
          onToggleDriverActive={handleToggleDriverActive}
          onDeleteDriver={handleDeleteDriver}
          storeProducts={activeProducts}
          usingDefaultCatalog={usingDefaultCatalog}
          onSeedCatalog={handleSeedCatalog}
          onSaveProduct={handleSaveProduct}
          onDeleteProduct={handleDeleteProduct}
          onNavigate={navigate}
        />
      )}

      {activePage === 'cart' && (
        <CartOrderPage
          user={user}
          isAdmin={isAdmin}
          onSignIn={handleSignIn}
          cart={cart}
          sellerAccount={sellerAccount}
          customerProfile={customerProfile}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onPlaceOrder={handlePlaceOrder}
          onNavigate={navigate}
        />
      )}

      <Footer onNavigate={navigate} />
    </div>
  );

  if (!mapsApiKey) {
    return appShell;
  }

  return (
    <APIProvider apiKey={mapsApiKey} libraries={['marker']} language="en" region="IN">
      {appShell}
    </APIProvider>
  );
}
