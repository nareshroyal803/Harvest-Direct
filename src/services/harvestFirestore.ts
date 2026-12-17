import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { PRODUCTS } from '../data/harvestData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AdminMember,
  ConfirmedOrder,
  CustomerProfile,
  DriverMember,
  OrderStatus,
  Product,
  SellerAccountDetails,
} from '../types';

export const OWNER_EMAIL = 'nareshroyal803@gmail.com';

const STORE_SETTINGS_COLLECTION = 'storeSettings';
const PAYMENT_ACCOUNT_DOC_ID = 'paymentAccount';
const PRODUCTS_COLLECTION = 'products';
const USERS_COLLECTION = 'users';
const ORDERS_COLLECTION = 'orders';
const DRIVERS_COLLECTION = 'drivers';
const ADMINS_COLLECTION = 'admins';

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === OWNER_EMAIL) return true;
  const path = `${ADMINS_COLLECTION}/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, ADMINS_COLLECTION, user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkDriverProfile(user: User | null): Promise<DriverMember | null> {
  if (!user || !user.emailVerified) return null;
  const path = `${DRIVERS_COLLECTION}/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, DRIVERS_COLLECTION, user.uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (data.active !== true) return null;
    return {
      uid: snap.id,
      name: String(data.name || ''),
      phone: String(data.phone || ''),
      vehicle: String(data.vehicle || ''),
      active: data.active === true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchDriverMembers(): Promise<DriverMember[]> {
  try {
    const snap = await getDocs(query(collection(db, DRIVERS_COLLECTION), limit(50)));
    return snap.docs.map(d => {
      const data = d.data();
      return {
        uid: d.id,
        name: String(data.name || ''),
        phone: String(data.phone || ''),
        vehicle: String(data.vehicle || ''),
        active: data.active === true,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, DRIVERS_COLLECTION);
  }
}

export async function createDriverMember(driver: DriverMember): Promise<void> {
  const safeUid = driver.uid.trim();
  const path = `${DRIVERS_COLLECTION}/${safeUid}`;
  try {
    await setDoc(doc(db, DRIVERS_COLLECTION, safeUid), {
      uid: safeUid,
      name: driver.name.trim(),
      phone: driver.phone.trim(),
      vehicle: driver.vehicle.trim(),
      active: driver.active,
      addedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDriverMember(driver: DriverMember): Promise<void> {
  const path = `${DRIVERS_COLLECTION}/${driver.uid}`;
  try {
    await updateDoc(doc(db, DRIVERS_COLLECTION, driver.uid), {
      name: driver.name.trim(),
      phone: driver.phone.trim(),
      vehicle: driver.vehicle.trim(),
      active: driver.active,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDriverMember(uid: string): Promise<void> {
  const path = `${DRIVERS_COLLECTION}/${uid}`;
  try {
    await deleteDoc(doc(db, DRIVERS_COLLECTION, uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchStorePaymentAccount(): Promise<SellerAccountDetails | null> {
  const path = `${STORE_SETTINGS_COLLECTION}/${PAYMENT_ACCOUNT_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, STORE_SETTINGS_COLLECTION, PAYMENT_ACCOUNT_DOC_ID));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      businessName: typeof data.businessName === 'string' ? data.businessName : 'HarvestDirect',
      accountHolderName:
        typeof data.accountHolderName === 'string' ? data.accountHolderName : '',
      upiId: typeof data.upiId === 'string' ? data.upiId : '',
      bankName: typeof data.bankName === 'string' ? data.bankName : '',
      accountNumber: typeof data.accountNumber === 'string' ? data.accountNumber : '',
      ifscCode: typeof data.ifscCode === 'string' ? data.ifscCode : '',
      paymentNote: typeof data.paymentNote === 'string' ? data.paymentNote : '',
      updatedAt:
        data.updatedAt && typeof data.updatedAt.toDate === 'function'
          ? data.updatedAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStorePaymentAccount(
  uid: string,
  details: SellerAccountDetails,
): Promise<void> {
  const path = `${STORE_SETTINGS_COLLECTION}/${PAYMENT_ACCOUNT_DOC_ID}`;
  try {
    await setDoc(doc(db, STORE_SETTINGS_COLLECTION, PAYMENT_ACCOUNT_DOC_ID), {
      businessName: details.businessName.trim() || 'HarvestDirect',
      accountHolderName: details.accountHolderName.trim(),
      upiId: details.upiId.trim(),
      bankName: details.bankName.trim(),
      accountNumber: details.accountNumber.trim(),
      ifscCode: details.ifscCode.trim().toUpperCase(),
      paymentNote: details.paymentNote.trim(),
      updatedAt: serverTimestamp(),
      updatedByUid: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchStoreProducts(): Promise<Product[]> {
  try {
    const q = query(collection(db, PRODUCTS_COLLECTION), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map(d => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        category: data.category as Product['category'],
        farm: String(data.farm || ''),
        price: Number(data.price || 0),
        unit: String(data.unit || 'kg'),
        badge: String(data.badge || 'Harvested Today'),
        image: String(data.image || ''),
        inStock: data.inStock !== false,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PRODUCTS_COLLECTION);
  }
}

export async function saveStoreProduct(product: Product): Promise<void> {
  const safeId = product.id.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `${PRODUCTS_COLLECTION}/${safeId}`;
  try {
    await setDoc(doc(db, PRODUCTS_COLLECTION, safeId), {
      name: product.name.trim(),
      category: product.category,
      farm: product.farm.trim(),
      price: Number(product.price),
      unit: product.unit.trim() || 'kg',
      badge: product.badge.trim() || 'Harvested Today',
      image: product.image.trim(),
      inStock: product.inStock !== false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStoreProduct(productId: string): Promise<void> {
  const path = `${PRODUCTS_COLLECTION}/${productId}`;
  try {
    await deleteDoc(doc(db, PRODUCTS_COLLECTION, productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultStoreProducts(): Promise<void> {
  for (const prod of PRODUCTS) {
    await saveStoreProduct({ ...prod, inStock: true });
  }
}

export async function fetchCustomerProfile(uid: string): Promise<CustomerProfile | null> {
  const path = `${USERS_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, USERS_COLLECTION, uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      name: String(data.name || ''),
      phone: String(data.phone || ''),
      address: String(data.address || ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCustomerProfile(uid: string, profile: CustomerProfile): Promise<void> {
  const path = `${USERS_COLLECTION}/${uid}`;
  try {
    await setDoc(doc(db, USERS_COLLECTION, uid), {
      uid,
      name: profile.name.trim(),
      phone: profile.phone.trim(),
      address: profile.address.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createDirectOrder(
  uid: string,
  order: Omit<ConfirmedOrder, 'id' | 'placedAt' | 'status'>,
): Promise<ConfirmedOrder> {
  const docId = `${order.orderId}-${Date.now()}`.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `${ORDERS_COLLECTION}/${docId}`;
  try {
    await setDoc(doc(db, ORDERS_COLLECTION, docId), {
      orderNumber: order.orderId,
      customerUid: uid,
      customerName: order.name.trim(),
      phone: order.phone.trim(),
      address: order.address.trim(),
      paymentMethod: order.payment,
      paymentReference: order.paymentReference?.trim() || '',
      itemsSummary: order.itemsSummary?.trim() || `${order.itemCount} items`,
      itemCount: Math.max(1, Math.round(order.itemCount)),
      subtotal: Number(order.subtotal ?? order.total),
      deliveryFee: Number(order.deliveryFee ?? 0),
      total: Number(order.total),
      farmerPayout: Number(order.farmerPayout),
      status: 'Confirmed',
      assignedDriverUid: '',
      assignedDriverName: '',
      deliveryNote: '',
      driverLat: 0,
      driverLng: 0,
      hasLiveLocation: false,
      locationUpdatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...order,
      id: docId,
      customerUid: uid,
      status: 'Confirmed',
      assignedDriverUid: '',
      assignedDriverName: '',
      deliveryNote: '',
      driverLat: 0,
      driverLng: 0,
      hasLiveLocation: false,
      placedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapOrderDoc(d: QueryDocumentSnapshot<DocumentData>): ConfirmedOrder {
  const data = d.data();
  const createdDate =
    data.createdAt && typeof data.createdAt.toDate === 'function'
      ? data.createdAt.toDate()
      : null;
  const locationUpdatedDate =
    data.locationUpdatedAt && typeof data.locationUpdatedAt.toDate === 'function'
      ? data.locationUpdatedAt.toDate()
      : null;
  return {
    id: d.id,
    orderId: String(data.orderNumber || d.id),
    customerUid: String(data.customerUid || ''),
    name: String(data.customerName || ''),
    phone: String(data.phone || ''),
    address: String(data.address || ''),
    subtotal: Number(data.subtotal ?? 0),
    deliveryFee: Number(data.deliveryFee ?? 0),
    total: Number(data.total || 0),
    farmerPayout: Number(data.farmerPayout || 0),
    payment: data.paymentMethod as ConfirmedOrder['payment'],
    paymentReference: String(data.paymentReference || ''),
    itemsSummary: String(data.itemsSummary || ''),
    itemCount: Number(data.itemCount || 1),
    status: (data.status as OrderStatus) || 'Confirmed',
    assignedDriverUid: String(data.assignedDriverUid || ''),
    assignedDriverName: String(data.assignedDriverName || ''),
    deliveryNote: String(data.deliveryNote || ''),
    driverLat: typeof data.driverLat === 'number' ? data.driverLat : 0,
    driverLng: typeof data.driverLng === 'number' ? data.driverLng : 0,
    hasLiveLocation: data.hasLiveLocation === true,
    locationUpdatedAt: locationUpdatedDate
      ? locationUpdatedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : undefined,
    placedAt: createdDate
      ? createdDate.toLocaleString([], {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : 'Just now',
    createdAtMs: createdDate ? createdDate.getTime() : Date.now(),
  };
}

export function subscribeToOrders(
  role: 'admin' | 'driver' | 'customer',
  uid: string,
  onOrders: (orders: ConfirmedOrder[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  if (role === 'driver') {
    const mapById = new Map<string, ConfirmedOrder>();
    const emit = () => {
      const merged = Array.from(mapById.values());
      merged.sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
      onOrders(merged);
    };

    const qReady = query(
      collection(db, ORDERS_COLLECTION),
      where('status', '==', 'Harvested'),
      limit(30),
    );
    const qAssigned = query(
      collection(db, ORDERS_COLLECTION),
      where('assignedDriverUid', '==', uid),
      limit(30),
    );
    const qMine = query(
      collection(db, ORDERS_COLLECTION),
      where('customerUid', '==', uid),
      limit(30),
    );

    const handleSnapError = (error: unknown) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ORDERS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    };

    const readyIds = new Set<string>();
    const assignedIds = new Set<string>();
    const mineIds = new Set<string>();

    const syncMap = (targetSet: Set<string>, docs: QueryDocumentSnapshot<DocumentData>[]) => {
      targetSet.clear();
      for (const d of docs) {
        targetSet.add(d.id);
        mapById.set(d.id, mapOrderDoc(d));
      }
      for (const id of Array.from(mapById.keys())) {
        if (!readyIds.has(id) && !assignedIds.has(id) && !mineIds.has(id)) {
          mapById.delete(id);
        }
      }
      emit();
    };

    const unsub1 = onSnapshot(qReady, s => syncMap(readyIds, s.docs), handleSnapError);
    const unsub2 = onSnapshot(qAssigned, s => syncMap(assignedIds, s.docs), handleSnapError);
    const unsub3 = onSnapshot(qMine, s => syncMap(mineIds, s.docs), handleSnapError);

    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }

  const q =
    role === 'admin'
      ? query(collection(db, ORDERS_COLLECTION), limit(50))
      : query(collection(db, ORDERS_COLLECTION), where('customerUid', '==', uid), limit(50));

  return onSnapshot(
    q,
    snapshot => {
      const list = snapshot.docs.map(mapOrderDoc);
      list.sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
      onOrders(list);
    },
    error => {
      try {
        handleFirestoreError(error, OperationType.LIST, ORDERS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function updateOrderStatus(
  orderDocId: string,
  status: OrderStatus,
): Promise<void> {
  const path = `${ORDERS_COLLECTION}/${orderDocId}`;
  try {
    await updateDoc(doc(db, ORDERS_COLLECTION, orderDocId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function assignOrderToDriver(
  orderDocId: string,
  driverUid: string,
  driverName: string,
): Promise<void> {
  const path = `${ORDERS_COLLECTION}/${orderDocId}`;
  try {
    await updateDoc(doc(db, ORDERS_COLLECTION, orderDocId), {
      assignedDriverUid: driverUid,
      assignedDriverName: driverName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function driverClaimOrder(
  orderDocId: string,
  driverUid: string,
  driverName: string,
): Promise<void> {
  const path = `${ORDERS_COLLECTION}/${orderDocId}`;
  try {
    await updateDoc(doc(db, ORDERS_COLLECTION, orderDocId), {
      status: 'Out for Delivery',
      assignedDriverUid: driverUid,
      assignedDriverName: driverName.trim() || 'Delivery Partner',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function driverMarkDelivered(
  orderDocId: string,
  deliveryNote: string,
): Promise<void> {
  const path = `${ORDERS_COLLECTION}/${orderDocId}`;
  try {
    await updateDoc(doc(db, ORDERS_COLLECTION, orderDocId), {
      status: 'Delivered',
      deliveryNote: deliveryNote.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderDriverLocation(
  orderDocId: string,
  lat: number,
  lng: number,
): Promise<void> {
  const safeLat = Math.max(-90, Math.min(90, Number(lat)));
  const safeLng = Math.max(-180, Math.min(180, Number(lng)));
  const path = `${ORDERS_COLLECTION}/${orderDocId}`;
  try {
    await updateDoc(doc(db, ORDERS_COLLECTION, orderDocId), {
      driverLat: safeLat,
      driverLng: safeLng,
      hasLiveLocation: true,
      locationUpdatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAdminMembers(): Promise<AdminMember[]> {
  try {
    const snap = await getDocs(query(collection(db, ADMINS_COLLECTION), limit(25)));
    return snap.docs.map(d => ({
      uid: d.id,
      email: String(d.data().email || ''),
      role: (d.data().role as AdminMember['role']) || 'store_manager',
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ADMINS_COLLECTION);
  }
}
