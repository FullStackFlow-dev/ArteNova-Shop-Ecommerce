import { PRODUCTS, STORE_INFO } from '../constants';
import {
  computeStockAlert,
  getProductLowStockThreshold,
  getProductStockLevel,
} from '../utils/stockUtils';
import {
  ActiveSession,
  AdminCart,
  AdminOrder,
  AnalyticsEvent,
  Catalog,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductStatus,
  SeoGeoConfig,
  StoreSettings,
  UserProfile,
} from '../types';

export const LOCAL_STORE_EVENT = 'artenova-local-store-updated';

const KEYS = {
  products: 'artenova_local_products_v3',
  catalogs: 'artenova_local_catalogs_v3',
  orders: 'artenova_local_orders_v1',
  carts: 'artenova_local_carts_v1',
  users: 'artenova_local_users_v1',
  settings: 'artenova_local_settings_v1',
  seoGeo: 'artenova_local_seogeo_v1',
  analytics: 'artenova_local_analytics_v1',
  sessions: 'artenova_local_sessions_v1',
};

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(LOCAL_STORE_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function hasLocalProductsOverride(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(KEYS.products) !== null;
}

export function getDefaultSeededProducts(): Product[] {
  const now = new Date().toISOString();
  return PRODUCTS.map((p, idx) => {
    const stock = getProductStockLevel(p, idx % 4 === 0 ? 4 : 18);
    const lowStockThreshold = getProductLowStockThreshold(p);
    return {
      ...p,
      id: p.id.startsWith('prod-') ? p.id : `prod-${p.id}`,
      catalogId:
        p.catalogId ||
        (p.isDeal
          ? 'cat-offres-semaine'
          : p.category === 'Chaussures'
          ? 'cat-sneakers-urbain'
          : p.category === 'Accessoires'
          ? 'cat-maroquinerie-luxe'
          : 'cat-tenues-senateur'),
      sku: p.sku || `AN-${p.category.slice(0, 3).toUpperCase()}-${String(idx + 1).padStart(3, '0')}`,
      images: p.images && p.images.length > 0 ? p.images : [p.image],
      stock,
      lowStockThreshold,
      stockAlert: computeStockAlert(stock, lowStockThreshold),
      status: p.status ?? ('active' as ProductStatus),
      createdAt: p.createdAt ?? now,
      updatedAt: p.updatedAt ?? now,
    };
  });
}

export function getLocalProducts(): Product[] {
  const saved = readJson<Product[] | null>(KEYS.products, null);
  if (!saved) return [];
  return saved
    .filter(
      (p) =>
        !/^prod-(prod-)?\d+$/.test(p.id) &&
        !String(p.image ?? '').includes('images.unsplash.com')
    )
    .map((p) => {
      const stock = getProductStockLevel(p);
      const lowStockThreshold = getProductLowStockThreshold(p);
      return {
        ...p,
        stock,
        lowStockThreshold,
        stockAlert: computeStockAlert(stock, lowStockThreshold),
      };
    });
}

export function setLocalProducts(products: Product[]): void {
  writeJson(KEYS.products, products);
}

export function getLocalCatalogs(fallback: Catalog[] = []): Catalog[] {
  const saved = readJson<Catalog[] | null>(KEYS.catalogs, null);
  return saved ?? fallback;
}

export function setLocalCatalogs(catalogs: Catalog[]): void {
  writeJson(KEYS.catalogs, catalogs);
}

export function hasLocalCatalogsOverride(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(KEYS.catalogs) !== null;
}

export function getLocalOrders(): AdminOrder[] {
  return readJson<AdminOrder[]>(KEYS.orders, []);
}

export function setLocalOrders(orders: AdminOrder[]): void {
  writeJson(KEYS.orders, orders);
}

export function appendLocalOrder(order: AdminOrder): void {
  const existing = getLocalOrders();
  setLocalOrders([order, ...existing.filter((o) => o.id !== order.id)].slice(0, 200));
}

export function updateLocalOrder(
  orderId: string,
  updates: { status?: OrderStatus; paymentStatus?: PaymentStatus; notes?: string }
): void {
  const list = getLocalOrders().map((o) =>
    o.id === orderId
      ? {
          ...o,
          ...(updates.status ? { status: updates.status } : {}),
          ...(updates.paymentStatus ? { paymentStatus: updates.paymentStatus } : {}),
          ...(typeof updates.notes === 'string' ? { notes: updates.notes } : {}),
          updatedAt: new Date().toISOString(),
        }
      : o
  );
  setLocalOrders(list);
}

export function deleteLocalOrder(orderId: string): void {
  setLocalOrders(getLocalOrders().filter((o) => o.id !== orderId));
}

export function getLocalCarts(): AdminCart[] {
  return readJson<AdminCart[]>(KEYS.carts, []);
}

export function setLocalCarts(carts: AdminCart[]): void {
  writeJson(KEYS.carts, carts);
}

export function upsertLocalCart(cart: AdminCart): void {
  const list = getLocalCarts().filter((c) => c.id !== cart.id);
  setLocalCarts([cart, ...list].slice(0, 100));
}

export function getLocalUsers(): UserProfile[] {
  return readJson<UserProfile[]>(KEYS.users, []);
}

export function setLocalUsers(users: UserProfile[]): void {
  writeJson(KEYS.users, users);
}

export function getLocalStoreSettings(): StoreSettings | null {
  return readJson<StoreSettings | null>(KEYS.settings, null);
}

export function saveLocalStoreSettings(settings: StoreSettings): void {
  writeJson(KEYS.settings, {
    ...settings,
    updatedAt: new Date().toISOString(),
  });
}

export function getLocalSeoGeoConfig(): SeoGeoConfig | null {
  return readJson<SeoGeoConfig | null>(KEYS.seoGeo, null);
}

export function saveLocalSeoGeoConfig(config: SeoGeoConfig): void {
  writeJson(KEYS.seoGeo, {
    ...config,
    updatedAt: new Date().toISOString(),
  });
}

export function getLocalAnalyticsEvents(): AnalyticsEvent[] {
  return readJson<AnalyticsEvent[]>(KEYS.analytics, []);
}

export function appendLocalAnalyticsEvent(evt: AnalyticsEvent): void {
  const list = getLocalAnalyticsEvents();
  writeJson(KEYS.analytics, [evt, ...list].slice(0, 200));
}

export function getLocalActiveSessions(): ActiveSession[] {
  return readJson<ActiveSession[]>(KEYS.sessions, []);
}

export function upsertLocalActiveSession(session: ActiveSession): void {
  const list = getLocalActiveSessions().filter((s) => s.sessionId !== session.sessionId);
  writeJson(KEYS.sessions, [session, ...list].slice(0, 50));
}

export function getDefaultStoreSettings(): StoreSettings {
  return {
    name: STORE_INFO.name,
    tagline: STORE_INFO.tagline,
    phone: STORE_INFO.phone,
    email: STORE_INFO.email,
    hours: STORE_INFO.hours,
    location: STORE_INFO.location,
    freeShippingThreshold: 0,
    estimatedMarginPercent: 38,
  };
}
