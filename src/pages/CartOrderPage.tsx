import type { User } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import { hasConfiguredSellerAccount } from '../data/harvestData';
import type {
  CartItem,
  ConfirmedOrder,
  CustomerProfile,
  PageRoute,
  PaymentMethod,
  SellerAccountDetails,
} from '../types';

interface CartOrderPageProps {
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => Promise<User | null>;
  cart: CartItem[];
  sellerAccount: SellerAccountDetails;
  customerProfile: CustomerProfile;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onPlaceOrder: (
    order: Omit<ConfirmedOrder, 'id' | 'placedAt' | 'status'>,
  ) => Promise<ConfirmedOrder>;
  onNavigate: (page: PageRoute) => void;
}

const PAYMENT_OPTIONS: PaymentMethod[] = ['UPI', 'Bank Transfer', 'Cash on Delivery'];

export function CartOrderPage({
  user,
  isAdmin,
  onSignIn,
  cart,
  sellerAccount,
  customerProfile,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onPlaceOrder,
  onNavigate,
}: CartOrderPageProps) {
  const [customerName, setCustomerName] = useState(customerProfile.name);
  const [phone, setPhone] = useState(customerProfile.phone);
  const [address, setAddress] = useState(customerProfile.address);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [paymentReference, setPaymentReference] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderConfirmed, setOrderConfirmed] = useState<ConfirmedOrder | null>(null);
  const [lastPlacedOrder, setLastPlacedOrder] = useState<ConfirmedOrder | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCustomerName(prev => prev || customerProfile.name || user?.displayName || '');
    setPhone(prev => prev || customerProfile.phone);
    setAddress(prev => prev || customerProfile.address);
  }, [customerProfile, user]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const deliveryFee = subtotal === 0 || subtotal >= 300 ? 0 : 40;
  const total = subtotal + deliveryFee;
  const farmerPayout = Math.round(subtotal * 0.88);
  const logisticsShare = subtotal - farmerPayout;
  const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const accountConfigured = hasConfiguredSellerAccount(sellerAccount);

  function handleCopy(label: string, value: string) {
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(label);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedField(null), 1600);
  }

  async function handleSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (cart.length === 0) {
      setFormError('Add fresh produce to your cart before placing an order.');
      return;
    }
    if (!customerName.trim() || phone.trim().length < 5 || address.trim().length < 5) {
      setFormError('Please enter your name, valid phone number, and complete delivery address.');
      return;
    }

    setFormError('');
    setSubmitting(true);

    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await onSignIn();
        if (!activeUser) {
          setFormError('Please sign in with Google to confirm your direct order.');
          setSubmitting(false);
          return;
        }
      }

      const itemsSummary = cart
        .map(item => `${item.name} × ${item.qty}`)
        .join(', ')
        .slice(0, 580);

      const confirmed = await onPlaceOrder({
        orderId: 'HD-' + Math.floor(100000 + Math.random() * 900000),
        name: customerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        subtotal,
        deliveryFee,
        total,
        farmerPayout,
        payment: paymentMethod,
        paymentReference: paymentReference.trim() || undefined,
        itemsSummary,
        itemCount,
      });

      setOrderConfirmed(confirmed);
      setLastPlacedOrder(confirmed);
      if (dialogRef.current && typeof dialogRef.current.showModal === 'function') {
        dialogRef.current.showModal();
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to place order right now.');
    } finally {
      setSubmitting(false);
    }
  }

  function closeModal() {
    if (dialogRef.current && dialogRef.current.open) {
      dialogRef.current.close();
    }
    onClearCart();
    setPaymentReference('');
    setOrderConfirmed(null);
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-col gap-gutter-xs">
        <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface">
          Your Direct Farm Basket
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Review your harvest items and see exactly how much goes straight to the growers.
        </p>
      </section>

      {lastPlacedOrder && cart.length === 0 && !orderConfirmed && (
        <section
          role="status"
          className="bg-primary-container rounded-lg border border-outline-variant p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
        >
          <div className="flex items-start gap-gutter-md">
            <span
              className="material-symbols-outlined text-on-primary-container text-headline-md shrink-0"
              aria-hidden="true"
            >
              verified
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-title-lg text-on-primary-container">
                Order {lastPlacedOrder.orderId} Confirmed — Sent to Store
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Delivering {lastPlacedOrder.itemCount} items to {lastPlacedOrder.name} via{' '}
                {lastPlacedOrder.payment} · ₹{lastPlacedOrder.farmerPayout} paid directly to partner
                farmers.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="px-gutter-md py-2.5 rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-label-md hover:bg-surface-container-low transition-colors whitespace-nowrap cursor-pointer"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container transition-colors whitespace-nowrap cursor-pointer"
            >
              Shop Again
            </button>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left: Order Summary List + Payout Breakdown */}
        <section className="lg:col-span-7 flex flex-col gap-gutter-lg">
          {cart.length > 0 ? (
            <div className="bg-surface-container-lowest rounded-lg border border-outline-variant divide-y divide-outline-variant">
              {cart.map(item => (
                <div
                  key={item.id}
                  className="p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
                >
                  <div className="flex items-center gap-gutter-md">
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className="w-20 h-20 rounded-md object-cover bg-surface-container-low shrink-0"
                    />
                    <div className="flex flex-col gap-gutter-xs">
                      <h2 className="font-headline text-title-md text-on-surface">{item.name}</h2>
                      <p className="font-body text-body-sm text-on-surface-variant">{item.farm}</p>
                      <span className="font-mono text-label-md text-primary tabular-nums">
                        ₹{item.price} / {item.unit}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-gutter-md">
                    <div className="inline-flex items-center rounded-full border border-outline-variant bg-surface-container-low p-1">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, -1)}
                        aria-label={`Decrease ${item.name} quantity`}
                        className="w-7 h-7 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-container-lowest cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <span className="material-symbols-outlined text-body-md">remove</span>
                      </button>
                      <span className="w-7 text-center font-mono text-label-lg tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, 1)}
                        aria-label={`Increase ${item.name} quantity`}
                        className="w-7 h-7 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-container-lowest cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <span className="material-symbols-outlined text-body-md">add</span>
                      </button>
                    </div>

                    <span className="font-mono text-mono-md text-on-surface tabular-nums w-20 text-right">
                      ₹{item.price * item.qty}
                    </span>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="w-8 h-8 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-accent-container hover:text-on-accent-container transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <span className="material-symbols-outlined text-title-md">delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
              <span
                className="material-symbols-outlined text-headline-lg text-on-surface-variant"
                aria-hidden="true"
              >
                shopping_basket
              </span>
              <p className="font-body text-body-lg text-on-surface-variant">
                Your farm basket is empty.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors cursor-pointer"
              >
                Browse Fresh Produce
              </button>
            </div>
          )}

          {/* Direct-to-Farmer Breakdown Card */}
          <article className="bg-primary-container rounded-lg border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-on-primary-container text-title-lg"
                  aria-hidden="true"
                >
                  volunteer_activism
                </span>
                <h2 className="font-headline text-title-lg text-on-primary-container">
                  Direct-to-Farmer Breakdown
                </h2>
              </div>
              <span className="font-mono text-mono-md text-on-primary-container tabular-nums">
                ₹{farmerPayout}
              </span>
            </div>

            <div className="w-full h-3 rounded-full bg-surface-container-lowest overflow-hidden flex">
              <div className="bg-primary h-full w-[88%]" />
              <div className="bg-accent h-full w-[12%]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm font-body text-body-sm text-on-surface">
              <div className="flex items-center justify-between bg-surface-container-lowest px-gutter-md py-2 rounded-DEFAULT">
                <span>Direct to Partner Farmers (88%)</span>
                <strong className="font-mono tabular-nums text-primary">₹{farmerPayout}</strong>
              </div>
              <div className="flex items-center justify-between bg-surface-container-lowest px-gutter-md py-2 rounded-DEFAULT">
                <span>Packing &amp; Same-Day Dispatch (12%)</span>
                <strong className="font-mono tabular-nums text-on-surface-variant">
                  ₹{logisticsShare}
                </strong>
              </div>
            </div>

            <div className="pt-gutter-sm border-t border-outline-variant flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between font-body text-body-md text-on-surface">
                <span>Produce Subtotal</span>
                <span className="font-mono tabular-nums">₹{subtotal}</span>
              </div>
              <div className="flex items-center justify-between font-body text-body-md text-on-surface">
                <span>Same-Day Doorstep Delivery (Free over ₹300)</span>
                <span className="font-mono tabular-nums">
                  {deliveryFee === 0 ? 'Free' : `₹${deliveryFee}`}
                </span>
              </div>
              <div className="flex items-center justify-between font-headline text-title-lg text-on-surface pt-gutter-xs">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums text-primary">₹{total}</span>
              </div>
            </div>
          </article>
        </section>

        {/* Right: Delivery & Payment Form */}
        <section className="lg:col-span-5 bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg shadow-sm">
          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
            <h2 className="font-headline text-headline-md text-on-surface">
              Delivery &amp; Payment
            </h2>

            {formError && (
              <div
                role="alert"
                className="p-gutter-md rounded-DEFAULT bg-accent-container text-on-accent-container font-body text-body-sm"
              >
                {formError}
              </div>
            )}

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">Customer Name</span>
              <input
                type="text"
                value={customerName}
                onChange={ev => setCustomerName(ev.target.value)}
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
                value={phone}
                onChange={ev => setPhone(ev.target.value)}
                placeholder="e.g., 98450 12345"
                required
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">Delivery Address</span>
              <textarea
                rows={3}
                value={address}
                onChange={ev => setAddress(ev.target.value)}
                placeholder="Flat / House No., Street, Landmark, PIN"
                required
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
              />
            </label>

            <fieldset className="flex flex-col gap-gutter-sm">
              <legend className="font-label text-label-md text-on-surface mb-1">
                Payment Option
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                {PAYMENT_OPTIONS.map(opt => {
                  const selected = paymentMethod === opt;
                  return (
                    <label
                      key={opt}
                      className={
                        selected
                          ? 'flex items-center gap-gutter-xs px-gutter-md py-3 rounded-DEFAULT border-2 border-primary bg-primary-container text-on-primary-container cursor-pointer'
                          : 'flex items-center gap-gutter-xs px-gutter-md py-3 rounded-DEFAULT border border-outline-variant bg-surface text-on-surface cursor-pointer hover:bg-surface-container-low'
                      }
                    >
                      <input
                        type="radio"
                        name="paymentOption"
                        value={opt}
                        checked={selected}
                        onChange={() => setPaymentMethod(opt)}
                        className="text-primary focus:ring-primary"
                      />
                      <span className="font-label text-label-sm whitespace-nowrap">{opt}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Seller Payment Account Details Box for UPI / Bank Transfer */}
            {paymentMethod !== 'Cash on Delivery' && (
              <div className="rounded-DEFAULT border border-outline-variant bg-surface p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-md text-on-surface">
                    Pay Directly to Store Account
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => onNavigate('account')}
                      className="font-label text-label-sm text-primary hover:underline whitespace-nowrap cursor-pointer"
                    >
                      {accountConfigured ? 'Edit Account' : 'Add Account'}
                    </button>
                  )}
                </div>

                {accountConfigured ? (
                  <>
                    <div className="bg-surface-container-lowest rounded-sm border border-outline-variant p-gutter-sm flex flex-col gap-2 text-body-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-on-surface-variant">Account Holder</span>
                        <span className="font-label text-on-surface">
                          {sellerAccount.accountHolderName || sellerAccount.businessName}
                        </span>
                      </div>

                      {paymentMethod === 'UPI' && sellerAccount.upiId && (
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                          <span className="text-on-surface-variant">UPI ID</span>
                          <button
                            type="button"
                            onClick={() => handleCopy('upi', sellerAccount.upiId)}
                            className="inline-flex items-center gap-1.5 font-mono text-label-md text-primary hover:underline cursor-pointer"
                          >
                            <span>{sellerAccount.upiId}</span>
                            <span className="material-symbols-outlined text-body-sm">
                              {copiedField === 'upi' ? 'check' : 'content_copy'}
                            </span>
                          </button>
                        </div>
                      )}

                      {(paymentMethod === 'Bank Transfer' || !sellerAccount.upiId) &&
                        sellerAccount.accountNumber && (
                          <>
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                              <span className="text-on-surface-variant">Bank</span>
                              <span className="text-on-surface">{sellerAccount.bankName}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-on-surface-variant">Account No.</span>
                              <button
                                type="button"
                                onClick={() => handleCopy('acct', sellerAccount.accountNumber)}
                                className="inline-flex items-center gap-1.5 font-mono text-label-md text-primary hover:underline cursor-pointer"
                              >
                                <span className="tabular-nums">{sellerAccount.accountNumber}</span>
                                <span className="material-symbols-outlined text-body-sm">
                                  {copiedField === 'acct' ? 'check' : 'content_copy'}
                                </span>
                              </button>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-on-surface-variant">IFSC</span>
                              <button
                                type="button"
                                onClick={() => handleCopy('ifsc', sellerAccount.ifscCode)}
                                className="inline-flex items-center gap-1.5 font-mono text-label-md text-on-surface hover:text-primary cursor-pointer"
                              >
                                <span>{sellerAccount.ifscCode}</span>
                                <span className="material-symbols-outlined text-body-sm">
                                  {copiedField === 'ifsc' ? 'check' : 'content_copy'}
                                </span>
                              </button>
                            </div>
                          </>
                        )}
                    </div>

                    {sellerAccount.paymentNote && (
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {sellerAccount.paymentNote}
                      </p>
                    )}

                    <label className="flex flex-col gap-gutter-xs pt-1">
                      <span className="font-label text-label-sm text-on-surface">
                        Transaction / UTR Reference (Optional)
                      </span>
                      <input
                        type="text"
                        value={paymentReference}
                        onChange={ev => setPaymentReference(ev.target.value)}
                        placeholder="e.g., UTR / UPI Ref ID"
                        className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-lowest px-gutter-md py-2 font-mono text-body-sm text-on-surface placeholder:font-body placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                      />
                    </label>
                  </>
                ) : (
                  <div className="flex flex-col gap-gutter-sm">
                    <p className="font-body text-body-sm text-on-surface-variant">
                      The store owner has not published receiving UPI or bank details yet. You can
                      choose Cash on Delivery, or the owner can add account details in the Owner
                      Portal.
                    </p>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onNavigate('account')}
                        className="self-start inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm hover:bg-outline-variant transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-body-md">
                          account_balance
                        </span>
                        <span>Publish Owner Account Details</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-gutter-sm w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors duration-state-change cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {user ? 'check_circle' : 'login'}
              </span>
              <span>
                {submitting
                  ? 'Sending Order...'
                  : user
                    ? 'Place Direct Order'
                    : 'Sign in with Google & Place Order'}
              </span>
            </button>
          </form>
        </section>
      </div>

      {/* Order Success Modal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="order-success-title"
        onCancel={ev => {
          ev.preventDefault();
          closeModal();
        }}
        className="m-auto rounded-xl bg-surface-container-lowest text-on-surface border border-outline-variant p-gutter-xl max-w-md w-[calc(100%-2rem)] shadow-lg backdrop:bg-on-surface/50"
      >
        {orderConfirmed && (
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary-container text-on-primary-container">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  verified
                </span>
              </span>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full inline-flex items-center justify-center bg-surface-container-low text-on-surface hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <h2 id="order-success-title" className="font-headline text-headline-md text-on-surface">
              Direct Order Placed!
            </h2>

            <p className="font-body text-body-md text-on-surface-variant">
              Thank you, {orderConfirmed.name}. Your order ({orderConfirmed.orderId}) is synced to
              the store for same-day doorstep delivery via {orderConfirmed.payment}.
            </p>

            <div className="p-gutter-md rounded-DEFAULT bg-primary-container text-on-primary-container flex items-center justify-between">
              <span className="font-label text-label-md">Direct to Partner Farmers</span>
              <strong className="font-mono text-mono-md tabular-nums">
                ₹{orderConfirmed.farmerPayout}
              </strong>
            </div>

            <button
              type="button"
              onClick={closeModal}
              className="w-full px-gutter-lg py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        )}
      </dialog>
    </main>
  );
}
