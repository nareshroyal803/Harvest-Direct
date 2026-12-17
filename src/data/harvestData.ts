import type {
  CartItem,
  ConfirmedOrder,
  CustomerProfile,
  Farmer,
  Product,
  ProductCategory,
  SellerAccountDetails,
} from '../types';

export const CART_STORAGE_KEY = 'harvestdirect_cart_v1';
export const ORDERS_STORAGE_KEY = 'harvestdirect_orders_v1';
export const SELLER_ACCOUNT_STORAGE_KEY = 'harvestdirect_seller_account_v1';
export const CUSTOMER_PROFILE_STORAGE_KEY = 'harvestdirect_customer_profile_v1';

export const EMPTY_SELLER_ACCOUNT: SellerAccountDetails = {
  businessName: 'HarvestDirect',
  accountHolderName: '',
  upiId: '',
  bankName: '',
  accountNumber: '',
  ifscCode: '',
  paymentNote: '',
};

export const EMPTY_CUSTOMER_PROFILE: CustomerProfile = {
  name: '',
  phone: '',
  address: '',
};

export const HERO_IMAGE =
  'https://lh3.googleusercontent.com/aida/ALJJyrDQSctgoSdSyu_U9ARUatWRkVHibRpQg4pA07niY2zH5p3R2dCW1IdGYXr7sNSJQ8qJkivbvWfT9Q9LGN-wf_L74v-SNPRT0fviEFj5FzyDKrNKRW_-7j8tYEj4iCm13o1ubVWQ0FNIoty5FOWVKtovdNwj7vliYjaYfxezAUPWguX6E0Q73TpEUWrND7Nuh2bf37yIFatu0miPgGn2EbSJDZp26m_ok40llPnnfmCYqMbv66Ru6b6fATT_rTE';

export const CATEGORIES: ProductCategory[] = ['All', 'Vegetables', 'Fruits', 'Grains & Dairy'];

export const PRODUCTS: Product[] = [
  {
    id: 'tomatoes',
    name: 'Organic Tomatoes',
    category: 'Vegetables',
    farm: 'Ramesh Farms, Kolar',
    price: 60,
    unit: 'kg',
    badge: 'Harvested Today',
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrBTO1_bz6BH5C1qK_T1bZHR1Q1JlJTrKIeOSXtcTn0MRdsIjLYx8dJm6mOdpA0yFkOrKEuwuvwbbKg6qTLlOsWR7jh2RcarjlXunxOoWGhCbTUqVqkJG17gD7uaNNQ_ONcGW7rx_VKLNE47-sehQbAHgKaQg-KlGQhLpiZ5ih0fyU9yq5NwbPeNyuLzFS1XEVVIUQD6zw44tvTrMv3RslRt_uFKU0f4-2HKbZEjNBO_hEtmH12B2V4',
  },
  {
    id: 'mangoes',
    name: 'Alphonso Mangoes',
    category: 'Fruits',
    farm: 'Suresh Orchards, Ratnagiri',
    price: 320,
    unit: 'kg',
    badge: 'Harvested Today',
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrAy5cCygMuqHjOGjXYtL3w38oX-9l1yj90K8p_hziwQ5MTGtbrMW9MZcvBeOK3AgxIscMzwR9P4Xg1806G4monQjR9sAg89EbTvLknRpHao-SOi9ZTl0hm9CG9bPxBAillxxeJFJsEbxn0jfy89i0haV0saQcPRkTy5MBH_AkFfy3tergIf2SuJZcdhRVapqAQHjBtGnJvj_-UILKuVaJvRq6P0b42btQW6cfFfleUR0avq7O33AA',
  },
  {
    id: 'spinach',
    name: 'Farm Fresh Spinach',
    category: 'Vegetables',
    farm: 'Lakshmi Greens, Hosur',
    price: 45,
    unit: 'kg',
    badge: 'Harvested Today',
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrCt6bT-CW8S9IkSu2KLpMmh6FmVz-77F2cc55s0WUOW7GPmtj_8mtxrECpaKWYE3OTB3wOuNpuGKXq7IE3199zUlElgtWLx0Y3W2QSTV6aESKTX11VpSPmDrA1D0J6jGCPBzxd6tAS_Xj6Ka8jhDjQ4-eWYg1ws5r6n3Bvaerr0U77N15wkUzNh8Ad5ma95bYQ45y6ep8mUPWgttDCxnTRxEdNxsaXeptyk68AacJ2FSwiPXLIJ',
  },
  {
    id: 'honey',
    name: 'Raw Honey',
    category: 'Grains & Dairy',
    farm: 'Kavita Apiary, Coorg',
    price: 420,
    unit: 'kg',
    badge: 'Harvested Today',
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrDTWfEdY_mms7cHX117xBqyCzl65ajh5PqaeWVMTL7nuSd0LVcFKd_JohY7_xrxnPayacejtciqjVasm5LXvTj-frVgW31ZSkvljmQ3-_IvuaUP3Qk8lR8RcrAFzunUQXOxWlw0dCU0_RiFUTrWzOeLDuyprAsVhrSaVdXoVObinNyxg-sy819QS_LwaRBdr3szx1AootkRCFcDCVApGa4VlQ0M-04gjU-WW35LMW0NuXnJR8I',
  },
  {
    id: 'potatoes',
    name: 'Baby Red Potatoes',
    category: 'Vegetables',
    farm: 'Ramesh Farms, Kolar',
    price: 52,
    unit: 'kg',
    badge: 'Harvested Today',
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrAKGlggsR-zCRbRn2ut5f5y8bOYNgderM3TZBH7cHMUcA0dx-xp77P_iQ6nEMxdDtN9VBn_eRIxsElVQESF3eMprAVkaT4YavxcVP8BPrbU0xxcKiEcF1wNjiIYYNdYY6-TBmK_CcZ-h7ac-FlwAA8H7JHVclbwVCjUGqKkZS88V_rySNUIaXf4zYlj44OmzBOHV0ERJ6AxKQArkEfAnayHkZNRT8fqhR5c9AXZ5QhCqn7YziiC-dMN',
  },
  {
    id: 'okra',
    name: 'Tender Green Okra',
    category: 'Vegetables',
    farm: 'Lakshmi Greens, Hosur',
    price: 58,
    unit: 'kg',
    badge: 'Harvested Today',
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrByWrI4HswykgBX_Nj6x5NfKtB6aatswxbS1aEJcaAdzguj02S3tCWK8UhgJUKVKtfA-3axBtG4DT0bKEJn8-krwaKheEOkgsZvoEAzoAuM9EWPXGx1slvzZftdhRASeyOa9osd6DiJ4IlN7AwU0L8UnY0TYhIVI5B17-RapcJ4VJVDjrQCpz6JJx5tFbpuszUYVVazNlMaYUAW3L5LB-MLNs5k-ZyQlD_Mu7v3OYxomqJb',
  },
  {
    id: 'millet',
    name: 'Organic Foxtail Millet',
    category: 'Grains & Dairy',
    farm: 'Kavita Farmstead, Coorg',
    price: 140,
    unit: 'kg',
    badge: 'Harvested Today',
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrBAgW7--BBFMypnXHMXHqPtyo3OwUzc5qkWkftt_xYxBDdc3v18GK4DCfv5naf_C4PDugITSgPgoBdRkirvUhmmgN8h0OHog55VrbD3h5KknwGpchdRQ0SkbkgNynfQ9nE8yMymjhXa-mCFCRoh1zQ_wO2MYDNysQbLW-JSwUGAjAZFhtCgamIruV1c88XEbDF66_LT6Quji7kRQ12ojH-xfYux6wV7FavMDUCsuAagE9qPEco4',
  },
  {
    id: 'ghee',
    name: 'A2 Bilona Cow Ghee',
    category: 'Grains & Dairy',
    farm: 'Kavita Farmstead, Coorg',
    price: 890,
    unit: 'kg',
    badge: 'Harvested Today',
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrCdyibnk9Yx5mICbC7Jb-7Yzxla2Z3fMo_cI9FhK82zo41YgbkiBD0GONGbGeaSGmTzFyuOzlY1yQkeZlgxtfR-uOUBTFFJAnw7ZJY534yehNG2VD9-U1Ba1ZYWKAWrO_uGMrJ64tSgU5mQXWBOp1Q8EvzlpuxyBNgObe0rpF-k79UAHG2OdL7PDK4QZStvyMpL9uAYDClX8yxs2KupnYCYvJ1fWAP5UppmrJu0AySa2ItE',
  },
  {
    id: 'bananas',
    name: 'Elaichi Bananas',
    category: 'Fruits',
    farm: 'Suresh Orchards, Ratnagiri',
    price: 85,
    unit: 'kg',
    badge: 'Harvested Today',
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrBVvojSU201QECaA1PJIPeMt3ctf8yWjcT4ru1YYT0WTfXbwYfmL55pkNqU8Vpr8iAK--MsDpVHbjNC7iEFSR737wgDJ0h5PZyQBo2ilzJPBrQqPoeoEJXP5g-kyD8qe-xxzwl1nAAGADI3JTUmZFLEqcAOJUtWxsTopfb8nsmIUIBIa_VDYALazBpPOLr5GUhS0a04gMvrqAvhDV2_yXRPZy-7oZpw6qyseRIWf_KC_MhqpDywZw',
  },
];

export const FEATURED_PRODUCT_IDS = ['tomatoes', 'mangoes', 'spinach', 'honey'];

export const FEATURED_PRODUCTS: Product[] = FEATURED_PRODUCT_IDS.map(
  id => PRODUCTS.find(p => p.id === id)!,
);

export const DEFAULT_CART: CartItem[] = [
  {
    id: 'tomatoes',
    name: 'Organic Tomatoes',
    farm: 'Ramesh Farms, Kolar',
    price: 60,
    unit: 'kg',
    qty: 2,
    image: PRODUCTS[0].image,
  },
  {
    id: 'mangoes',
    name: 'Alphonso Mangoes',
    farm: 'Suresh Orchards, Ratnagiri',
    price: 320,
    unit: 'kg',
    qty: 1,
    image: PRODUCTS[1].image,
  },
  {
    id: 'honey',
    name: 'Raw Honey',
    farm: 'Kavita Apiary, Coorg',
    price: 420,
    unit: 'kg',
    qty: 1,
    image: PRODUCTS[3].image,
  },
];

export const HOW_IT_WORKS = [
  {
    icon: 'agriculture',
    title: '1. Farmers harvest daily',
    desc: 'Partner growers pick ripe vegetables, fruits, and greens every morning at sunrise.',
  },
  {
    icon: 'storefront',
    title: '2. You order directly',
    desc: 'Choose seasonal produce straight from named local farms with transparent pricing.',
  },
  {
    icon: 'local_shipping',
    title: '3. Same-day doorstep delivery',
    desc: 'Packed at the farm gate and delivered to your kitchen before dinner.',
  },
];

export const WHY_DIRECT = [
  {
    icon: 'payments',
    title: '100% Fair Farmer Pay',
    desc: 'Growers receive 88% of every rupee spent—far above wholesale mandi rates.',
  },
  {
    icon: 'handshake',
    title: 'Zero Middlemen',
    desc: 'No brokers or multi-day warehouse markups between the soil and your table.',
  },
  {
    icon: 'wb_sunny',
    title: 'Harvested Today',
    desc: 'Picked the same morning your order ships for peak nutrition and flavor.',
  },
];

export const FARMERS: Farmer[] = [
  {
    id: 'ramesh',
    name: 'Ramesh Gowda',
    location: 'Kolar, Karnataka',
    badge: 'Natural Farming',
    crops: 'Organic Tomatoes, Baby Red Potatoes',
    story:
      'Cultivating 6 acres with zero synthetic pesticides for 18 years. Ramesh harvests every morning at 5:30 AM so his tomatoes reach kitchens vine-sweet.',
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrBCsse4AYO85NUJTJ6ZqU3tomchEp-HZ_Xu6_KqCnU-rm3eO39fOVAcujQwzFNRUx9ZByDm4EGbArOAk1O56Ls1YaijuKsiTlKZinLJT9nquvcYfMWLoiYxLkt8Ggctb0xJiRsegA982TjDOYgLxGh_AmdzDbd-TJv7hwWolu9g_VEslujz4pN29C3rJGYmbz8mcP331DQj1zoJsQOQglWz1UOizg-qVQNwT5_1Q-CqO0YsBcokye0',
    farmFilterKeyword: 'Ramesh Farms',
  },
  {
    id: 'lakshmi',
    name: 'Lakshmi Devi',
    location: 'Hosur, Tamil Nadu',
    badge: 'Zero-Chemical',
    crops: 'Farm Fresh Spinach, Tender Green Okra',
    story:
      'Lakshmi leads a women-led collective growing leafy greens using vermicompost and rainwater harvesting, keeping every rupee of earnings in the village.',
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrBfReUcCtKMrEp_9WG8fBL-2RoZKIjUtUI6lCVyx8DtBEcfzoabtxLcwXnpymHALv1HUivP42CPrpzh8gRAejkT3jVp1TzeWgY_UwHEwXOH7YU3E9SlgxRHq5kgFX2fxk4nm7kLex9vI9XwnHfjvG_nXQB3A15Fz778GawiFjI2xkg2lIUOUhSm2eEVIuxMzSzrIBPmwT6jXswSfH1JHGkm6msQf5cHtKLD6SatYmaRtXvGLrDjzsAZgg',
    farmFilterKeyword: 'Lakshmi Greens',
  },
  {
    id: 'suresh',
    name: 'Suresh Naik',
    location: 'Ratnagiri, Maharashtra',
    badge: 'Regenerative Orchard',
    crops: 'Alphonso Mangoes, Elaichi Bananas',
    story:
      'Third-generation orchardist growing naturally ripened Alphonso mangoes in coastal laterite soil without carbide or artificial wax.',
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrAh4jxJJeZbHvZ4twvUhJhyRJ9YwvnygK7RPyr3zy7A8vVIQ68_VVH-Axj-CUgY6I6osmYQeA2rTA0ELSddA2t0JD_jSbWZeVr4csyf6pXDP0JRyhxyZEJU9kU_wlH9t6ev2YTxUKLEq27_tajJpcxzFmzO8YaAMF-KMuhcl23DQid-sZcoqIF8oDLEO3BnA6zHvgXhvh8WuE0O4yA7ywPKMjtGkO_p9ObZXfeiP0aXm0i_g_T2JbE',
    farmFilterKeyword: 'Suresh Orchards',
  },
  {
    id: 'kavita',
    name: 'Kavita Hegde',
    location: 'Coorg, Karnataka',
    badge: 'Heirloom & A2 Dairy',
    crops: 'Raw Honey, Foxtail Millet, A2 Cow Ghee',
    story:
      'Raising native Malnad Gidda cows and forest-foraged bees alongside rain-fed millets to preserve traditional slow-churned nutrition.',
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrDUg_KA9kFCOJTLD6zE0S9iPHcmdNJqE7b3AazvpIe_nViRGvFyl9L9MGHpA2PG-XAa6hKsJ4dAApCOpFClP9P9904WAtCim8t1A2c_1w3kWedKH74ZNqSfeErDXr-lQIzLUX6X4jMW_C_uQ088J42VpZbnhQZH0HMqWIHSAdC0oAyz7dsWT1fRlmOvSlRWKwd9J8TkqNGISHMCdT53Qsfjzl5m98Lmj4aw6Wu0N8a7exgqDk7yydA',
    farmFilterKeyword: 'Kavita',
  },
];

export function readCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return DEFAULT_CART;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_CART;
  } catch {
    return DEFAULT_CART;
  }
}

export function writeCart(cart: CartItem[]): void {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Ignore storage quota errors
  }
}

export function readSellerAccount(): SellerAccountDetails {
  try {
    const raw = localStorage.getItem(SELLER_ACCOUNT_STORAGE_KEY);
    if (!raw) return EMPTY_SELLER_ACCOUNT;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? { ...EMPTY_SELLER_ACCOUNT, ...parsed }
      : EMPTY_SELLER_ACCOUNT;
  } catch {
    return EMPTY_SELLER_ACCOUNT;
  }
}

export function writeSellerAccount(details: SellerAccountDetails): void {
  try {
    localStorage.setItem(SELLER_ACCOUNT_STORAGE_KEY, JSON.stringify(details));
  } catch {
    // Ignore storage quota errors
  }
}

export function hasConfiguredSellerAccount(details: SellerAccountDetails): boolean {
  return Boolean(
    details.upiId.trim() ||
      (details.accountHolderName.trim() && details.accountNumber.trim() && details.ifscCode.trim()),
  );
}

export function readCustomerProfile(): CustomerProfile {
  try {
    const raw = localStorage.getItem(CUSTOMER_PROFILE_STORAGE_KEY);
    if (!raw) return EMPTY_CUSTOMER_PROFILE;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? { ...EMPTY_CUSTOMER_PROFILE, ...parsed }
      : EMPTY_CUSTOMER_PROFILE;
  } catch {
    return EMPTY_CUSTOMER_PROFILE;
  }
}

export function writeCustomerProfile(profile: CustomerProfile): void {
  try {
    localStorage.setItem(CUSTOMER_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function readOrders(): ConfirmedOrder[] {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeOrders(orders: ConfirmedOrder[]): void {
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage quota errors
  }
}

