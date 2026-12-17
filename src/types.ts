export type PageRoute = 'home' | 'marketplace' | 'farmers' | 'account' | 'cart';

export type ProductCategory = 'All' | 'Vegetables' | 'Fruits' | 'Grains & Dairy';

export interface Product {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'All'>;
  farm: string;
  price: number;
  unit: string;
  badge: string;
  image: string;
  inStock?: boolean;
}

export interface CartItem {
  id: string;
  name: string;
  farm: string;
  price: number;
  unit: string;
  qty: number;
  image: string;
}

export interface Farmer {
  id: string;
  name: string;
  location: string;
  badge: string;
  crops: string;
  story: string;
  image: string;
  farmFilterKeyword: string;
}

export type PaymentMethod = 'UPI' | 'Bank Transfer' | 'Cash on Delivery';

export type OrderStatus =
  | 'Confirmed'
  | 'Harvested'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface SellerAccountDetails {
  businessName: string;
  accountHolderName: string;
  upiId: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  paymentNote: string;
  updatedAt?: string;
}

export interface CustomerProfile {
  name: string;
  phone: string;
  address: string;
}

export interface ConfirmedOrder {
  id?: string;
  orderId: string;
  customerUid?: string;
  name: string;
  phone: string;
  address: string;
  subtotal?: number;
  deliveryFee?: number;
  total: number;
  farmerPayout: number;
  payment: PaymentMethod;
  paymentReference?: string;
  itemsSummary?: string;
  itemCount: number;
  status: OrderStatus;
  assignedDriverUid?: string;
  assignedDriverName?: string;
  deliveryNote?: string;
  driverLat?: number;
  driverLng?: number;
  hasLiveLocation?: boolean;
  locationUpdatedAt?: string;
  placedAt: string;
  createdAtMs?: number;
}

export interface DriverMember {
  uid: string;
  name: string;
  phone: string;
  vehicle: string;
  active: boolean;
}

export interface AdminMember {
  uid: string;
  email: string;
  role: 'owner' | 'store_manager';
}
