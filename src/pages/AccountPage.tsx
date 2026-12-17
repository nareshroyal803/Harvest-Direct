import type { User } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import { DeliveryFleetMap, DeliveryTrackerMap } from '../components/DeliveryTrackerMap';
import { EMPTY_SELLER_ACCOUNT, hasConfiguredSellerAccount } from '../data/harvestData';
import { OWNER_EMAIL } from '../services/harvestFirestore';
import type {
  ConfirmedOrder,
  CustomerProfile,
  DriverMember,
  OrderStatus,
  PageRoute,
  Product,
  SellerAccountDetails,
} from '../types';

interface AccountPageProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  driverProfile: DriverMember | null;
  onSignIn: () => Promise<User | null>;
  onSignOut: () => Promise<void>;
  sellerAccount: SellerAccountDetails;
  onSaveSellerAccount: (details: SellerAccountDetails) => Promise<void>;
  customerProfile: CustomerProfile;
  onSaveCustomerProfile: (profile: CustomerProfile) => Promise<void>;
  orders: ConfirmedOrder[];
  onUpdateOrderStatus: (orderDocId: string, status: OrderStatus) => Promise<void>;
  onAssignDriver: (orderDocId: string, driverUid: string, driverName: string) => Promise<void>;
  onDriverClaimOrder: (orderDocId: string, driverUid: string, driverName: string) => Promise<void>;
  onDriverMarkDelivered: (orderDocId: string, deliveryNote: string) => Promise<void>;
  onUpdateDriverLocation: (orderDocId: string, lat: number, lng: number) => Promise<void>;
  drivers: DriverMember[];
  onAddDriver: (driver: DriverMember) => Promise<void>;
  onToggleDriverActive: (driver: DriverMember) => Promise<void>;
  onDeleteDriver: (uid: string) => Promise<void>;
  storeProducts: Product[];
  usingDefaultCatalog: boolean;
  onSeedCatalog: () => Promise<void>;
  onSaveProduct: (product: Product) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onNavigate: (page: PageRoute) => void;
}

type PortalTab = 'customer' | 'store' | 'delivery' | 'owner';

const ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Harvested',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const CATEGORIES: Product['category'][] = ['Vegetables', 'Fruits', 'Grains & Dairy'];

export function AccountPage({
  user,
  authReady,
  isAdmin,
  driverProfile,
  onSignIn,
  onSignOut,
  sellerAccount,
  onSaveSellerAccount,
  customerProfile,
  onSaveCustomerProfile,
  orders,
  onUpdateOrderStatus,
  onAssignDriver,
  onDriverClaimOrder,
  onDriverMarkDelivered,
  onUpdateDriverLocation,
  drivers,
  onAddDriver,
  onToggleDriverActive,
  onDeleteDriver,
  storeProducts,
  usingDefaultCatalog,
  onSeedCatalog,
  onSaveProduct,
  onDeleteProduct,
  onNavigate,
}: AccountPageProps) {
  const [activeTab, setActiveTab] = useState<PortalTab>(() => {
    if (isAdmin) return 'owner';
    if (driverProfile) return 'delivery';
    return 'customer';
  });
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [copiedUid, setCopiedUid] = useState(false);

  // Owner payment account draft
  const [merchantDraft, setMerchantDraft] = useState<SellerAccountDetails>(sellerAccount);
  const [merchantError, setMerchantError] = useState('');
  const [merchantSaved, setMerchantSaved] = useState(false);

  // Customer profile draft
  const [profileDraft, setProfileDraft] = useState<CustomerProfile>(customerProfile);
  const [profileError, setProfileError] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);

  // Store new product draft
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState<Product['category']>('Vegetables');
  const [newProdFarm, setNewProdFarm] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdUnit, setNewProdUnit] = useState('kg');
  const [newProdImage, setNewProdImage] = useState('');

  // Store add driver draft
  const [newDriverUid, setNewDriverUid] = useState('');
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverPhone, setNewDriverPhone] = useState('');
  const [newDriverVehicle, setNewDriverVehicle] = useState('');

  // Delivery boy note & live GPS state
  const [deliveryNotes, setDeliveryNotes] = useState<Record<string, string>>({});
  const [sharingOrderDocId, setSharingOrderDocId] = useState<string | null>(null);
  const [gpsError, setGpsError] = useState('');
  const [customerMapToggles, setCustomerMapToggles] = useState<Record<string, boolean>>({});
  const [storeExpandedMapId, setStoreExpandedMapId] = useState<string | null>(null);
  const [selectedFleetOrderId, setSelectedFleetOrderId] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const geoWatchIdRef = useRef<number | null>(null);
  const lastGpsPushMsRef = useRef<number>(0);

  useEffect(() => {
    setMerchantDraft(sellerAccount);
  }, [sellerAccount]);

  useEffect(() => {
    setProfileDraft(customerProfile);
  }, [customerProfile]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      if (geoWatchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(geoWatchIdRef.current);
      }
    };
  }, []);

  function stopLiveGpsSharing() {
    if (geoWatchIdRef.current !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(geoWatchIdRef.current);
      geoWatchIdRef.current = null;
    }
    setSharingOrderDocId(null);
  }

  function startLiveGpsSharing(orderDocId: string) {
    if (!('geolocation' in navigator)) {
      setGpsError('Browser GPS is unavailable here. Click directly on the map below to set your delivery pin.');
      return;
    }
    stopLiveGpsSharing();
    setGpsError('');
    setSharingOrderDocId(orderDocId);
    lastGpsPushMsRef.current = 0;

    const watchId = navigator.geolocation.watchPosition(
      pos => {
        const now = Date.now();
        if (now - lastGpsPushMsRef.current < 8000 && lastGpsPushMsRef.current !== 0) {
          return;
        }
        lastGpsPushMsRef.current = now;
        void onUpdateDriverLocation(orderDocId, pos.coords.latitude, pos.coords.longitude).catch(
          err => {
            setGpsError(err instanceof Error ? err.message : 'Could not publish GPS update.');
          },
        );
      },
      err => {
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was denied. Enable browser location or click on the map below to update your position.'
            : 'Unable to read GPS signal right now. You can click on the map below to drop your pin.',
        );
        stopLiveGpsSharing();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 },
    );
    geoWatchIdRef.current = watchId;
  }

  function pushSingleGpsPin(orderDocId: string) {
    if (!('geolocation' in navigator)) {
      setGpsError('Browser GPS is unavailable here. Click on the map below to set your location.');
      return;
    }
    setGpsError('');
    navigator.geolocation.getCurrentPosition(
      pos => {
        void onUpdateDriverLocation(orderDocId, pos.coords.latitude, pos.coords.longitude).catch(
          err => {
            setGpsError(err instanceof Error ? err.message : 'Failed to update location.');
          },
        );
      },
      () => {
        setGpsError(
          'Location access denied or timed out. Click directly on the map below to update your location.',
        );
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  function handleCopyUid() {
    if (!user?.uid) return;
    navigator.clipboard?.writeText(user.uid).catch(() => {});
    setCopiedUid(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopiedUid(false), 1800);
  }

  async function handleSaveMerchant(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const cleaned: SellerAccountDetails = {
      businessName: merchantDraft.businessName.trim() || 'HarvestDirect',
      accountHolderName: merchantDraft.accountHolderName.trim(),
      upiId: merchantDraft.upiId.trim(),
      bankName: merchantDraft.bankName.trim(),
      accountNumber: merchantDraft.accountNumber.trim(),
      ifscCode: merchantDraft.ifscCode.trim().toUpperCase(),
      paymentNote: merchantDraft.paymentNote.trim(),
    };

    const hasUpi = Boolean(cleaned.upiId);
    const hasBank = Boolean(cleaned.accountNumber || cleaned.ifscCode || cleaned.bankName);

    if (!cleaned.accountHolderName) {
      setMerchantError('Enter the Account Holder Name shown to customers at checkout.');
      return;
    }
    if (!hasUpi && !hasBank) {
      setMerchantError('Add at least a UPI ID or Bank Account details so customers can pay you.');
      return;
    }
    if (hasBank && (!cleaned.bankName || !cleaned.accountNumber || !cleaned.ifscCode)) {
      setMerchantError('Please complete Bank Name, Account Number, and IFSC Code for bank transfers.');
      return;
    }

    setMerchantError('');
    setBusyAction('save-merchant');
    try {
      await onSaveSellerAccount(cleaned);
      setMerchantSaved(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setMerchantSaved(false), 2500);
    } catch (err) {
      setMerchantError(err instanceof Error ? err.message : 'Could not save account details.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSaveProfile(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (
      !profileDraft.name.trim() ||
      profileDraft.phone.trim().length < 5 ||
      profileDraft.address.trim().length < 5
    ) {
      setProfileError('Enter your name, a valid phone number, and your full delivery address.');
      return;
    }
    setProfileError('');
    setBusyAction('save-profile');
    try {
      await onSaveCustomerProfile({
        name: profileDraft.name.trim(),
        phone: profileDraft.phone.trim(),
        address: profileDraft.address.trim(),
      });
      setProfileSaved(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setProfileSaved(false), 2500);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleAddProduct(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const numericPrice = Number(newProdPrice);
    if (
      !newProdName.trim() ||
      !newProdFarm.trim() ||
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0
    ) {
      setActionError('Enter a valid product name, farm name, and positive price.');
      return;
    }
    setActionError('');
    setBusyAction('add-product');
    try {
      const slug =
        newProdName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') +
        '-' +
        Date.now().toString().slice(-4);

      await onSaveProduct({
        id: slug,
        name: newProdName.trim(),
        category: newProdCategory,
        farm: newProdFarm.trim(),
        price: numericPrice,
        unit: newProdUnit.trim() || 'kg',
        badge: 'Harvested Today',
        image:
          newProdImage.trim() ||
          'https://lh3.googleusercontent.com/aida/ALJJyrBTO1_bz6BH5C1qK_T1bZHR1Q1JlJTrKIeOSXtcTn0MRdsIjLYx8dJm6mOdpA0yFkOrKEuwuvwbbKg6qTLlOsWR7jh2RcarjlXunxOoWGhCbTUqVqkJG17gD7uaNNQ_ONcGW7rx_VKLNE47-sehQbAHgKaQg-KlGQhLpiZ5ih0fyU9yq5NwbPeNyuLzFS1XEVVIUQD6zw44tvTrMv3RslRt_uFKU0f4-2HKbZEjNBO_hEtmH12B2V4',
        inStock: true,
      });
      setNewProdName('');
      setNewProdFarm('');
      setNewProdPrice('');
      setNewProdImage('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to add product.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleAddDriverSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (!newDriverUid.trim() || !newDriverName.trim() || newDriverPhone.trim().length < 5) {
      setActionError('Enter the delivery partner User ID, full name, and phone number.');
      return;
    }
    setActionError('');
    setBusyAction('add-driver');
    try {
      await onAddDriver({
        uid: newDriverUid.trim(),
        name: newDriverName.trim(),
        phone: newDriverPhone.trim(),
        vehicle: newDriverVehicle.trim() || 'Two-Wheeler',
        active: true,
      });
      setNewDriverUid('');
      setNewDriverName('');
      setNewDriverPhone('');
      setNewDriverVehicle('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to register delivery partner.');
    } finally {
      setBusyAction(null);
    }
  }

  const isMerchantConfigured = hasConfiguredSellerAccount(merchantDraft);
  const canDeliver = isAdmin || Boolean(driverProfile?.active);

  const myOrders = user ? orders.filter(o => o.customerUid === user.uid) : [];
  const pickupQueue = orders.filter(
    o =>
      o.status === 'Harvested' &&
      (!o.assignedDriverUid || o.assignedDriverUid === user?.uid || isAdmin),
  );
  const allOutForDelivery = orders.filter(o => o.status === 'Out for Delivery');
  const activeDeliveries = allOutForDelivery.filter(
    o => isAdmin || o.assignedDriverUid === user?.uid,
  );
  const completedDeliveries = orders.filter(
    o =>
      o.status === 'Delivered' &&
      (isAdmin || o.assignedDriverUid === user?.uid),
  );

  const totalRevenue = orders
    .filter(o => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.total, 0);
  const totalFarmerPayout = orders
    .filter(o => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.farmerPayout, 0);

  const roleBadgeLabel = isAdmin
    ? 'Owner / Client & Store Access'
    : driverProfile
      ? 'Delivery Partner'
      : 'Customer Account';

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Header + Auth Bar */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs max-w-prose">
          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface">
            HarvestDirect Portals
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            One connected platform across Customer, Store, Delivery Partner, and Owner / Client
            workflows.
          </p>
        </div>

        <div className="bg-surface-container-lowest rounded-lg border border-outline-variant px-gutter-md py-3 flex flex-wrap items-center justify-between gap-gutter-md shrink-0">
          {!authReady ? (
            <span className="font-body text-body-sm text-on-surface-variant">
              Checking account session...
            </span>
          ) : user ? (
            <>
              <div className="flex flex-col">
                <span className="font-label text-label-md text-on-surface">
                  {user.displayName || user.email}
                </span>
                <span className="font-body text-body-sm text-primary">
                  {roleBadgeLabel} · {user.email}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="px-gutter-md py-2 rounded-full border border-outline-variant bg-surface text-on-surface font-label text-label-sm hover:bg-surface-container-low transition-colors whitespace-nowrap cursor-pointer"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <div className="flex flex-col">
                <span className="font-label text-label-md text-on-surface">Not signed in</span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Sign in with Google to access your portal
                </span>
              </div>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container transition-colors whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  login
                </span>
                <span>Sign in with Google</span>
              </button>
            </>
          )}
        </div>
      </section>

      {/* Role Portal Tabs */}
      <div
        role="tablist"
        aria-label="Application portals"
        className="inline-flex flex-wrap items-center gap-gutter-xs p-1.5 rounded-lg bg-surface-container-low border border-outline-variant self-start"
      >
        {[
          { key: 'customer' as const, label: 'Customer App', icon: 'person' },
          { key: 'store' as const, label: 'Store App', icon: 'storefront' },
          { key: 'delivery' as const, label: 'Delivery App', icon: 'local_shipping' },
          { key: 'owner' as const, label: 'Owner / Client App', icon: 'account_balance' },
        ].map(tab => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={
                active
                  ? 'inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-DEFAULT bg-surface-container-lowest text-on-surface font-label text-label-md shadow-sm whitespace-nowrap cursor-pointer'
                  : 'inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-DEFAULT text-on-surface-variant hover:text-on-surface font-label text-label-md whitespace-nowrap cursor-pointer'
              }
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {tab.icon}
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {actionError && (
        <div
          role="alert"
          className="p-gutter-md rounded-DEFAULT bg-accent-container text-on-accent-container font-body text-body-sm"
        >
          {actionError}
        </div>
      )}

      {/* PORTAL 1: CUSTOMER APP */}
      {activeTab === 'customer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <section className="lg:col-span-5 bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg shadow-sm">
            {!user ? (
              <div className="flex flex-col gap-gutter-md items-start">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Customer Delivery Profile
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Sign in with Google to save your delivery address and track your direct farm
                  orders across devices.
                </p>
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    login
                  </span>
                  <span>Sign in with Google</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="flex flex-col gap-gutter-md" noValidate>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Customer Delivery Profile
                </h2>

                {profileError && (
                  <div
                    role="alert"
                    className="p-gutter-md rounded-DEFAULT bg-accent-container text-on-accent-container font-body text-body-sm"
                  >
                    {profileError}
                  </div>
                )}

                {profileSaved && (
                  <div
                    role="status"
                    className="p-gutter-md rounded-DEFAULT bg-primary-container text-on-primary-container font-body text-body-sm flex items-center gap-gutter-sm"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      check_circle
                    </span>
                    <span>Saved to your customer account.</span>
                  </div>
                )}

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">Full Name</span>
                  <input
                    type="text"
                    value={profileDraft.name}
                    onChange={ev =>
                      setProfileDraft(prev => ({ ...prev, name: ev.target.value }))
                    }
                    placeholder="e.g., Ananya Sharma"
                    required
                    className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">Phone Number</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={profileDraft.phone}
                    onChange={ev =>
                      setProfileDraft(prev => ({ ...prev, phone: ev.target.value }))
                    }
                    placeholder="e.g., 98450 12345"
                    required
                    className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    Delivery Address
                  </span>
                  <textarea
                    rows={3}
                    value={profileDraft.address}
                    onChange={ev =>
                      setProfileDraft(prev => ({ ...prev, address: ev.target.value }))
                    }
                    placeholder="Flat / House No., Street, Landmark, PIN"
                    required
                    className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                  />
                </label>

                <button
                  type="submit"
                  disabled={busyAction === 'save-profile'}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors cursor-pointer disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    save
                  </span>
                  <span>
                    {busyAction === 'save-profile' ? 'Saving...' : 'Save Delivery Profile'}
                  </span>
                </button>
              </form>
            )}
          </section>

          <section className="lg:col-span-7 flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">My Direct Orders</h2>
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="font-label text-label-md text-primary hover:underline cursor-pointer"
              >
                Shop Produce →
              </button>
            </div>

            {!user ? (
              <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-xl text-center font-body text-body-md text-on-surface-variant">
                Sign in with Google to view orders you have placed.
              </div>
            ) : myOrders.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                <span
                  className="material-symbols-outlined text-headline-lg text-on-surface-variant"
                  aria-hidden="true"
                >
                  receipt_long
                </span>
                <p className="font-body text-body-lg text-on-surface-variant">
                  You have not placed any direct orders yet.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace')}
                  className="px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors cursor-pointer"
                >
                  Browse Marketplace
                </button>
              </div>
            ) : (
              <div className="bg-surface-container-lowest rounded-lg border border-outline-variant divide-y divide-outline-variant">
                {myOrders.map(order => {
                  const orderKey = order.id || order.orderId;
                  const canTrack =
                    order.status === 'Out for Delivery' ||
                    (order.status === 'Delivered' && Boolean(order.hasLiveLocation));
                  const isMapExpanded =
                    customerMapToggles[orderKey] ?? order.status === 'Out for Delivery';
                  return (
                    <div key={orderKey} className="p-gutter-lg flex flex-col gap-gutter-md">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-gutter-sm">
                            <span className="font-mono text-title-md text-primary">
                              {order.orderId}
                            </span>
                            <span className="font-body text-body-sm text-on-surface-variant">
                              · {order.placedAt} · {order.status}
                            </span>
                          </div>
                          <p className="font-body text-body-md text-on-surface">
                            {order.itemsSummary || `${order.itemCount} items`}
                          </p>
                          <p className="font-body text-body-sm text-on-surface-variant">
                            {order.payment}
                            {order.paymentReference ? ` · Ref: ${order.paymentReference}` : ''}
                            {order.assignedDriverName
                              ? ` · Delivery by ${order.assignedDriverName}`
                              : ''}
                            {order.deliveryNote ? ` · Note: ${order.deliveryNote}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <span className="font-mono text-title-lg text-on-surface tabular-nums">
                            ₹{order.total}
                          </span>
                          <div className="flex items-center gap-3">
                            {canTrack && (
                              <button
                                type="button"
                                onClick={() =>
                                  setCustomerMapToggles(prev => ({
                                    ...prev,
                                    [orderKey]: !isMapExpanded,
                                  }))
                                }
                                className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-body-md">
                                  location_on
                                </span>
                                <span>{isMapExpanded ? 'Hide Live Map' : 'Track Live Location'}</span>
                              </button>
                            )}
                            {order.status === 'Confirmed' && order.id && (
                              <button
                                type="button"
                                onClick={() => void onUpdateOrderStatus(order.id!, 'Cancelled')}
                                className="font-label text-label-sm text-error hover:underline cursor-pointer"
                              >
                                Cancel Order
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {canTrack && isMapExpanded && <DeliveryTrackerMap order={order} />}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* PORTAL 2: STORE APP */}
      {activeTab === 'store' && (
        <>
          {!isAdmin ? (
            <section className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-xl max-w-2xl flex flex-col gap-gutter-md items-start">
              <div className="flex items-center gap-gutter-sm text-on-surface">
                <span className="material-symbols-outlined text-headline-md text-primary">
                  lock
                </span>
                <h2 className="font-headline text-headline-md">Store Operations Access</h2>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">
                The Store App (managing produce inventory, packing orders, and assigning delivery
                partners) is restricted to the store owner ({OWNER_EMAIL}) and authorized store
                managers.
              </p>
              {!user && (
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md">login</span>
                  <span>Sign in as Store Owner</span>
                </button>
              )}
            </section>
          ) : (
            <div className="flex flex-col gap-gutter-xl">
              {/* Incoming Orders Queue */}
              <section className="flex flex-col gap-gutter-md">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Incoming Store Orders ({orders.length})
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Mark orders as Harvested so delivery partners can pick them up, or assign a
                    specific delivery boy below.
                  </p>
                </div>

                {orders.length === 0 ? (
                  <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-xl text-center font-body text-body-md text-on-surface-variant">
                    No customer orders have arrived yet. Place an order in Cart &amp; Direct Order
                    to see it appear here live.
                  </div>
                ) : (
                  <div className="bg-surface-container-lowest rounded-lg border border-outline-variant divide-y divide-outline-variant">
                    {orders.map(order => {
                      const orderKey = order.id || order.orderId;
                      const showMap = storeExpandedMapId === orderKey;
                      const canViewMap =
                        order.status === 'Out for Delivery' ||
                        (order.status === 'Delivered' && Boolean(order.hasLiveLocation));
                      return (
                        <div key={orderKey} className="p-gutter-lg flex flex-col gap-gutter-md">
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
                            <div className="flex flex-col gap-1">
                              <div className="flex flex-wrap items-center gap-gutter-sm">
                                <span className="font-mono text-title-md text-primary">
                                  {order.orderId}
                                </span>
                                <span className="font-body text-body-sm text-on-surface-variant">
                                  · {order.placedAt} · {order.payment}
                                  {order.paymentReference ? ` (Ref: ${order.paymentReference})` : ''}
                                </span>
                              </div>
                              <p className="font-body text-body-md text-on-surface">
                                {order.name} · {order.phone}
                              </p>
                              <p className="font-body text-body-sm text-on-surface-variant">
                                {order.address}
                              </p>
                              <p className="font-label text-label-sm text-on-surface">
                                {order.itemsSummary || `${order.itemCount} items`}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-gutter-md shrink-0">
                              <div className="text-right">
                                <div className="font-mono text-title-lg text-on-surface tabular-nums">
                                  ₹{order.total}
                                </div>
                                <div className="font-body text-body-sm text-primary tabular-nums">
                                  ₹{order.farmerPayout} farmer share
                                </div>
                              </div>

                              {order.id && (
                                <div className="flex flex-wrap items-center gap-gutter-sm">
                                  <label className="flex flex-col gap-1">
                                    <span className="font-label text-label-sm text-on-surface-variant">
                                      Status
                                    </span>
                                    <select
                                      value={order.status}
                                      onChange={ev =>
                                        void onUpdateOrderStatus(
                                          order.id!,
                                          ev.target.value as OrderStatus,
                                        )
                                      }
                                      className="rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2 font-label text-label-sm text-on-surface focus:border-primary focus:outline-none"
                                    >
                                      {ORDER_STATUSES.map(st => (
                                        <option key={st} value={st}>
                                          {st}
                                        </option>
                                      ))}
                                    </select>
                                  </label>

                                  <label className="flex flex-col gap-1">
                                    <span className="font-label text-label-sm text-on-surface-variant">
                                      Delivery Boy
                                    </span>
                                    <select
                                      value={order.assignedDriverUid || ''}
                                      onChange={ev => {
                                        const chosenUid = ev.target.value;
                                        const found = drivers.find(d => d.uid === chosenUid);
                                        void onAssignDriver(
                                          order.id!,
                                          chosenUid,
                                          found ? found.name : '',
                                        );
                                      }}
                                      className="rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2 font-label text-label-sm text-on-surface focus:border-primary focus:outline-none"
                                    >
                                      <option value="">Open Pickup</option>
                                      {drivers
                                        .filter(d => d.active)
                                        .map(d => (
                                          <option key={d.uid} value={d.uid}>
                                            {d.name} ({d.vehicle})
                                          </option>
                                        ))}
                                    </select>
                                  </label>

                                  {canViewMap && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setStoreExpandedMapId(showMap ? null : orderKey)
                                      }
                                      className="self-end inline-flex items-center gap-1.5 px-gutter-md py-2 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm hover:opacity-90 cursor-pointer"
                                    >
                                      <span className="material-symbols-outlined text-body-md">
                                        location_on
                                      </span>
                                      <span>{showMap ? 'Hide Map' : 'Live Location'}</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          {canViewMap && showMap && <DeliveryTrackerMap order={order} />}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Delivery Partners Management */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
                <div className="lg:col-span-7 flex flex-col gap-gutter-md">
                  <div>
                    <h2 className="font-headline text-headline-md text-on-surface">
                      Delivery Partners ({drivers.length})
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Register delivery boys using the Account ID shown on their Delivery App
                      screen so they can view pickup orders and mark deliveries complete.
                    </p>
                  </div>

                  {drivers.length === 0 ? (
                    <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg font-body text-body-md text-on-surface-variant">
                      No external delivery partners added yet. As Store Owner, you can also test the
                      full pickup &amp; delivery flow directly in the Delivery App tab.
                    </div>
                  ) : (
                    <div className="bg-surface-container-lowest rounded-lg border border-outline-variant divide-y divide-outline-variant">
                      {drivers.map(driver => (
                        <div
                          key={driver.uid}
                          className="p-gutter-md flex items-center justify-between gap-gutter-md"
                        >
                          <div className="flex flex-col">
                            <span className="font-headline text-title-md text-on-surface">
                              {driver.name}
                            </span>
                            <span className="font-body text-body-sm text-on-surface-variant">
                              {driver.phone} · {driver.vehicle} ·{' '}
                              <span className="font-mono text-label-sm">{driver.uid}</span>
                            </span>
                          </div>
                          <div className="flex items-center gap-gutter-sm shrink-0">
                            <button
                              type="button"
                              onClick={() => void onToggleDriverActive(driver)}
                              className={
                                driver.active
                                  ? 'px-gutter-sm py-1.5 rounded-DEFAULT bg-primary-container text-on-primary-container font-label text-label-sm cursor-pointer'
                                  : 'px-gutter-sm py-1.5 rounded-DEFAULT bg-surface-container-low text-on-surface-variant font-label text-label-sm cursor-pointer'
                              }
                            >
                              {driver.active ? 'Active' : 'Paused'}
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${driver.name}`}
                              onClick={() => void onDeleteDriver(driver.uid)}
                              className="w-8 h-8 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-accent-container hover:text-on-accent-container cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-title-md">
                                delete
                              </span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <form
                  onSubmit={handleAddDriverSubmit}
                  className="lg:col-span-5 bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
                >
                  <h3 className="font-headline text-title-lg text-on-surface">
                    Register Delivery Boy
                  </h3>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Driver User ID (UID) *
                    </span>
                    <input
                      type="text"
                      value={newDriverUid}
                      onChange={ev => setNewDriverUid(ev.target.value)}
                      placeholder="Paste UID from Delivery App tab"
                      required
                      className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2 font-mono text-body-sm text-on-surface placeholder:font-body focus:border-primary focus:outline-none"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-md text-on-surface">Full Name *</span>
                      <input
                        type="text"
                        value={newDriverName}
                        onChange={ev => setNewDriverName(ev.target.value)}
                        placeholder="e.g., Arjun Rao"
                        required
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
                      />
                    </label>

                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-md text-on-surface">Phone *</span>
                      <input
                        type="tel"
                        value={newDriverPhone}
                        onChange={ev => setNewDriverPhone(ev.target.value)}
                        placeholder="98450 55500"
                        required
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">Vehicle</span>
                    <input
                      type="text"
                      value={newDriverVehicle}
                      onChange={ev => setNewDriverVehicle(ev.target.value)}
                      placeholder="e.g., Electric Scooter"
                      className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={busyAction === 'add-driver'}
                    className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-title-md">person_add</span>
                    <span>
                      {busyAction === 'add-driver' ? 'Registering...' : 'Add Delivery Partner'}
                    </span>
                  </button>
                </form>
              </section>

              {/* Store Catalog Manager */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
                <div className="lg:col-span-7 flex flex-col gap-gutter-md">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-headline text-headline-md text-on-surface">
                        Store Produce Catalog ({storeProducts.length})
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {usingDefaultCatalog
                          ? 'Currently displaying the built-in catalog. Import items to Firestore to edit or toggle stock.'
                          : 'Synced live with Firestore Marketplace.'}
                      </p>
                    </div>
                    {usingDefaultCatalog && (
                      <button
                        type="button"
                        disabled={busyAction === 'seed-catalog'}
                        onClick={async () => {
                          setBusyAction('seed-catalog');
                          try {
                            await onSeedCatalog();
                          } finally {
                            setBusyAction(null);
                          }
                        }}
                        className="px-gutter-md py-2 rounded-full bg-primary text-on-primary font-label text-label-sm hover:bg-on-primary-container transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {busyAction === 'seed-catalog'
                          ? 'Importing...'
                          : 'Sync Default Catalog to Cloud'}
                      </button>
                    )}
                  </div>

                  <div className="bg-surface-container-lowest rounded-lg border border-outline-variant divide-y divide-outline-variant">
                    {storeProducts.map(prod => (
                      <div
                        key={prod.id}
                        className="p-gutter-md flex items-center justify-between gap-gutter-md"
                      >
                        <div className="flex flex-col">
                          <span className="font-headline text-title-md text-on-surface">
                            {prod.name}
                          </span>
                          <span className="font-body text-body-sm text-on-surface-variant">
                            {prod.category} · {prod.farm} ·{' '}
                            <strong className="font-mono text-primary tabular-nums">
                              ₹{prod.price}/{prod.unit}
                            </strong>
                          </span>
                        </div>

                        {!usingDefaultCatalog && (
                          <div className="flex items-center gap-gutter-sm shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                void onSaveProduct({ ...prod, inStock: prod.inStock === false })
                              }
                              className={
                                prod.inStock !== false
                                  ? 'px-gutter-sm py-1.5 rounded-DEFAULT bg-primary-container text-on-primary-container font-label text-label-sm cursor-pointer'
                                  : 'px-gutter-sm py-1.5 rounded-DEFAULT bg-surface-container-low text-on-surface-variant font-label text-label-sm cursor-pointer'
                              }
                            >
                              {prod.inStock !== false ? 'In Stock' : 'Hidden'}
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${prod.name}`}
                              onClick={() => void onDeleteProduct(prod.id)}
                              className="w-8 h-8 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-accent-container hover:text-on-accent-container cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-title-md">
                                delete
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Add New Product Form */}
                <form
                  onSubmit={handleAddProduct}
                  className="lg:col-span-5 bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
                >
                  <h3 className="font-headline text-title-lg text-on-surface">Add Farm Produce</h3>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">Produce Name</span>
                    <input
                      type="text"
                      value={newProdName}
                      onChange={ev => setNewProdName(ev.target.value)}
                      placeholder="e.g., Desi Carrots"
                      required
                      className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-md text-on-surface">Category</span>
                      <select
                        value={newProdCategory}
                        onChange={ev => setNewProdCategory(ev.target.value as Product['category'])}
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-sm py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
                      >
                        {CATEGORIES.map(c => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-md text-on-surface">Price (₹)</span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={newProdPrice}
                        onChange={ev => setNewProdPrice(ev.target.value)}
                        placeholder="80"
                        required
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2 font-mono text-body-md text-on-surface focus:border-primary focus:outline-none"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-md text-on-surface">Partner Farm</span>
                      <input
                        type="text"
                        value={newProdFarm}
                        onChange={ev => setNewProdFarm(ev.target.value)}
                        placeholder="Ramesh Farms, Kolar"
                        required
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
                      />
                    </label>

                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-md text-on-surface">Unit</span>
                      <input
                        type="text"
                        value={newProdUnit}
                        onChange={ev => setNewProdUnit(ev.target.value)}
                        placeholder="kg"
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">
                      Image URL (Optional)
                    </span>
                    <input
                      type="url"
                      value={newProdImage}
                      onChange={ev => setNewProdImage(ev.target.value)}
                      placeholder="Leave blank for default farm photo"
                      className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={busyAction === 'add-product'}
                    className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-title-md">add</span>
                    <span>{busyAction === 'add-product' ? 'Adding...' : 'Add to Store'}</span>
                  </button>
                </form>
              </section>
            </div>
          )}
        </>
      )}

      {/* PORTAL 3: DELIVERY PARTNER / DELIVERY BOY APP */}
      {activeTab === 'delivery' && (
        <>
          {!user ? (
            <section className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-xl max-w-2xl flex flex-col gap-gutter-md items-start">
              <div className="flex items-center gap-gutter-sm text-on-surface">
                <span className="material-symbols-outlined text-headline-md text-primary">
                  local_shipping
                </span>
                <h2 className="font-headline text-headline-md">Delivery Partner Sign In</h2>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">
                Sign in with your Google account to view store pickups, customer drop-off addresses,
                and mark orders delivered.
              </p>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">login</span>
                <span>Sign in as Delivery Partner</span>
              </button>
            </section>
          ) : !canDeliver ? (
            <section className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-xl max-w-2xl flex flex-col gap-gutter-md items-start">
              <div className="flex items-center gap-gutter-sm text-on-surface">
                <span className="material-symbols-outlined text-headline-md text-primary">
                  badge
                </span>
                <h2 className="font-headline text-headline-md">Delivery Partner Activation</h2>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">
                Your account is currently registered as a Customer. To activate Delivery Boy access,
                share your User ID below with the Store Owner so they can add you under Store App →
                Delivery Partners.
              </p>
              <div className="w-full bg-surface rounded-DEFAULT border border-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-label-md text-on-surface break-all">{user.uid}</span>
                <button
                  type="button"
                  onClick={handleCopyUid}
                  className="inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-body-md">
                    {copiedUid ? 'check' : 'content_copy'}
                  </span>
                  <span>{copiedUid ? 'Copied' : 'Copy UID'}</span>
                </button>
              </div>
            </section>
          ) : (
            <div className="flex flex-col gap-gutter-xl">
              {/* Delivery KPI Row */}
              <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg">
                <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    Ready for Store Pickup
                  </span>
                  <span className="font-mono text-headline-lg text-primary tabular-nums">
                    {pickupQueue.length}
                  </span>
                </article>
                <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    Out for Delivery
                  </span>
                  <span className="font-mono text-headline-lg text-accent tabular-nums">
                    {activeDeliveries.length}
                  </span>
                </article>
                <article className="bg-primary-container rounded-lg border border-outline-variant p-gutter-lg flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-primary-container">
                    Completed Deliveries
                  </span>
                  <span className="font-mono text-headline-lg text-on-primary-container tabular-nums">
                    {completedDeliveries.length}
                  </span>
                </article>
              </section>

              {/* Queue 1: Ready for Store Pickup (Harvested) */}
              <section className="flex flex-col gap-gutter-md">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Ready for Store Pickup ({pickupQueue.length})
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Orders marked Harvested by the store are ready to be picked up and delivered to
                    customers.
                  </p>
                </div>

                {pickupQueue.length === 0 ? (
                  <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg font-body text-body-md text-on-surface-variant">
                    No harvested orders waiting for pickup right now. (In Store App, mark an order
                    as &ldquo;Harvested&rdquo; to send it to the delivery queue.)
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                    {pickupQueue.map(order => {
                      const driverName =
                        driverProfile?.name || user.displayName || 'Store Delivery';
                      return (
                        <article
                          key={order.id || order.orderId}
                          className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md shadow-sm"
                        >
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-title-md text-primary">
                                {order.orderId}
                              </span>
                              <span className="font-label text-label-sm text-on-accent-container bg-accent-container px-gutter-sm py-1 rounded-full">
                                {order.payment === 'Cash on Delivery'
                                  ? `Collect ₹${order.total} Cash`
                                  : `Paid (${order.payment})`}
                              </span>
                            </div>
                            <h3 className="font-headline text-title-lg text-on-surface">
                              {order.name}
                            </h3>
                            <p className="font-body text-body-md text-on-surface-variant">
                              {order.address}
                            </p>
                            <a
                              href={`tel:${order.phone}`}
                              className="inline-flex items-center gap-1 font-mono text-label-md text-primary hover:underline self-start"
                            >
                              <span className="material-symbols-outlined text-body-md">call</span>
                              <span>{order.phone}</span>
                            </a>
                            <p className="pt-2 border-t border-outline-variant font-body text-body-sm text-on-surface">
                              {order.itemsSummary || `${order.itemCount} items`}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              order.id &&
                              void onDriverClaimOrder(order.id, user.uid, driverName)
                            }
                            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-title-md">
                              local_shipping
                            </span>
                            <span>Pick Up &amp; Start Delivery</span>
                          </button>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Queue 2: Active Deliveries (Out for Delivery) */}
              <section className="flex flex-col gap-gutter-md">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Out for Delivery ({activeDeliveries.length})
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Share your live GPS location while delivering so the Customer, Store, and Owner
                    can follow your progress on the map.
                  </p>
                </div>

                {gpsError && (
                  <div
                    role="alert"
                    className="p-gutter-md rounded-DEFAULT bg-accent-container text-on-accent-container font-body text-body-sm"
                  >
                    {gpsError}
                  </div>
                )}

                {activeDeliveries.length === 0 ? (
                  <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg font-body text-body-md text-on-surface-variant">
                    No active deliveries on the road right now.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
                    {activeDeliveries.map(order => {
                      const orderKey = order.id || order.orderId;
                      const isSharingThis = Boolean(order.id && sharingOrderDocId === order.id);
                      return (
                        <article
                          key={orderKey}
                          className="bg-surface-container-lowest rounded-lg border-2 border-primary p-gutter-lg flex flex-col justify-between gap-gutter-md shadow-sm"
                        >
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-title-md text-primary">
                                {order.orderId}
                              </span>
                              <span className="font-label text-label-sm bg-primary-container text-on-primary-container px-gutter-sm py-1 rounded-full">
                                {order.payment === 'Cash on Delivery'
                                  ? `Collect ₹${order.total} Cash`
                                  : `Paid (${order.payment})`}
                              </span>
                            </div>
                            <h3 className="font-headline text-title-lg text-on-surface">
                              {order.name}
                            </h3>
                            <p className="font-body text-body-md text-on-surface-variant">
                              {order.address}
                            </p>
                            <a
                              href={`tel:${order.phone}`}
                              className="inline-flex items-center gap-1 font-mono text-label-md text-primary hover:underline self-start"
                            >
                              <span className="material-symbols-outlined text-body-md">call</span>
                              <span>{order.phone}</span>
                            </a>
                            <p className="font-body text-body-sm text-on-surface">
                              {order.itemsSummary || `${order.itemCount} items`}
                            </p>
                          </div>

                          {/* Explicit & Revocable Live Location Sharing + Interactive Map */}
                          {order.id && (
                            <div className="flex flex-col gap-gutter-sm pt-2 border-t border-outline-variant">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    isSharingThis
                                      ? stopLiveGpsSharing()
                                      : startLiveGpsSharing(order.id!)
                                  }
                                  className={
                                    isSharingThis
                                      ? 'inline-flex items-center gap-1.5 px-gutter-md py-2 rounded-full bg-accent text-on-accent font-label text-label-sm cursor-pointer'
                                      : 'inline-flex items-center gap-1.5 px-gutter-md py-2 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm hover:opacity-90 cursor-pointer'
                                  }
                                >
                                  <span className="material-symbols-outlined text-body-md">
                                    {isSharingThis ? 'location_off' : 'my_location'}
                                  </span>
                                  <span>
                                    {isSharingThis ? 'Stop Sharing GPS' : 'Share Live GPS'}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => pushSingleGpsPin(order.id!)}
                                  className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded-full border border-outline-variant bg-surface text-on-surface font-label text-label-sm hover:bg-surface-container-low cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-body-md">
                                    pin_drop
                                  </span>
                                  <span>Update GPS Now</span>
                                </button>
                              </div>

                              <DeliveryTrackerMap
                                order={order}
                                allowPinPick
                                heightClassName="h-60"
                                onPickLocation={(lat, lng) =>
                                  void onUpdateDriverLocation(order.id!, lat, lng)
                                }
                              />
                            </div>
                          )}

                          <div className="flex flex-col gap-gutter-sm pt-2 border-t border-outline-variant">
                            <input
                              type="text"
                              value={deliveryNotes[orderKey] || ''}
                              onChange={ev =>
                                setDeliveryNotes(prev => ({
                                  ...prev,
                                  [orderKey]: ev.target.value,
                                }))
                              }
                              placeholder="Delivery note (e.g., Handed to customer)"
                              className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!order.id) return;
                                if (sharingOrderDocId === order.id) {
                                  stopLiveGpsSharing();
                                }
                                void onDriverMarkDelivered(
                                  order.id,
                                  deliveryNotes[orderKey] || 'Delivered to doorstep',
                                );
                              }}
                              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container transition-colors cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-title-md">
                                check_circle
                              </span>
                              <span>Mark Delivered</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}
        </>
      )}

      {/* PORTAL 4: OWNER / CLIENT APP */}
      {activeTab === 'owner' && (
        <>
          {!isAdmin ? (
            <section className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-xl max-w-2xl flex flex-col gap-gutter-md items-start">
              <div className="flex items-center gap-gutter-sm text-on-surface">
                <span className="material-symbols-outlined text-headline-md text-primary">
                  lock
                </span>
                <h2 className="font-headline text-headline-md">Owner / Client Account Setup</h2>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">
                Only the store owner ({OWNER_EMAIL}) can edit the receiving UPI ID and Bank Account
                details shown to customers at checkout.
              </p>
              {!user && (
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md">login</span>
                  <span>Sign in as Owner</span>
                </button>
              )}
            </section>
          ) : (
            <div className="flex flex-col gap-gutter-xl">
              {/* Owner KPI Strip */}
              <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg">
                <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    Active Direct Orders
                  </span>
                  <span className="font-mono text-headline-lg text-on-surface tabular-nums">
                    {orders.filter(o => o.status !== 'Cancelled').length}
                  </span>
                </article>
                <article className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    Total Order Volume
                  </span>
                  <span className="font-mono text-headline-lg text-primary tabular-nums">
                    ₹{totalRevenue}
                  </span>
                </article>
                <article className="bg-primary-container rounded-lg border border-outline-variant p-gutter-lg flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-primary-container">
                    Direct Farmer Payout (88%)
                  </span>
                  <span className="font-mono text-headline-lg text-on-primary-container tabular-nums">
                    ₹{totalFarmerPayout}
                  </span>
                </article>
              </section>

              {/* Owner Live Delivery Locations Monitor */}
              <section className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-headline text-headline-md text-on-surface">
                      Live Delivery Locations ({allOutForDelivery.length} Out for Delivery)
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Monitor every active delivery boy&apos;s real-time location while orders are in
                      transit.
                    </p>
                  </div>
                </div>

                {allOutForDelivery.length === 0 ? (
                  <p className="font-body text-body-sm text-on-surface-variant">
                    No orders are currently Out for Delivery. Once a delivery partner picks up an
                    order in the Delivery App tab, their live location appears here automatically.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
                    <div className="lg:col-span-5 flex flex-col gap-gutter-sm">
                      {allOutForDelivery.map(order => {
                        const docKey = order.id || order.orderId;
                        const active =
                          (selectedFleetOrderId ?? (allOutForDelivery[0]?.id || allOutForDelivery[0]?.orderId)) ===
                          docKey;
                        return (
                          <button
                            key={docKey}
                            type="button"
                            onClick={() => setSelectedFleetOrderId(docKey)}
                            className={
                              active
                                ? 'text-left rounded-DEFAULT border-2 border-primary bg-primary-container p-gutter-md flex flex-col gap-1 cursor-pointer'
                                : 'text-left rounded-DEFAULT border border-outline-variant bg-surface p-gutter-md flex flex-col gap-1 hover:bg-surface-container-low cursor-pointer'
                            }
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-title-md text-primary">
                                {order.orderId}
                              </span>
                              <span className="font-label text-label-sm text-on-surface-variant">
                                {order.hasLiveLocation
                                  ? `Updated ${order.locationUpdatedAt || 'live'}`
                                  : 'Awaiting GPS'}
                              </span>
                            </div>
                            <span className="font-headline text-title-md text-on-surface">
                              {order.assignedDriverName || 'Assigned Driver'} → {order.name}
                            </span>
                            <span className="font-body text-body-sm text-on-surface-variant">
                              {order.address}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="lg:col-span-7">
                      <DeliveryFleetMap
                        orders={allOutForDelivery}
                        selectedOrderDocId={selectedFleetOrderId}
                        onSelectOrder={setSelectedFleetOrderId}
                      />
                    </div>
                  </div>
                )}
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
                <section className="lg:col-span-7 bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg shadow-sm">
                  <form
                    onSubmit={handleSaveMerchant}
                    className="flex flex-col gap-gutter-md"
                    noValidate
                  >
                    <div className="flex flex-col gap-1">
                      <h2 className="font-headline text-headline-md text-on-surface">
                        Receiving Payment Account Details
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        Saved in Firestore (`storeSettings/paymentAccount`). Every customer on any
                        device will see these details when buying products via UPI or Bank Transfer.
                      </p>
                    </div>

                    {merchantError && (
                      <div
                        role="alert"
                        className="p-gutter-md rounded-DEFAULT bg-accent-container text-on-accent-container font-body text-body-sm"
                      >
                        {merchantError}
                      </div>
                    )}

                    {merchantSaved && (
                      <div
                        role="status"
                        className="p-gutter-md rounded-DEFAULT bg-primary-container text-on-primary-container font-body text-body-sm flex items-center gap-gutter-sm"
                      >
                        <span className="material-symbols-outlined text-title-md">
                          check_circle
                        </span>
                        <span>
                          Published to Firestore! All customers can now see your payment details at
                          checkout.
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-on-surface">
                          Store / Business Name
                        </span>
                        <input
                          type="text"
                          value={merchantDraft.businessName}
                          onChange={ev =>
                            setMerchantDraft(prev => ({
                              ...prev,
                              businessName: ev.target.value,
                            }))
                          }
                          placeholder="HarvestDirect"
                          className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                        />
                      </label>

                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-on-surface">
                          Account Holder Name *
                        </span>
                        <input
                          type="text"
                          value={merchantDraft.accountHolderName}
                          onChange={ev =>
                            setMerchantDraft(prev => ({
                              ...prev,
                              accountHolderName: ev.target.value,
                            }))
                          }
                          placeholder="e.g., Naresh Kumar"
                          required
                          className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                        />
                      </label>
                    </div>

                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-md text-on-surface">UPI ID</span>
                      <input
                        type="text"
                        value={merchantDraft.upiId}
                        onChange={ev =>
                          setMerchantDraft(prev => ({ ...prev, upiId: ev.target.value }))
                        }
                        placeholder="e.g., yourname@okicici"
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2.5 font-mono text-body-md text-on-surface placeholder:font-body focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                      />
                    </label>

                    <div className="pt-gutter-sm border-t border-outline-variant flex flex-col gap-gutter-md">
                      <h3 className="font-headline text-title-md text-on-surface">
                        Bank Account (NEFT / IMPS)
                      </h3>

                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-on-surface">Bank Name</span>
                        <input
                          type="text"
                          value={merchantDraft.bankName}
                          onChange={ev =>
                            setMerchantDraft(prev => ({ ...prev, bankName: ev.target.value }))
                          }
                          placeholder="e.g., State Bank of India"
                          className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                        />
                      </label>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                        <label className="flex flex-col gap-gutter-xs">
                          <span className="font-label text-label-md text-on-surface">
                            Account Number
                          </span>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={merchantDraft.accountNumber}
                            onChange={ev =>
                              setMerchantDraft(prev => ({
                                ...prev,
                                accountNumber: ev.target.value,
                              }))
                            }
                            placeholder="e.g., 123456789012"
                            className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2.5 font-mono text-body-md text-on-surface placeholder:font-body focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                          />
                        </label>

                        <label className="flex flex-col gap-gutter-xs">
                          <span className="font-label text-label-md text-on-surface">
                            IFSC Code
                          </span>
                          <input
                            type="text"
                            value={merchantDraft.ifscCode}
                            onChange={ev =>
                              setMerchantDraft(prev => ({
                                ...prev,
                                ifscCode: ev.target.value.toUpperCase(),
                              }))
                            }
                            placeholder="e.g., SBIN0001234"
                            className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2.5 font-mono text-body-md text-on-surface uppercase placeholder:normal-case placeholder:font-body focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                          />
                        </label>
                      </div>
                    </div>

                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-md text-on-surface">
                        Checkout Payment Note (Optional)
                      </span>
                      <textarea
                        rows={2}
                        value={merchantDraft.paymentNote}
                        onChange={ev =>
                          setMerchantDraft(prev => ({ ...prev, paymentNote: ev.target.value }))
                        }
                        placeholder="e.g., Please enter your UTR / UPI reference number after paying."
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                      />
                    </label>

                    <div className="flex items-center justify-between gap-gutter-md pt-gutter-sm">
                      <button
                        type="button"
                        onClick={() => setMerchantDraft(EMPTY_SELLER_ACCOUNT)}
                        className="px-gutter-md py-2.5 rounded-full border border-outline-variant bg-surface text-on-surface-variant font-label text-label-md hover:bg-surface-container-low cursor-pointer"
                      >
                        Reset Form
                      </button>

                      <button
                        type="submit"
                        disabled={busyAction === 'save-merchant'}
                        className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <span className="material-symbols-outlined text-title-md">save</span>
                        <span>
                          {busyAction === 'save-merchant'
                            ? 'Publishing...'
                            : 'Publish Account Details'}
                        </span>
                      </button>
                    </div>
                  </form>
                </section>

                {/* Live Customer Checkout Preview */}
                <aside className="lg:col-span-5 bg-primary-container rounded-lg border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="material-symbols-outlined text-on-primary-container text-title-lg">
                        visibility
                      </span>
                      <h2 className="font-headline text-title-lg text-on-primary-container">
                        Customer Checkout Preview
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('cart')}
                      className="font-label text-label-sm text-on-primary-container underline cursor-pointer"
                    >
                      Open Cart
                    </button>
                  </div>

                  {isMerchantConfigured ? (
                    <div className="bg-surface-container-lowest rounded-DEFAULT border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-sm text-on-surface-variant">
                          Pay To
                        </span>
                        <span className="font-headline text-title-md text-on-surface">
                          {merchantDraft.accountHolderName || merchantDraft.businessName}
                        </span>
                      </div>

                      {merchantDraft.upiId && (
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                          <span className="font-label text-label-sm text-on-surface-variant">
                            UPI ID
                          </span>
                          <span className="font-mono text-label-lg text-primary">
                            {merchantDraft.upiId}
                          </span>
                        </div>
                      )}

                      {merchantDraft.accountNumber && (
                        <>
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                            <span className="font-label text-label-sm text-on-surface-variant">
                              Bank
                            </span>
                            <span className="font-body text-body-sm text-on-surface">
                              {merchantDraft.bankName}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-label text-label-sm text-on-surface-variant">
                              Account No.
                            </span>
                            <span className="font-mono text-label-md text-on-surface tabular-nums">
                              {merchantDraft.accountNumber}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-label text-label-sm text-on-surface-variant">
                              IFSC
                            </span>
                            <span className="font-mono text-label-md text-on-surface">
                              {merchantDraft.ifscCode}
                            </span>
                          </div>
                        </>
                      )}

                      {merchantDraft.paymentNote && (
                        <p className="pt-2 border-t border-outline-variant font-body text-body-sm text-on-surface-variant">
                          {merchantDraft.paymentNote}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="bg-surface-container-lowest rounded-DEFAULT border border-outline-variant p-gutter-md font-body text-body-sm text-on-surface-variant">
                      Enter your UPI ID or Bank Account details on the left and click Publish to
                      make them visible to all customers at checkout.
                    </div>
                  )}
                </aside>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}
