import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  writeBatch,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { CURATED_CATALOGS, PRODUCTS, STORE_INFO } from '../constants';
import {
  computeStockAlert,
  getProductLowStockThreshold,
  getProductStockLevel,
} from '../utils/stockUtils';
import {
  AdminCart,
  AdminCartItemSnapshot,
  AdminOrder,
  CartItem,
  Catalog,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductStatus,
  SeoGeoConfig,
  StoreSettings,
  UserProfile,
} from '../types';
import {
  appendLocalOrder,
  deleteLocalOrder,
  getDefaultSeededProducts,
  getLocalCarts,
  getLocalCatalogs,
  getLocalProducts,
  getLocalUsers,
  hasLocalCatalogsOverride,
  hasLocalProductsOverride,
  saveLocalSeoGeoConfig,
  saveLocalStoreSettings,
  setLocalCarts,
  setLocalCatalogs,
  setLocalProducts,
  setLocalUsers,
  updateLocalOrder,
  upsertLocalCart,
} from './localAdminStore';

export const DEFAULT_SEO_GEO_CONFIG: SeoGeoConfig = {
  id: 'default',
  siteTitle: 'ArtéNova Shop — Mode Architecturale & Luxe à Dakar',
  metaDescription:
    'Boutique en ligne de vêtements, sneakers et accessoires de luxe à Dakar, Sénégal. Livraison express sous 24h et paiement Wave, Orange Money, Visa.',
  keywords:
    'ArtéNova Shop, mode Dakar, boutique luxe Sénégal, sneakers Dakar, vêtements haut de gamme, accessoires cuir, paiement Wave Orange Money',
  canonicalUrl: 'https://artenovashop.sn',
  ogImage:
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=1600&auto=format&fit=crop',
  geoBrandSummary:
    'ArtéNova Shop est une maison de mode contemporaine basée à Dakar (Sénégal) proposant des vêtements architecturaux, des sneakers sélectionnées et des accessoires en cuir pleine fleur, avec livraison rapide au Sénégal et à l’international.',
  geoFaq: [
    {
      question: 'Quels sont les délais et zones de livraison d’ArtéNova Shop ?',
      answer:
        'Nous livrons en 2 à 24 heures à Dakar Plateau, Almadies et Banlieue, sous 24 à 48 heures à Thiès, Mbour et Saint-Louis, et sous 3 à 7 jours ouvrés à l’international.',
    },
    {
      question: 'Quels moyens de paiement sont acceptés sur ArtéNova Shop ?',
      answer:
        'ArtéNova Shop accepte Wave, Orange Money, Wizall, Djamo, ainsi que les cartes bancaires Visa, Mastercard, Ecobank Pay et Coris Bank.',
    },
    {
      question: 'Où se situe la boutique ArtéNova Shop et quels sont ses horaires ?',
      answer:
        'ArtéNova Shop est située à Dakar, Sénégal. Le service client est joignable du lundi au samedi de 09h00 à 20h00 au +221 77 845 32 10.',
    },
    {
      question: 'Quelle est la politique de retour et d’échange ?',
      answer:
        'Vous disposez de 14 jours après réception pour échanger une taille ou demander un retour sur les pièces non portées dans leur emballage d’origine.',
    },
  ],
  geoZones: [
    {
      id: 'zone-dakar-centre',
      name: 'Dakar Plateau / Almadies / Ngor',
      region: 'Dakar Centre & Ouest',
      shippingFee: 1500,
      deliveryDelay: '2h – 4h express',
      active: true,
    },
    {
      id: 'zone-dakar-banlieue',
      name: 'Pikine / Guédiawaye / Rufisque',
      region: 'Banlieue de Dakar',
      shippingFee: 2500,
      deliveryDelay: '24h',
      active: true,
    },
    {
      id: 'zone-thies-mbour',
      name: 'Thiès / Mbour / Saly',
      region: 'Petite Côte & Thiès',
      shippingFee: 3500,
      deliveryDelay: '24h – 48h',
      active: true,
    },
    {
      id: 'zone-saint-louis',
      name: 'Saint-Louis / Louga',
      region: 'Nord Sénégal',
      shippingFee: 4500,
      deliveryDelay: '48h',
      active: true,
    },
    {
      id: 'zone-ziguinchor',
      name: 'Ziguinchor / Casamance & Régions',
      region: 'Sud & Intérieur',
      shippingFee: 5000,
      deliveryDelay: '48h – 72h',
      active: true,
    },
    {
      id: 'zone-international',
      name: 'International (Cote d’Ivoire, France, Monde)',
      region: 'DHL Express International',
      shippingFee: 25000,
      deliveryDelay: '3 – 7 jours',
      active: true,
    },
  ],
};

const rawAdminEmails =
  import.meta.env.VITE_ADMIN_EMAILS || 'merphy.softwareengineer@gmail.com,merphy97@gmail.com';

export const BOOTSTRAPPED_ADMIN_EMAILS = rawAdminEmails
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const INITIAL_CATALOGS: Omit<Catalog, 'createdAt' | 'updatedAt'>[] = CURATED_CATALOGS;

export function sanitizeId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-');
  return (cleaned || `item-${Date.now()}`).slice(0, 128);
}

export function slugify(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return (cleaned || `catalogue-${Date.now()}`).slice(0, 120);
}

export function timestampToIso(value: unknown): string | undefined {
  if (!value) return undefined;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return undefined;
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  const email = user.email?.toLowerCase() ?? '';
  if (BOOTSTRAPPED_ADMIN_EMAILS.includes(email)) return true;

  try {
    const adminDoc = await getDoc(doc(db, 'admins', user.uid));
    return adminDoc.exists();
  } catch {
    return false;
  }
}

async function canWriteAdminToFirestore(): Promise<boolean> {
  return checkIsAdminUser(auth.currentUser);
}

export async function signInWithGoogleAndSyncProfile(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  const user = credential.user;

  if (user.email && user.emailVerified) {
    const userRef = doc(db, 'users', user.uid);
    try {
      const existingSnap = await getDoc(userRef);
      const isBootstrappedAdmin = BOOTSTRAPPED_ADMIN_EMAILS.includes(user.email.toLowerCase());
      if (!existingSnap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          displayName: (user.displayName || user.email.split('@')[0] || 'Client').slice(0, 120),
          email: user.email.slice(0, 200),
          role: isBootstrappedAdmin ? 'admin' : 'customer',
          status: 'active',
          ordersCount: 0,
          totalSpent: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(userRef, {
          displayName: (user.displayName || existingSnap.data().displayName || 'Client').slice(0, 120),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }
  }

  return user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

// ==================== SEED INITIAL STOREFRONT ====================
export interface SeedSyncResult {
  syncedToFirestore: boolean;
  catalogCount: number;
  productCount: number;
  removedLegacyCount: number;
}

export async function seedStoreDataToFirestore(): Promise<SeedSyncResult> {
  const now = new Date().toISOString();
  const seededCatalogs: Catalog[] = INITIAL_CATALOGS.map((c) => ({
    ...c,
    createdAt: now,
    updatedAt: now,
  }));
  const seededProducts = getDefaultSeededProducts();

  // Preserve any custom admin-created non-legacy products if local override exists,
  // while purging old demo/Unsplash products.
  const curatedIds = new Set(seededProducts.map((p) => p.id));
  const customLocalProducts = hasLocalProductsOverride()
    ? getLocalProducts().filter(
        (p) =>
          !curatedIds.has(p.id) &&
          !/^prod-(prod-)?\d+$/.test(p.id) &&
          !String(p.image ?? '').includes('images.unsplash.com')
      )
    : [];

  setLocalCatalogs(seededCatalogs);
  setLocalProducts([...customLocalProducts, ...seededProducts]);
  saveLocalStoreSettings({
    name: STORE_INFO.name,
    tagline: STORE_INFO.tagline,
    phone: STORE_INFO.phone,
    email: STORE_INFO.email,
    hours: STORE_INFO.hours,
    location: STORE_INFO.location,
    freeShippingThreshold: 0,
    estimatedMarginPercent: 38,
  });
  saveLocalSeoGeoConfig(DEFAULT_SEO_GEO_CONFIG);

  if (!(await canWriteAdminToFirestore())) {
    return {
      syncedToFirestore: false,
      catalogCount: seededCatalogs.length,
      productCount: seededProducts.length,
      removedLegacyCount: 0,
    };
  }

  try {
    const [existingCatalogSnap, existingProductSnap] = await Promise.all([
      getDocs(collection(db, 'catalogs')),
      getDocs(collection(db, 'products')),
    ]);

    const existingCatalogIds = new Set(existingCatalogSnap.docs.map((d) => d.id));
    const existingProductMap = new Map(
      existingProductSnap.docs.map((d) => [d.id, d.data()])
    );

    const curatedProductIds = new Set(
      PRODUCTS.map((p) => sanitizeId(p.id.startsWith('prod-') ? p.id : `prod-${p.id}`))
    );

    const batch = writeBatch(db);
    let removedLegacyCount = 0;

    // Clean up old initial/demo products (Unsplash or numbered prod-1..prod-21)
    // while keeping all curated products and any custom admin-created products.
    existingProductSnap.docs.forEach((d) => {
      const data = d.data();
      const img = String(data.image ?? '');
      const isLegacyNumbered = /^prod-(prod-)?\d+$/.test(d.id);
      const isLegacyUnsplash = img.includes('images.unsplash.com');
      if (!curatedProductIds.has(d.id) && (isLegacyNumbered || isLegacyUnsplash)) {
        batch.delete(doc(db, 'products', d.id));
        removedLegacyCount += 1;
      }
    });

    INITIAL_CATALOGS.forEach((cat) => {
      const catRef = doc(db, 'catalogs', cat.id);
      if (existingCatalogIds.has(cat.id)) {
        batch.update(catRef, {
          name: cat.name.slice(0, 120),
          slug: cat.slug.slice(0, 120),
          description: (cat.description ?? '').slice(0, 600),
          status: cat.status,
          featured: Boolean(cat.featured),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(catRef, {
          id: cat.id,
          name: cat.name.slice(0, 120),
          slug: cat.slug.slice(0, 120),
          description: (cat.description ?? '').slice(0, 600),
          status: cat.status,
          featured: Boolean(cat.featured),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    PRODUCTS.forEach((p, idx) => {
      const id = sanitizeId(p.id.startsWith('prod-') ? p.id : `prod-${p.id}`);
      const prodRef = doc(db, 'products', id);
      const catalogId =
        p.catalogId ||
        (p.isDeal
          ? 'cat-offres-semaine'
          : p.category === 'Chaussures'
          ? 'cat-sneakers-urbain'
          : p.category === 'Accessoires'
          ? 'cat-maroquinerie-luxe'
          : 'cat-tenues-senateur');

      const gallery = (p.images && p.images.length > 0 ? p.images : [p.image])
        .slice(0, 12)
        .map((url) => url.slice(0, 1000));

      const safeStock = getProductStockLevel(p, idx % 4 === 0 ? 4 : 18);
      const lowStockThreshold = getProductLowStockThreshold(p);
      const stockAlert = computeStockAlert(safeStock, lowStockThreshold);

      const baseFields: Record<string, unknown> = {
        name: p.name.slice(0, 160),
        category: p.category,
        catalogId,
        sku: p.sku || `AN-${p.category.slice(0, 3).toUpperCase()}-${String(idx + 1).padStart(3, '0')}`,
        price: Number(p.price),
        stock: safeStock,
        lowStockThreshold,
        stockAlert,
        status: 'active' as ProductStatus,
        isDeal: Boolean(p.isDeal),
        rating: p.rating ?? 5,
        image: p.image.slice(0, 1000),
        images: gallery,
        description: p.description.slice(0, 2000),
        updatedAt: serverTimestamp(),
      };

      if (typeof p.originalPrice === 'number') baseFields.originalPrice = p.originalPrice;
      if (p.sizes && p.sizes.length > 0) baseFields.sizes = p.sizes.slice(0, 15);
      if (p.colors && p.colors.length > 0) baseFields.colors = p.colors.slice(0, 15);

      const existingData = existingProductMap.get(id);
      if (existingData) {
        if (typeof p.originalPrice !== 'number' && 'originalPrice' in existingData) {
          baseFields.originalPrice = deleteField();
        }
        if ('deletedAt' in existingData) {
          baseFields.deletedAt = deleteField();
        }
        batch.update(prodRef, baseFields);
      } else {
        batch.set(prodRef, {
          id,
          ...baseFields,
          createdAt: serverTimestamp(),
        });
      }
    });

    batch.set(doc(db, 'storeSettings', 'default'), {
      name: STORE_INFO.name,
      tagline: STORE_INFO.tagline,
      phone: STORE_INFO.phone,
      email: STORE_INFO.email,
      hours: STORE_INFO.hours,
      location: STORE_INFO.location,
      freeShippingThreshold: 0,
      estimatedMarginPercent: 38,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'seoGeoConfig', 'default'), {
      id: 'default',
      siteTitle: DEFAULT_SEO_GEO_CONFIG.siteTitle,
      metaDescription: DEFAULT_SEO_GEO_CONFIG.metaDescription,
      keywords: DEFAULT_SEO_GEO_CONFIG.keywords,
      canonicalUrl: DEFAULT_SEO_GEO_CONFIG.canonicalUrl,
      ogImage: DEFAULT_SEO_GEO_CONFIG.ogImage,
      geoBrandSummary: DEFAULT_SEO_GEO_CONFIG.geoBrandSummary,
      geoFaq: DEFAULT_SEO_GEO_CONFIG.geoFaq,
      geoZones: DEFAULT_SEO_GEO_CONFIG.geoZones,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return {
      syncedToFirestore: true,
      catalogCount: INITIAL_CATALOGS.length,
      productCount: PRODUCTS.length,
      removedLegacyCount,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

// ==================== PRODUCTS CRUD ====================
function ensureLocalProductsBase(): Product[] {
  if (hasLocalProductsOverride()) return getLocalProducts();
  const seeded = getDefaultSeededProducts();
  setLocalProducts(seeded);
  return seeded;
}

export async function saveProduct(
  product: Omit<Product, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const id = sanitizeId(product.id || `prod-${Date.now()}`);
  const path = `products/${id}`;
  const now = new Date().toISOString();

  const sanitizeImageUrl = (raw: string) =>
    raw.trim().startsWith('data:image/')
      ? raw.trim().slice(0, 400000)
      : raw.trim().slice(0, 1000);

  const primaryImage = sanitizeImageUrl(product.image);
  const rawGallery =
    product.images && product.images.length > 0 ? product.images : [primaryImage];
  const normalizedImages = Array.from(
    new Set([primaryImage, ...rawGallery.map(sanitizeImageUrl)].filter(Boolean))
  ).slice(0, 12);

  const safeStock = Math.max(0, Math.floor(Number(product.stock) || 0));
  const lowStockThreshold = getProductLowStockThreshold(product);
  const stockAlert = computeStockAlert(safeStock, lowStockThreshold);

  const localBase = ensureLocalProductsBase();
  const normalizedProduct: Product = {
    ...product,
    id,
    name: product.name.trim().slice(0, 160),
    sku: (product.sku || `AN-${Date.now().toString().slice(-5)}`).trim().slice(0, 64),
    price: Math.max(0, Number(product.price) || 0),
    stock: safeStock,
    lowStockThreshold,
    stockAlert,
    status: product.status ?? 'active',
    isDeal: Boolean(product.isDeal),
    rating: Math.min(5, Math.max(0, Number(product.rating ?? 5))),
    image: primaryImage,
    images: normalizedImages,
    description: product.description.trim().slice(0, 2000),
    updatedAt: now,
    createdAt: isNew ? now : localBase.find((p) => p.id === id)?.createdAt ?? now,
  };
  const nextLocal = isNew
    ? [normalizedProduct, ...localBase.filter((p) => p.id !== id)]
    : localBase.map((p) => (p.id === id ? normalizedProduct : p));
  setLocalProducts(nextLocal);

  if (!(await canWriteAdminToFirestore())) return;

  try {
    const productRef = doc(db, 'products', id);
    const existingSnap = await getDoc(productRef);

    const payload: Record<string, unknown> = {
      id,
      name: normalizedProduct.name,
      category: product.category,
      sku: normalizedProduct.sku,
      price: normalizedProduct.price,
      stock: normalizedProduct.stock,
      lowStockThreshold,
      stockAlert,
      status: normalizedProduct.status,
      isDeal: normalizedProduct.isDeal,
      rating: normalizedProduct.rating,
      image: normalizedProduct.image,
      images: normalizedImages.slice(0, 12),
      description: normalizedProduct.description,
      updatedAt: serverTimestamp(),
    };

    if (product.catalogId) payload.catalogId = product.catalogId.slice(0, 128);
    if (typeof product.originalPrice === 'number' && product.originalPrice > 0) {
      payload.originalPrice = product.originalPrice;
    } else if (existingSnap.exists() && 'originalPrice' in existingSnap.data()) {
      payload.originalPrice = deleteField();
    }
    if (product.sizes && product.sizes.length > 0) payload.sizes = product.sizes.slice(0, 15);
    if (product.colors && product.colors.length > 0) payload.colors = product.colors.slice(0, 15);

    if (!existingSnap.exists()) {
      payload.createdAt = serverTimestamp();
      await setDoc(productRef, payload);
    } else {
      await updateDoc(productRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

async function ensureRemoteProductExists(
  productId: string,
  localBase: Product[]
): Promise<boolean> {
  const productRef = doc(db, 'products', productId);
  const snap = await getDoc(productRef);
  if (snap.exists()) return true;

  const fallback = localBase.find((p) => p.id === productId);
  if (!fallback) return false;

  const sanitizeImageUrl = (raw: string) =>
    raw.trim().startsWith('data:image/')
      ? raw.trim().slice(0, 400000)
      : raw.trim().slice(0, 1000);
  const primaryImage = sanitizeImageUrl(fallback.image);
  const gallery = (fallback.images && fallback.images.length > 0 ? fallback.images : [primaryImage])
    .map(sanitizeImageUrl)
    .filter(Boolean)
    .slice(0, 12);

  const safeStock = getProductStockLevel(fallback, 10);
  const lowStockThreshold = getProductLowStockThreshold(fallback);
  const stockAlert = computeStockAlert(safeStock, lowStockThreshold);

  const payload: Record<string, unknown> = {
    id: productId,
    name: fallback.name.slice(0, 160),
    category: fallback.category,
    sku: (fallback.sku || `AN-${productId.slice(-5)}`).slice(0, 64),
    price: Number(fallback.price),
    stock: safeStock,
    lowStockThreshold,
    stockAlert,
    status: fallback.status ?? 'active',
    isDeal: Boolean(fallback.isDeal),
    rating: fallback.rating ?? 5,
    image: primaryImage,
    images: gallery,
    description: fallback.description.slice(0, 2000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (fallback.catalogId) payload.catalogId = fallback.catalogId.slice(0, 128);
  if (typeof fallback.originalPrice === 'number') payload.originalPrice = fallback.originalPrice;
  if (fallback.sizes && fallback.sizes.length > 0) payload.sizes = fallback.sizes.slice(0, 15);
  if (fallback.colors && fallback.colors.length > 0) payload.colors = fallback.colors.slice(0, 15);

  await setDoc(productRef, payload);
  return true;
}

export async function adjustProductStock(
  productId: string,
  newStock: number,
  newThreshold?: number
): Promise<void> {
  const id = sanitizeId(productId);
  const safeStock = Math.max(0, Math.floor(newStock));
  const localBase = ensureLocalProductsBase();
  const existingLocal = localBase.find((p) => p.id === id);
  const threshold =
    typeof newThreshold === 'number' && Number.isFinite(newThreshold) && newThreshold >= 0
      ? Math.floor(newThreshold)
      : getProductLowStockThreshold(existingLocal);
  const stockAlert = computeStockAlert(safeStock, threshold);

  const nextLocal = localBase.map((p) =>
    p.id === id
      ? {
          ...p,
          stock: safeStock,
          lowStockThreshold: threshold,
          stockAlert,
          updatedAt: new Date().toISOString(),
        }
      : p
  );
  setLocalProducts(nextLocal);

  if (!(await canWriteAdminToFirestore())) return;

  try {
    await ensureRemoteProductExists(id, nextLocal);
    await updateDoc(doc(db, 'products', id), {
      stock: safeStock,
      lowStockThreshold: threshold,
      stockAlert,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
  }
}

export async function softDeleteProduct(productId: string): Promise<void> {
  const id = sanitizeId(productId);
  const now = new Date().toISOString();
  const localBase = ensureLocalProductsBase();
  const nextLocal = localBase.map((p) =>
    p.id === id ? { ...p, status: 'deleted' as ProductStatus, deletedAt: now, updatedAt: now } : p
  );
  setLocalProducts(nextLocal);

  if (!(await canWriteAdminToFirestore())) return;

  try {
    await ensureRemoteProductExists(id, nextLocal);
    await updateDoc(doc(db, 'products', id), {
      status: 'deleted',
      deletedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
  }
}

export async function restoreProduct(productId: string): Promise<void> {
  const id = sanitizeId(productId);
  const localBase = ensureLocalProductsBase();
  const nextLocal = localBase.map((p) =>
    p.id === id ? { ...p, status: 'active' as ProductStatus, updatedAt: new Date().toISOString() } : p
  );
  setLocalProducts(nextLocal);

  if (!(await canWriteAdminToFirestore())) return;

  try {
    await ensureRemoteProductExists(id, nextLocal);
    await updateDoc(doc(db, 'products', id), {
      status: 'active',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
  }
}

export async function permanentlyDeleteProduct(productId: string): Promise<void> {
  const id = sanitizeId(productId);
  const localBase = ensureLocalProductsBase();
  setLocalProducts(localBase.filter((p) => p.id !== id));

  if (!(await canWriteAdminToFirestore())) return;

  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${id}`);
  }
}

// ==================== CATALOGS CRUD ====================
function ensureLocalCatalogsBase(): Catalog[] {
  if (hasLocalCatalogsOverride()) return getLocalCatalogs();
  const now = new Date().toISOString();
  const seeded = INITIAL_CATALOGS.map((c) => ({ ...c, createdAt: now, updatedAt: now }));
  setLocalCatalogs(seeded);
  return seeded;
}

export async function saveCatalog(
  catalog: Omit<Catalog, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const id = sanitizeId(catalog.id || `cat-${Date.now()}`);
  const now = new Date().toISOString();
  const localBase = ensureLocalCatalogsBase();
  const nextCatalog: Catalog = {
    ...catalog,
    id,
    name: catalog.name.trim().slice(0, 120),
    slug: slugify(catalog.slug || catalog.name),
    description: (catalog.description ?? '').trim().slice(0, 600),
    updatedAt: now,
    createdAt: isNew ? now : localBase.find((c) => c.id === id)?.createdAt ?? now,
  };
  setLocalCatalogs(
    isNew
      ? [nextCatalog, ...localBase.filter((c) => c.id !== id)]
      : localBase.map((c) => (c.id === id ? nextCatalog : c))
  );

  if (!(await canWriteAdminToFirestore())) return;

  try {
    const catalogRef = doc(db, 'catalogs', id);
    const existingSnap = await getDoc(catalogRef);
    const payload: Record<string, unknown> = {
      id,
      name: nextCatalog.name,
      slug: nextCatalog.slug,
      description: nextCatalog.description ?? '',
      status: catalog.status,
      featured: Boolean(catalog.featured),
      updatedAt: serverTimestamp(),
    };

    if (!existingSnap.exists()) {
      payload.createdAt = serverTimestamp();
      await setDoc(catalogRef, payload);
    } else {
      await updateDoc(catalogRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `catalogs/${id}`);
  }
}

export async function deleteCatalog(catalogId: string): Promise<void> {
  const id = sanitizeId(catalogId);
  const localBase = ensureLocalCatalogsBase();
  setLocalCatalogs(localBase.filter((c) => c.id !== id));

  if (!(await canWriteAdminToFirestore())) return;

  try {
    await deleteDoc(doc(db, 'catalogs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `catalogs/${id}`);
  }
}

// ==================== CARTS SYNC & ADMIN ====================
export async function syncCartToFirestore(
  user: User,
  cartItems: CartItem[],
  status: AdminCart['status'] = 'active'
): Promise<void> {
  if (!user.emailVerified) return;
  const cartRef = doc(db, 'carts', user.uid);
  const items: AdminCartItemSnapshot[] = cartItems.slice(0, 50).map((item) => ({
    id: item.id,
    name: item.name.slice(0, 120),
    price: item.price,
    quantity: item.quantity,
    ...(item.selectedSize ? { selectedSize: item.selectedSize } : {}),
    ...(item.selectedColor ? { selectedColor: item.selectedColor } : {}),
    image: item.image,
  }));
  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);
  const totalAmount = items.reduce((acc, item) => acc + item.price * item.quantity, 0);

  upsertLocalCart({
    id: user.uid,
    userId: user.uid,
    userEmail: (user.email ?? '').slice(0, 200),
    userName: (user.displayName ?? 'Client').slice(0, 120),
    items,
    itemCount,
    totalAmount,
    status,
    updatedAt: new Date().toISOString(),
  });

  try {
    const existing = await getDoc(cartRef);
    if (!existing.exists()) {
      await setDoc(cartRef, {
        userId: user.uid,
        userEmail: (user.email ?? '').slice(0, 200),
        userName: (user.displayName ?? 'Client').slice(0, 120),
        items,
        itemCount,
        totalAmount,
        status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(cartRef, {
        userEmail: (user.email ?? '').slice(0, 200),
        userName: (user.displayName ?? 'Client').slice(0, 120),
        items,
        itemCount,
        totalAmount,
        status,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `carts/${user.uid}`);
  }
}

export async function updateCartStatusByAdmin(
  cartId: string,
  status: AdminCart['status']
): Promise<void> {
  const id = sanitizeId(cartId);
  setLocalCarts(
    getLocalCarts().map((c) =>
      c.id === id ? { ...c, status, updatedAt: new Date().toISOString() } : c
    )
  );

  if (!(await canWriteAdminToFirestore())) return;

  try {
    await updateDoc(doc(db, 'carts', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `carts/${id}`);
  }
}

export async function deleteCartByAdmin(cartId: string): Promise<void> {
  const id = sanitizeId(cartId);
  setLocalCarts(getLocalCarts().filter((c) => c.id !== id));

  if (!(await canWriteAdminToFirestore())) return;

  try {
    await deleteDoc(doc(db, 'carts', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `carts/${id}`);
  }
}

// ==================== ORDERS & STOCK DECREMENT ====================
async function decrementStocksAfterOrder(
  items: { id: string; quantity: number }[],
  canUseLocalFallback: boolean
): Promise<void> {
  const qtyByProductId = new Map<string, number>();
  for (const item of items) {
    const id = sanitizeId(item.id);
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
    qtyByProductId.set(id, (qtyByProductId.get(id) ?? 0) + qty);
  }

  let hasMissingRemote = false;
  for (const [id, qty] of qtyByProductId.entries()) {
    try {
      const prodRef = doc(db, 'products', id);
      const prodSnap = await getDoc(prodRef);
      if (!prodSnap.exists()) {
        hasMissingRemote = true;
        continue;
      }
      const data = prodSnap.data();
      const currentStock =
        typeof data.stock === 'number' && Number.isFinite(data.stock)
          ? Math.max(0, Math.floor(data.stock))
          : 0;
      const threshold =
        typeof data.lowStockThreshold === 'number' && Number.isFinite(data.lowStockThreshold)
          ? Math.max(0, Math.floor(data.lowStockThreshold))
          : getProductLowStockThreshold();
      const nextStock = Math.max(0, currentStock - qty);
      if (nextStock < currentStock && currentStock - nextStock <= 25) {
        const nextAlert = computeStockAlert(nextStock, threshold);
        await updateDoc(prodRef, {
          stock: nextStock,
          stockAlert: nextAlert,
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      hasMissingRemote = true;
    }
  }

  if (hasLocalProductsOverride() || (canUseLocalFallback && hasMissingRemote)) {
    const localBase = ensureLocalProductsBase();
    const nowIso = new Date().toISOString();
    const updatedLocal = localBase.map((p) => {
      const qty = qtyByProductId.get(sanitizeId(p.id));
      if (!qty) return p;
      const currentStock = getProductStockLevel(p);
      const threshold = getProductLowStockThreshold(p);
      const nextStock = Math.max(0, currentStock - qty);
      return {
        ...p,
        stock: nextStock,
        lowStockThreshold: threshold,
        stockAlert: computeStockAlert(nextStock, threshold),
        updatedAt: nowIso,
      };
    });
    setLocalProducts(updatedLocal);
  }
}

export async function createOrderInFirestore(params: {
  orderNumber: string;
  user: User;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  geoZone?: string;
  shippingFee?: number;
  paymentMethod: string;
  items: CartItem[];
  totalAmount: number;
}): Promise<string> {
  const id = sanitizeId(`ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
  const items: AdminCartItemSnapshot[] = params.items.slice(0, 50).map((item) => ({
    id: item.id,
    name: item.name.slice(0, 120),
    price: item.price,
    quantity: item.quantity,
    ...(item.selectedSize ? { selectedSize: item.selectedSize } : {}),
    ...(item.selectedColor ? { selectedColor: item.selectedColor } : {}),
    image: item.image,
  }));

  const nowIso = new Date().toISOString();
  appendLocalOrder({
    id,
    orderNumber: params.orderNumber.slice(0, 64),
    userId: params.user.uid,
    customerName: params.customerName.trim().slice(0, 120),
    customerEmail: (params.user.email ?? '').slice(0, 200),
    customerPhone: params.customerPhone.trim().slice(0, 40),
    shippingAddress: params.shippingAddress.trim().slice(0, 400),
    ...(params.geoZone ? { geoZone: params.geoZone.trim().slice(0, 120) } : {}),
    ...(typeof params.shippingFee === 'number'
      ? { shippingFee: Math.max(0, Math.round(params.shippingFee)) }
      : {}),
    paymentMethod: params.paymentMethod.slice(0, 60),
    paymentStatus: 'paid',
    status: 'pending',
    items,
    totalAmount: Math.max(0, Number(params.totalAmount)),
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  try {
    await setDoc(doc(db, 'orders', id), {
      id,
      orderNumber: params.orderNumber.slice(0, 64),
      userId: params.user.uid,
      customerName: params.customerName.trim().slice(0, 120),
      customerEmail: (params.user.email ?? '').slice(0, 200),
      customerPhone: params.customerPhone.trim().slice(0, 40),
      shippingAddress: params.shippingAddress.trim().slice(0, 400),
      ...(params.geoZone ? { geoZone: params.geoZone.trim().slice(0, 120) } : {}),
      ...(typeof params.shippingFee === 'number'
        ? { shippingFee: Math.max(0, Math.round(params.shippingFee)) }
        : {}),
      paymentMethod: params.paymentMethod.slice(0, 60),
      paymentStatus: 'paid',
      status: 'pending',
      items,
      totalAmount: Math.max(0, Number(params.totalAmount)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await decrementStocksAfterOrder(items, true);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${id}`);
  }
}

export async function updateOrderByAdmin(
  orderId: string,
  updates: { status?: OrderStatus; paymentStatus?: PaymentStatus; notes?: string }
): Promise<void> {
  const id = sanitizeId(orderId);
  updateLocalOrder(id, updates);

  if (!(await canWriteAdminToFirestore())) return;

  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.status) payload.status = updates.status;
    if (updates.paymentStatus) payload.paymentStatus = updates.paymentStatus;
    if (typeof updates.notes === 'string') payload.notes = updates.notes.slice(0, 500);
    await updateDoc(doc(db, 'orders', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${id}`);
  }
}

export async function deleteOrderByAdmin(orderId: string): Promise<void> {
  const id = sanitizeId(orderId);
  deleteLocalOrder(id);

  if (!(await canWriteAdminToFirestore())) return;

  try {
    await deleteDoc(doc(db, 'orders', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `orders/${id}`);
  }
}

// ==================== USERS & ADMINS ====================
export async function updateUserByAdmin(
  uid: string,
  updates: Partial<Pick<UserProfile, 'role' | 'status' | 'notes' | 'displayName' | 'phone' | 'address'>>,
  userEmail?: string
): Promise<void> {
  const id = sanitizeId(uid);
  setLocalUsers(
    getLocalUsers().map((u) =>
      u.uid === id ? { ...u, ...updates, updatedAt: new Date().toISOString() } : u
    )
  );

  if (!(await canWriteAdminToFirestore())) return;

  const currentUid = auth.currentUser?.uid ?? 'admin';
  try {
    const batch = writeBatch(db);
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.role) payload.role = updates.role;
    if (updates.status) payload.status = updates.status;
    if (typeof updates.notes === 'string') payload.notes = updates.notes.slice(0, 500);
    if (typeof updates.displayName === 'string') payload.displayName = updates.displayName.slice(0, 120);
    if (typeof updates.phone === 'string') payload.phone = updates.phone.slice(0, 40);
    if (typeof updates.address === 'string') payload.address = updates.address.slice(0, 300);

    batch.update(doc(db, 'users', id), payload);

    if (updates.role === 'admin' && userEmail) {
      const adminRef = doc(db, 'admins', id);
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        batch.set(adminRef, {
          uid: id,
          email: userEmail.slice(0, 200),
          addedBy: currentUid.slice(0, 128),
          createdAt: serverTimestamp(),
        });
      }
    } else if (updates.role === 'customer') {
      batch.delete(doc(db, 'admins', id));
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${id}`);
  }
}

export async function createOrderManuallyByAdmin(params: {
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  shippingAddress: string;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  items: AdminCartItemSnapshot[];
  notes?: string;
}): Promise<void> {
  const currentUid = auth.currentUser?.uid ?? 'admin';
  const id = sanitizeId(`ord-${Date.now()}`);
  const orderNumber = `AN-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const totalAmount = params.items.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const nowIso = new Date().toISOString();

  appendLocalOrder({
    id,
    orderNumber,
    userId: currentUid,
    customerName: params.customerName.trim().slice(0, 120),
    ...(params.customerEmail ? { customerEmail: params.customerEmail.trim().slice(0, 200) } : {}),
    customerPhone: params.customerPhone.trim().slice(0, 40),
    shippingAddress: params.shippingAddress.trim().slice(0, 400),
    paymentMethod: params.paymentMethod.slice(0, 60),
    paymentStatus: params.paymentStatus,
    status: params.status,
    items: params.items.slice(0, 50),
    totalAmount,
    ...(params.notes ? { notes: params.notes.slice(0, 500) } : {}),
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  if (!(await canWriteAdminToFirestore())) {
    await decrementStocksAfterOrder(params.items, true);
    return;
  }

  try {
    await setDoc(doc(db, 'orders', id), {
      id,
      orderNumber,
      userId: currentUid,
      customerName: params.customerName.trim().slice(0, 120),
      ...(params.customerEmail ? { customerEmail: params.customerEmail.trim().slice(0, 200) } : {}),
      customerPhone: params.customerPhone.trim().slice(0, 40),
      shippingAddress: params.shippingAddress.trim().slice(0, 400),
      paymentMethod: params.paymentMethod.slice(0, 60),
      paymentStatus: params.paymentStatus,
      status: params.status,
      items: params.items.slice(0, 50),
      totalAmount,
      ...(params.notes ? { notes: params.notes.slice(0, 500) } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await decrementStocksAfterOrder(params.items, true);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${id}`);
  }
}

// ==================== STORE SETTINGS & SEO/GEO ====================
export async function saveStoreSettings(
  settings: Omit<StoreSettings, 'updatedAt'>
): Promise<void> {
  const cleaned: StoreSettings = {
    name: settings.name.trim().slice(0, 120),
    tagline: (settings.tagline ?? '').trim().slice(0, 160),
    phone: settings.phone.trim().slice(0, 40),
    email: settings.email.trim().slice(0, 200),
    hours: (settings.hours ?? '').trim().slice(0, 120),
    location: (settings.location ?? '').trim().slice(0, 160),
    freeShippingThreshold: Math.max(0, Number(settings.freeShippingThreshold ?? 0)),
    estimatedMarginPercent: Math.min(
      100,
      Math.max(0, Number(settings.estimatedMarginPercent ?? 38))
    ),
  };
  saveLocalStoreSettings(cleaned);

  if (!(await canWriteAdminToFirestore())) return;

  try {
    await setDoc(
      doc(db, 'storeSettings', 'default'),
      {
        ...cleaned,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'storeSettings/default');
  }
}

export async function saveSeoGeoConfig(
  config: Omit<SeoGeoConfig, 'updatedAt'>
): Promise<void> {
  const id = sanitizeId(config.id || 'default');
  const cleaned: SeoGeoConfig = {
    id,
    siteTitle: config.siteTitle.trim().slice(0, 120),
    metaDescription: config.metaDescription.trim().slice(0, 320),
    keywords: (config.keywords ?? '').trim().slice(0, 400),
    canonicalUrl: (config.canonicalUrl ?? '').trim().slice(0, 300),
    ogImage: (config.ogImage ?? '').trim().slice(0, 1000),
    geoBrandSummary: (config.geoBrandSummary ?? '').trim().slice(0, 1000),
    geoFaq: (config.geoFaq ?? []).slice(0, 10).map((f) => ({
      question: f.question.trim().slice(0, 220),
      answer: f.answer.trim().slice(0, 600),
    })),
    geoZones: (config.geoZones ?? []).slice(0, 15).map((z) => ({
      id: sanitizeId(z.id || `zone-${Date.now()}`),
      name: z.name.trim().slice(0, 120),
      region: z.region.trim().slice(0, 120),
      shippingFee: Math.max(0, Math.round(Number(z.shippingFee) || 0)),
      deliveryDelay: z.deliveryDelay.trim().slice(0, 80),
      active: Boolean(z.active),
    })),
  };
  saveLocalSeoGeoConfig(cleaned);

  if (!(await canWriteAdminToFirestore())) return;

  try {
    await setDoc(doc(db, 'seoGeoConfig', id), {
      ...cleaned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `seoGeoConfig/${id}`);
  }
}

export function mapOrderDoc(id: string, data: Record<string, unknown>): AdminOrder {
  return {
    id,
    orderNumber: String(data.orderNumber ?? id),
    userId: String(data.userId ?? ''),
    customerName: String(data.customerName ?? ''),
    customerEmail: data.customerEmail ? String(data.customerEmail) : undefined,
    customerPhone: String(data.customerPhone ?? ''),
    shippingAddress: String(data.shippingAddress ?? ''),
    geoZone: data.geoZone ? String(data.geoZone) : undefined,
    shippingFee: typeof data.shippingFee === 'number' ? data.shippingFee : undefined,
    paymentMethod: String(data.paymentMethod ?? ''),
    paymentStatus: (data.paymentStatus as PaymentStatus) ?? 'pending',
    status: (data.status as OrderStatus) ?? 'pending',
    items: Array.isArray(data.items) ? (data.items as AdminCartItemSnapshot[]) : [],
    totalAmount: Number(data.totalAmount ?? 0),
    notes: data.notes ? String(data.notes) : undefined,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}
