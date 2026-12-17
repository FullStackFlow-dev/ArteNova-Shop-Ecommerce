import { useEffect, useMemo, useState, FormEvent } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Boxes,
  FolderKanban,
  Users,
  ShoppingBag,
  Settings,
  Store,
  Plus,
  Search,
  Trash2,
  RotateCcw,
  Edit3,
  AlertTriangle,
  CheckCircle2,
  Database,
  Menu,
  X,
  Minus,
  BarChart3,
  Globe,
  Lock,
  Sun,
  Moon,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import {
  ActiveSession,
  AdminCart,
  AdminOrder,
  AnalyticsEvent,
  Catalog,
  Category,
  OrderStatus,
  Product,
  SeoGeoConfig,
  StoreSettings,
  UserProfile,
} from '../../types';
import { PRODUCTS, STORE_INFO } from '../../constants';
import { formatPrice, getProductImageObjectPosition } from '../../utils/shopUtils';
import {
  computeStockAlert,
  DEFAULT_LOW_STOCK_THRESHOLD,
  getProductLowStockThreshold,
  getProductStockLevel,
  isProductAtOrBelowThreshold,
} from '../../utils/stockUtils';
import {
  DEFAULT_SEO_GEO_CONFIG,
  INITIAL_CATALOGS,
  adjustProductStock,
  createOrderManuallyByAdmin,
  deleteCartByAdmin,
  deleteCatalog,
  deleteOrderByAdmin,
  mapOrderDoc,
  permanentlyDeleteProduct,
  restoreProduct,
  saveCatalog,
  saveProduct,
  saveSeoGeoConfig,
  saveStoreSettings,
  seedStoreDataToFirestore,
  softDeleteProduct,
  timestampToIso,
  updateCartStatusByAdmin,
  updateOrderByAdmin,
  updateUserByAdmin,
} from '../../services/storeService';
import {
  LOCAL_STORE_EVENT,
  getDefaultSeededProducts,
  getLocalActiveSessions,
  getLocalAnalyticsEvents,
  getLocalCarts,
  getLocalCatalogs,
  getLocalOrders,
  getLocalProducts,
  getLocalSeoGeoConfig,
  getLocalStoreSettings,
  getLocalUsers,
  hasLocalCatalogsOverride,
  hasLocalProductsOverride,
} from '../../services/localAdminStore';
import AdminProductModal from './AdminProductModal';
import AdminCatalogModal from './AdminCatalogModal';
import AdminOrderModal from './AdminOrderModal';
import AdminAnalyticsView from './AdminAnalyticsView';
import AdminSeoGeoView from './AdminSeoGeoView';

type AdminTab =
  | 'overview'
  | 'analytics'
  | 'seo_geo'
  | 'orders'
  | 'products'
  | 'inventory'
  | 'catalogs'
  | 'users'
  | 'carts'
  | 'settings';

interface AdminDashboardProps {
  isAdmin: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExitAdmin: () => void;
  onLockAdmin: () => void;
  onNotify: (message: string) => void;
}

const ORDER_STATUS_LABELS: Record<OrderStatus, { label: string; style: string }> = {
  pending: {
    label: 'En attente',
    style: 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/60 dark:border-amber-800',
  },
  confirmed: {
    label: 'Confirmée',
    style: 'text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-300 dark:bg-blue-950/60 dark:border-blue-800',
  },
  processing: {
    label: 'En préparation',
    style: 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-950/60 dark:border-indigo-800',
  },
  shipped: {
    label: 'Expédiée',
    style: 'text-purple-700 bg-purple-50 border-purple-200 dark:text-purple-300 dark:bg-purple-950/60 dark:border-purple-800',
  },
  delivered: {
    label: 'Livrée',
    style: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/60 dark:border-emerald-800',
  },
  cancelled: {
    label: 'Annulée',
    style: 'text-red-700 bg-red-50 border-red-200 dark:text-red-300 dark:bg-red-950/60 dark:border-red-800',
  },
};

const AdminDashboard = ({
  isAdmin,
  theme,
  onToggleTheme,
  onExitAdmin,
  onLockAdmin,
  onNotify,
}: AdminDashboardProps) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Firestore synced collections
  const [products, setProducts] = useState<Product[]>([]);
  const [catalogs, setCatalogs] = useState<Catalog[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [carts, setCarts] = useState<AdminCart[]>([]);
  const [analyticsEvents, setAnalyticsEvents] = useState<AnalyticsEvent[]>([]);
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [seoGeoConfig, setSeoGeoConfig] = useState<SeoGeoConfig>(DEFAULT_SEO_GEO_CONFIG);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>({
    name: STORE_INFO.name,
    tagline: STORE_INFO.tagline,
    phone: STORE_INFO.phone,
    email: STORE_INFO.email,
    hours: STORE_INFO.hours,
    location: STORE_INFO.location,
    freeShippingThreshold: 0,
    estimatedMarginPercent: 38,
  });

  // Filters
  const [productFilter, setProductFilter] = useState<
    'all' | 'active' | 'draft' | 'low_stock' | 'deleted'
  >('all');
  const [productCategoryFilter, setProductCategoryFilter] = useState<Category>('Toutes');
  const [productCatalogFilter, setProductCatalogFilter] = useState<string>('all');
  const [productSearch, setProductSearch] = useState('');
  const [inventoryFilter, setInventoryFilter] = useState<'all' | 'low' | 'out'>('all');
  const [inventorySearch, setInventorySearch] = useState('');
  const [stockDrafts, setStockDrafts] = useState<Record<string, number>>({});
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'customer' | 'admin'>('all');

  // Modals
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [catalogModalOpen, setCatalogModalOpen] = useState(false);
  const [editingCatalog, setEditingCatalog] = useState<Catalog | null>(null);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<AdminOrder | null>(null);

  // Settings form
  const [savingSettings, setSavingSettings] = useState(false);

  // Sync local passcode-mode store & Firestore collections (no Google login required for admin console)
  useEffect(() => {
    const syncFromLocal = () => {
      if (!isAdmin) {
        if (hasLocalProductsOverride()) {
          setProducts(getLocalProducts());
        }
        if (hasLocalCatalogsOverride()) {
          setCatalogs(getLocalCatalogs());
        }
        setOrders(getLocalOrders());
        setUsers(getLocalUsers());
        setCarts(getLocalCarts());
        setAnalyticsEvents(getLocalAnalyticsEvents());
        setActiveSessions(getLocalActiveSessions());

        const localSettings = getLocalStoreSettings();
        if (localSettings) setStoreSettings(localSettings);

        const localSeo = getLocalSeoGeoConfig();
        if (localSeo) setSeoGeoConfig(localSeo);
      }
    };

    syncFromLocal();
    window.addEventListener(LOCAL_STORE_EVENT, syncFromLocal);

    setLoading(true);

    const unsubProducts = onSnapshot(
      query(collection(db, 'products'), orderBy('updatedAt', 'desc'), limit(150)),
      (snap) => {
        if (!isAdmin && hasLocalProductsOverride()) {
          setProducts(getLocalProducts());
          setLoading(false);
          return;
        }
        if (snap.empty) {
          setProducts(hasLocalProductsOverride() ? getLocalProducts() : getDefaultSeededProducts());
          setLoading(false);
          return;
        }
        const list: Product[] = snap.docs.map((d) => {
          const data = d.data();
          const images = Array.isArray(data.images)
            ? data.images.map((item) => String(item)).filter(Boolean)
            : undefined;
          return {
            id: d.id,
            name: String(data.name ?? ''),
            category: data.category,
            catalogId: data.catalogId ? String(data.catalogId) : undefined,
            sku: data.sku ? String(data.sku) : undefined,
            price: Number(data.price ?? 0),
            originalPrice:
              typeof data.originalPrice === 'number' ? data.originalPrice : undefined,
            stock: typeof data.stock === 'number' ? data.stock : 0,
            lowStockThreshold:
              typeof data.lowStockThreshold === 'number'
                ? data.lowStockThreshold
                : DEFAULT_LOW_STOCK_THRESHOLD,
            stockAlert: computeStockAlert(
              typeof data.stock === 'number' ? data.stock : 0,
              typeof data.lowStockThreshold === 'number'
                ? data.lowStockThreshold
                : DEFAULT_LOW_STOCK_THRESHOLD
            ),
            status: data.status ?? 'active',
            isDeal: Boolean(data.isDeal),
            rating: typeof data.rating === 'number' ? data.rating : 5,
            image: String(data.image ?? ''),
            images: images && images.length > 0 ? images : undefined,
            description: String(data.description ?? ''),
            sizes: Array.isArray(data.sizes) ? data.sizes : undefined,
            colors: Array.isArray(data.colors) ? data.colors : undefined,
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
            deletedAt: timestampToIso(data.deletedAt),
          };
        });
        const cleanedList = list.filter(
          (p) =>
            !/^prod-(prod-)?\d+$/.test(p.id) &&
            !p.image.includes('images.unsplash.com')
        );
        const usesCuratedAssets = cleanedList.some((p) =>
          p.image.startsWith('/assets/aistudio/')
        );
        if (!usesCuratedAssets && !hasLocalProductsOverride()) {
          setProducts(getDefaultSeededProducts());
          setLoading(false);
          return;
        }
        setProducts(cleanedList);
        setLoading(false);
      },
      () => {
        setProducts(hasLocalProductsOverride() ? getLocalProducts() : getDefaultSeededProducts());
        setLoading(false);
      }
    );

    const unsubCatalogs = onSnapshot(
      query(collection(db, 'catalogs'), limit(50)),
      (snap) => {
        if (!isAdmin && hasLocalCatalogsOverride()) {
          setCatalogs(getLocalCatalogs());
          return;
        }
        if (snap.empty) {
          setCatalogs(
            hasLocalCatalogsOverride()
              ? getLocalCatalogs()
              : INITIAL_CATALOGS.map((c) => ({ ...c }))
          );
          return;
        }
        const hasCuratedCatalogs = snap.docs.some((d) =>
          ['cat-tenues-senateur', 'cat-costumes-blazers', 'cat-sneakers-urbain'].includes(d.id)
        );
        if (!hasCuratedCatalogs && !hasLocalCatalogsOverride()) {
          setCatalogs(INITIAL_CATALOGS.map((c) => ({ ...c })));
          return;
        }
        setCatalogs(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name ?? ''),
              slug: String(data.slug ?? ''),
              description: data.description ? String(data.description) : undefined,
              status: data.status === 'draft' ? 'draft' : 'active',
              featured: Boolean(data.featured),
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          })
        );
      },
      () => {
        setCatalogs(
          hasLocalCatalogsOverride() ? getLocalCatalogs() : INITIAL_CATALOGS.map((c) => ({ ...c }))
        );
      }
    );

    const unsubSettings = onSnapshot(
      collection(db, 'storeSettings'),
      (snap) => {
        if (!isAdmin && getLocalStoreSettings()) return;
        const docSnap = snap.docs[0];
        if (docSnap) {
          const data = docSnap.data();
          setStoreSettings({
            name: String(data.name ?? STORE_INFO.name),
            tagline: data.tagline ? String(data.tagline) : STORE_INFO.tagline,
            phone: String(data.phone ?? STORE_INFO.phone),
            email: String(data.email ?? STORE_INFO.email),
            hours: data.hours ? String(data.hours) : STORE_INFO.hours,
            location: data.location ? String(data.location) : STORE_INFO.location,
            freeShippingThreshold:
              typeof data.freeShippingThreshold === 'number' ? data.freeShippingThreshold : 0,
            estimatedMarginPercent:
              typeof data.estimatedMarginPercent === 'number' ? data.estimatedMarginPercent : 38,
          });
        }
      },
      () => {
        const local = getLocalStoreSettings();
        if (local) setStoreSettings(local);
      }
    );

    const unsubSeoGeo = onSnapshot(
      query(collection(db, 'seoGeoConfig'), limit(5)),
      (snap) => {
        if (!isAdmin && getLocalSeoGeoConfig()) return;
        const docSnap = snap.docs[0];
        if (docSnap) {
          const data = docSnap.data();
          setSeoGeoConfig({
            id: String(data.id ?? docSnap.id),
            siteTitle: String(data.siteTitle ?? DEFAULT_SEO_GEO_CONFIG.siteTitle),
            metaDescription: String(
              data.metaDescription ?? DEFAULT_SEO_GEO_CONFIG.metaDescription
            ),
            keywords: data.keywords ? String(data.keywords) : DEFAULT_SEO_GEO_CONFIG.keywords,
            canonicalUrl: data.canonicalUrl
              ? String(data.canonicalUrl)
              : DEFAULT_SEO_GEO_CONFIG.canonicalUrl,
            ogImage: data.ogImage ? String(data.ogImage) : DEFAULT_SEO_GEO_CONFIG.ogImage,
            geoBrandSummary: data.geoBrandSummary
              ? String(data.geoBrandSummary)
              : DEFAULT_SEO_GEO_CONFIG.geoBrandSummary,
            geoFaq: Array.isArray(data.geoFaq)
              ? data.geoFaq
              : DEFAULT_SEO_GEO_CONFIG.geoFaq,
            geoZones: Array.isArray(data.geoZones)
              ? data.geoZones
              : DEFAULT_SEO_GEO_CONFIG.geoZones,
            updatedAt: timestampToIso(data.updatedAt),
          });
        }
      },
      () => {
        const local = getLocalSeoGeoConfig();
        if (local) setSeoGeoConfig(local);
      }
    );

    let unsubOrders: (() => void) | undefined;
    let unsubUsers: (() => void) | undefined;
    let unsubCarts: (() => void) | undefined;
    let unsubEvents: (() => void) | undefined;
    let unsubSessions: (() => void) | undefined;

    if (isAdmin) {
      unsubOrders = onSnapshot(
        query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100)),
        (snap) => {
          setOrders(snap.docs.map((d) => mapOrderDoc(d.id, d.data())));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
      );

      unsubUsers = onSnapshot(
        query(collection(db, 'users'), limit(100)),
        (snap) => {
          setUsers(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                uid: d.id,
                displayName: String(data.displayName ?? 'Utilisateur'),
                email: String(data.email ?? ''),
                phone: data.phone ? String(data.phone) : undefined,
                address: data.address ? String(data.address) : undefined,
                role: data.role === 'admin' ? 'admin' : 'customer',
                status: data.status === 'suspended' ? 'suspended' : 'active',
                notes: data.notes ? String(data.notes) : undefined,
                ordersCount: typeof data.ordersCount === 'number' ? data.ordersCount : 0,
                totalSpent: typeof data.totalSpent === 'number' ? data.totalSpent : 0,
                createdAt: timestampToIso(data.createdAt),
                updatedAt: timestampToIso(data.updatedAt),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      );

      unsubCarts = onSnapshot(
        query(collection(db, 'carts'), orderBy('updatedAt', 'desc'), limit(100)),
        (snap) => {
          setCarts(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                userId: String(data.userId ?? d.id),
                userEmail: data.userEmail ? String(data.userEmail) : undefined,
                userName: data.userName ? String(data.userName) : undefined,
                items: Array.isArray(data.items) ? data.items : [],
                itemCount: Number(data.itemCount ?? 0),
                totalAmount: Number(data.totalAmount ?? 0),
                status: data.status ?? 'active',
                createdAt: timestampToIso(data.createdAt),
                updatedAt: timestampToIso(data.updatedAt),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'carts')
      );

      unsubEvents = onSnapshot(
        query(collection(db, 'analyticsEvents'), orderBy('createdAt', 'desc'), limit(200)),
        (snap) => {
          setAnalyticsEvents(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                sessionId: String(data.sessionId ?? ''),
                type: data.type,
                page: data.page ? String(data.page) : undefined,
                productId: data.productId ? String(data.productId) : undefined,
                productName: data.productName ? String(data.productName) : undefined,
                category: data.category ? String(data.category) : undefined,
                amount: typeof data.amount === 'number' ? data.amount : undefined,
                searchQuery: data.searchQuery ? String(data.searchQuery) : undefined,
                source: data.source ?? 'Direct',
                device: data.device ?? 'Desktop',
                city: String(data.city ?? 'Dakar'),
                country: String(data.country ?? 'SN'),
                createdAt: timestampToIso(data.createdAt),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'analyticsEvents')
      );

      unsubSessions = onSnapshot(
        query(collection(db, 'activeSessions'), orderBy('lastSeenAt', 'desc'), limit(50)),
        (snap) => {
          setActiveSessions(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                sessionId: d.id,
                currentPage: String(data.currentPage ?? 'Accueil'),
                lastProduct: data.lastProduct ? String(data.lastProduct) : undefined,
                source: data.source ?? 'Direct',
                device: data.device ?? 'Desktop',
                city: String(data.city ?? 'Dakar'),
                country: String(data.country ?? 'SN'),
                lastSeenAt: timestampToIso(data.lastSeenAt),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'activeSessions')
      );
    }

    return () => {
      window.removeEventListener(LOCAL_STORE_EVENT, syncFromLocal);
      unsubProducts();
      unsubCatalogs();
      unsubSettings();
      unsubSeoGeo();
      unsubOrders?.();
      unsubUsers?.();
      unsubCarts?.();
      unsubEvents?.();
      unsubSessions?.();
    };
  }, [isAdmin]);

  // Derived metrics
  const activeProducts = useMemo(
    () => products.filter((p) => p.status !== 'deleted'),
    [products]
  );
  const deletedProducts = useMemo(
    () => products.filter((p) => p.status === 'deleted'),
    [products]
  );
  const lowStockProducts = useMemo(
    () => activeProducts.filter((p) => isProductAtOrBelowThreshold(p)),
    [activeProducts]
  );
  const catalogThresholdSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        linkedCount: number;
        alertProducts: Product[];
        outCount: number;
        lowOnlyCount: number;
        lowestStock: number | null;
      }
    >();
    catalogs.forEach((cat) => {
      const linked = activeProducts.filter((p) =>
        cat.id === 'cat-offres-semaine'
          ? p.catalogId === 'cat-offres-semaine' || p.isDeal
          : p.catalogId === cat.id
      );
      const alertProducts = linked.filter((p) => isProductAtOrBelowThreshold(p));
      const outCount = alertProducts.filter((p) => getProductStockLevel(p, 0) <= 0).length;
      const lowestStock =
        alertProducts.length > 0
          ? Math.min(...alertProducts.map((p) => getProductStockLevel(p, 0)))
          : null;
      map.set(cat.id, {
        linkedCount: linked.length,
        alertProducts,
        outCount,
        lowOnlyCount: alertProducts.length - outCount,
        lowestStock,
      });
    });
    return map;
  }, [catalogs, activeProducts]);
  const impactedCatalogsCount = useMemo(
    () =>
      Array.from(catalogThresholdSummaries.values()).filter(
        (entry) => entry.alertProducts.length > 0
      ).length,
    [catalogThresholdSummaries]
  );
  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'pending').length,
    [orders]
  );
  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'cancelled')
        .reduce((acc, o) => acc + o.totalAmount, 0),
    [orders]
  );
  const activeCarts = useMemo(
    () => carts.filter((c) => c.status === 'active' && c.itemCount > 0),
    [carts]
  );
  const liveSessionsCount = useMemo(() => {
    const fiveMinAgo = Date.now() - 5 * 60 * 1000;
    return activeSessions.filter((s) => {
      if (!s.lastSeenAt) return false;
      const t = new Date(s.lastSeenAt).getTime();
      return !Number.isNaN(t) && t >= fiveMinAgo;
    }).length;
  }, [activeSessions]);

  // Filtered lists
  const catalogNameById = useMemo(
    () => new Map(catalogs.map((c) => [c.id, c.name])),
    [catalogs]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const statusMatch =
        productFilter === 'all'
          ? true
          : productFilter === 'low_stock'
          ? isProductAtOrBelowThreshold(p)
          : p.status === productFilter;
      const categoryMatch =
        productCategoryFilter === 'Toutes' || p.category === productCategoryFilter;
      const catalogMatch =
        productCatalogFilter === 'all' ||
        (productCatalogFilter === 'cat-offres-semaine'
          ? p.catalogId === 'cat-offres-semaine' || p.isDeal
          : p.catalogId === productCatalogFilter);
      const q = productSearch.toLowerCase();
      const searchMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.sku ?? '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.catalogId ? (catalogNameById.get(p.catalogId) ?? '').toLowerCase().includes(q) : false);
      return statusMatch && categoryMatch && catalogMatch && searchMatch;
    });
  }, [
    products,
    productFilter,
    productCategoryFilter,
    productCatalogFilter,
    productSearch,
    catalogNameById,
  ]);

  const filteredInventory = useMemo(() => {
    return activeProducts.filter((p) => {
      const stockVal = getProductStockLevel(p, 0);
      const thresholdVal = getProductLowStockThreshold(p);
      const filterMatch =
        inventoryFilter === 'all'
          ? true
          : inventoryFilter === 'low'
          ? stockVal > 0 && stockVal <= thresholdVal
          : stockVal === 0;
      const q = inventorySearch.toLowerCase();
      const searchMatch =
        !q || p.name.toLowerCase().includes(q) || (p.sku ?? '').toLowerCase().includes(q);
      return filterMatch && searchMatch;
    });
  }, [activeProducts, inventoryFilter, inventorySearch]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const statusMatch = orderFilter === 'all' || o.status === orderFilter;
      const q = orderSearch.toLowerCase();
      const searchMatch =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q);
      return statusMatch && searchMatch;
    });
  }, [orders, orderFilter, orderSearch]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const roleMatch = userRoleFilter === 'all' || u.role === userRoleFilter;
      const q = userSearch.toLowerCase();
      const searchMatch =
        !q ||
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q);
      return roleMatch && searchMatch;
    });
  }, [users, userRoleFilter, userSearch]);

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      const res = await seedStoreDataToFirestore();
      if (res.syncedToFirestore) {
        onNotify(
          `Synchronisé dans Firestore : ${res.catalogCount} catalogues, ${res.productCount} produits${
            res.removedLegacyCount > 0
              ? ` (${res.removedLegacyCount} anciens produits supprimés)`
              : ''
          }.`
        );
      } else {
        onNotify(
          `Collections mises à jour localement (${res.catalogCount} catalogues, ${res.productCount} produits). Connectez-vous via Google dans la boutique pour écrire dans Firestore.`
        );
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erreur lors de la synchronisation.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveStoreSettings(storeSettings);
      onNotify('Paramètres de la boutique enregistrés.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSavingSettings(false);
    }
  };

  // Passcode-only admin access (Google Sign-In gate removed as requested)

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'overview', label: 'Accueil', icon: LayoutDashboard },
    {
      id: 'analytics',
      label: 'Analytique & CEO',
      icon: BarChart3,
      badge: liveSessionsCount || undefined,
    },
    { id: 'seo_geo', label: 'SEO & GEO', icon: Globe },
    { id: 'orders', label: 'Commandes', icon: ShoppingCart, badge: pendingOrdersCount || undefined },
    { id: 'products', label: 'Produits', icon: Package, badge: activeProducts.length || undefined },
    {
      id: 'inventory',
      label: 'Stocks',
      icon: Boxes,
      badge: lowStockProducts.length || undefined,
    },
    { id: 'catalogs', label: 'Catalogues', icon: FolderKanban },
    { id: 'users', label: 'Utilisateurs', icon: Users },
    { id: 'carts', label: 'Paniers', icon: ShoppingBag, badge: activeCarts.length || undefined },
    { id: 'settings', label: 'Paramètres', icon: Settings },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeTab)?.label ?? 'Accueil';

  return (
    <div className="min-h-screen bg-[#F6F6F7] dark:bg-[#0B0F17] text-neutral-900 dark:text-neutral-100 flex flex-col lg:flex-row font-sans transition-colors">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-[150] w-64 bg-[#1A1A1A] dark:bg-[#090D14] dark:border-r dark:border-neutral-800 text-neutral-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 border border-[#D4AF37] text-[#D4AF37] flex items-center justify-center font-serif text-lg">
              A
            </div>
            <div>
              <div className="text-sm font-semibold text-white">ArtéNova Console</div>
              <div className="text-[11px] text-neutral-400">Espace privé sécurisé</div>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-neutral-400 hover:text-white"
            aria-label="Fermer le menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-grow p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-white/12 text-white'
                    : 'text-neutral-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon size={16} className={isActive ? 'text-[#D4AF37]' : ''} />
                  {item.label}
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="text-[11px] tabular-nums text-neutral-300 bg-white/10 px-2 py-0.5 rounded">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          <button
            onClick={onExitAdmin}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-medium text-neutral-200 bg-white/10 hover:bg-[#D4AF37] hover:text-neutral-950 transition-colors"
          >
            <Store size={15} />
            Voir la boutique
          </button>

          <button
            onClick={onLockAdmin}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 transition-colors"
          >
            <Lock size={14} />
            Verrouiller & masquer
          </button>

          <div className="px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-neutral-400">
            <span className="truncate">Contrôle par mot de passe</span>
            <Lock size={13} className="text-[#D4AF37] shrink-0" />
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-grow flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="bg-white dark:bg-[#111827] border-b border-neutral-200 dark:border-neutral-800 px-4 sm:px-6 py-3 sm:py-3.5 flex items-center justify-between gap-3 sm:gap-4 sticky top-0 z-30 transition-colors">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Menu"
              className="lg:hidden p-2 -ml-1.5 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white shrink-0"
            >
              <Menu size={18} />
            </button>
            <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 truncate">
              <span className="font-medium text-neutral-900 dark:text-neutral-100 hidden sm:inline">
                ArtéNova Boutique
              </span>
              <span aria-hidden="true" className="hidden sm:inline">/</span>
              <span className="truncate font-medium sm:font-normal text-neutral-900 sm:text-inherit dark:text-neutral-100 dark:sm:text-inherit">
                {activeNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              className="px-2.5 sm:px-3 py-2 text-xs font-medium border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
              aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            >
              {theme === 'dark' ? (
                <Sun size={13} className="text-[#D4AF37]" />
              ) : (
                <Moon size={13} />
              )}
              <span className="hidden md:inline">{theme === 'dark' ? 'Clair' : 'Sombre'}</span>
            </button>
            <button
              onClick={onLockAdmin}
              className="px-2.5 sm:px-3 py-2 text-xs font-medium border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              title="Verrouiller la session et revenir à la boutique"
            >
              <Lock size={13} />
              <span className="hidden sm:inline">Verrouiller</span>
            </button>
            {products.length === 0 && (
              <button
                onClick={handleSeedCatalog}
                disabled={seeding}
                className="px-3 sm:px-3.5 py-2 text-xs font-medium border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                <Database size={14} />
                <span className="hidden sm:inline">
                  {seeding ? 'Synchronisation...' : 'Synchroniser catalogue'}
                </span>
              </button>
            )}
            <button
              onClick={() => {
                setEditingProduct(null);
                setProductModalOpen(true);
              }}
              className="px-3 sm:px-4 py-2 text-xs font-medium bg-neutral-900 dark:bg-[#D4AF37] text-white dark:text-neutral-950 rounded-md hover:bg-neutral-800 dark:hover:bg-[#E5C158] inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus size={14} />
              <span className="hidden sm:inline">Ajouter un produit</span>
              <span className="sm:hidden">Ajouter</span>
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
          {/* ==================== OVERVIEW ==================== */}
          {activeTab === 'overview' && (
            <>
              {products.length === 0 && !loading && (
                <div className="bg-white dark:bg-[#111827] border border-amber-300 dark:border-amber-700 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Base Firestore prête — catalogue initial non synchronisé
                    </h2>
                    <p className="text-xs text-neutral-600 dark:text-neutral-300">
                      Importez en un clic les {PRODUCTS.length} produits et{' '}
                      {INITIAL_CATALOGS.length} catalogues d’ArtéNova Shop dans Firestore pour les
                      modifier, gérer leurs stocks et supprimer/restaurer des articles.
                    </p>
                  </div>
                  <button
                    onClick={handleSeedCatalog}
                    disabled={seeding}
                    className="px-4 py-2.5 bg-neutral-900 dark:bg-[#D4AF37] text-white dark:text-neutral-950 text-xs font-medium rounded-md hover:bg-neutral-800 dark:hover:bg-[#E5C158] whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors"
                  >
                    <Database size={14} />
                    {seeding ? 'Importation...' : 'Importer le catalogue initial'}
                  </button>
                </div>
              )}

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5">
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                    Chiffre d’affaires
                  </div>
                  <div className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
                    {formatPrice(totalRevenue)}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 tabular-nums">
                    {orders.length} commandes enregistrées
                  </div>
                </div>

                <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5">
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                    Produits actifs
                  </div>
                  <div className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
                    {activeProducts.filter((p) => p.status === 'active').length}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 tabular-nums">
                    {deletedProducts.length} dans la corbeille
                  </div>
                </div>

                <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5">
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                    Stocks critiques (≤ 5)
                  </div>
                  <div className="text-2xl font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                    {lowStockProducts.length}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                    À réapprovisionner rapidement
                  </div>
                </div>

                <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5">
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                    Paniers actifs & clients
                  </div>
                  <div className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
                    {activeCarts.length} / {users.length}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                    Paniers en cours · Comptes
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Orders */}
                <div className="lg:col-span-2 bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800">
                  <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Dernières commandes
                    </h2>
                    <button
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
                    >
                      Tout voir
                    </button>
                  </div>
                  {orders.length === 0 ? (
                    <div className="p-8 text-center text-xs text-neutral-500 dark:text-neutral-400 space-y-3">
                      <p>Aucune commande enregistrée pour le moment.</p>
                      <button
                        onClick={() => {
                          setEditingOrder(null);
                          setOrderModalOpen(true);
                        }}
                        className="px-4 py-2 bg-neutral-900 dark:bg-[#D4AF37] text-white dark:text-neutral-950 rounded-md text-xs font-medium"
                      >
                        Créer une commande test
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-neutral-50 dark:bg-neutral-900/80 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                          <tr>
                            <th className="py-2.5 px-4 font-medium">Commande</th>
                            <th className="py-2.5 px-4 font-medium">Client</th>
                            <th className="py-2.5 px-4 font-medium">Statut</th>
                            <th className="py-2.5 px-4 font-medium text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                          {orders.slice(0, 6).map((order) => (
                            <tr
                              key={order.id}
                              onClick={() => {
                                setEditingOrder(order);
                                setOrderModalOpen(true);
                              }}
                              className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors"
                            >
                              <td className="py-3 px-4 font-mono font-medium text-neutral-900 dark:text-neutral-100">
                                {order.orderNumber}
                              </td>
                              <td className="py-3 px-4 text-neutral-700 dark:text-neutral-300">
                                {order.customerName}
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`px-2 py-0.5 border text-[11px] font-medium ${
                                    ORDER_STATUS_LABELS[order.status].style
                                  }`}
                                >
                                  {ORDER_STATUS_LABELS[order.status].label}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                                {formatPrice(order.totalAmount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Low Stock Alerts */}
                <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800">
                  <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Alertes stock
                    </h2>
                    <button
                      onClick={() => setActiveTab('inventory')}
                      className="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
                    >
                      Gérer stocks
                    </button>
                  </div>
                  {lowStockProducts.length === 0 ? (
                    <div className="p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                      Tous les stocks sont à un niveau sain.
                    </div>
                  ) : (
                    <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                      {lowStockProducts.slice(0, 6).map((p) => (
                        <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-neutral-900 dark:text-neutral-100 truncate">
                              {p.name}
                            </div>
                            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
                              {p.sku}
                            </div>
                          </div>
                          <span
                            className={`text-xs font-semibold tabular-nums shrink-0 ${
                              (p.stock ?? 0) === 0
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {p.stock ?? 0} restants
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ==================== ANALYTICS & CEO ==================== */}
          {activeTab === 'analytics' && (
            <AdminAnalyticsView
              events={analyticsEvents}
              activeSessions={activeSessions}
              orders={orders}
              products={products}
              carts={carts}
              users={users}
              storeSettings={storeSettings}
            />
          )}

          {/* ==================== SEO & GEO STUDIO ==================== */}
          {activeTab === 'seo_geo' && (
            <AdminSeoGeoView
              config={seoGeoConfig}
              orders={orders}
              onSaveConfig={async (cfg) => {
                await saveSeoGeoConfig(cfg);
                onNotify('Configuration SEO & GEO enregistrée et appliquée à la boutique.');
              }}
            />
          )}

          {/* ==================== PRODUCTS (WITH TRASH/DELETED) ==================== */}
          {activeTab === 'products' && (
            <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800">
              <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-900 p-1 rounded-md overflow-x-auto max-w-full scrollbar-hide">
                  {(
                    [
                      { id: 'all', label: `Tous (${products.length})` },
                      {
                        id: 'active',
                        label: `Actifs (${products.filter((p) => p.status === 'active').length})`,
                      },
                      {
                        id: 'draft',
                        label: `Brouillons (${products.filter((p) => p.status === 'draft').length})`,
                      },
                      {
                        id: 'low_stock',
                        label: `Seuil ≤ 5 (${lowStockProducts.length})`,
                      },
                      { id: 'deleted', label: `Supprimés (${deletedProducts.length})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setProductFilter(tab.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        productFilter === tab.id
                          ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs'
                          : tab.id === 'low_stock' && lowStockProducts.length > 0
                          ? 'text-amber-700 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-300'
                          : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={productCategoryFilter}
                    onChange={(e) => setProductCategoryFilter(e.target.value as Category)}
                    aria-label="Filtrer par catégorie"
                    className="border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                  >
                    <option value="Toutes">Toutes catégories</option>
                    <option value="Vêtements">Vêtements</option>
                    <option value="Chaussures">Chaussures</option>
                    <option value="Accessoires">Accessoires</option>
                  </select>

                  <select
                    value={productCatalogFilter}
                    onChange={(e) => setProductCatalogFilter(e.target.value)}
                    aria-label="Filtrer par collection"
                    className="border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-2.5 py-1.5 text-xs max-w-[210px] focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                  >
                    <option value="all">Tous les catalogues</option>
                    {catalogs.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>

                  <div className="relative w-full sm:w-auto">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                    />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Rechercher produit ou SKU..."
                      className="border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 rounded-md pl-8 pr-3 py-1.5 text-xs w-full sm:w-52 focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                    />
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                  Chargement des produits...
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">
                    {productFilter === 'deleted'
                      ? 'Aucun produit dans la corbeille.'
                      : 'Aucun produit trouvé pour ces filtres.'}
                  </p>
                  {(productCategoryFilter !== 'Toutes' ||
                    productCatalogFilter !== 'all' ||
                    productSearch !== '') && (
                    <button
                      onClick={() => {
                        setProductFilter('all');
                        setProductCategoryFilter('Toutes');
                        setProductCatalogFilter('all');
                        setProductSearch('');
                      }}
                      className="px-4 py-2 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 text-xs font-medium rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                      Réinitialiser les filtres
                    </button>
                  )}
                  {products.length === 0 && (
                    <button
                      onClick={handleSeedCatalog}
                      className="px-4 py-2 bg-neutral-900 dark:bg-[#D4AF37] text-white dark:text-neutral-950 text-xs font-medium rounded-md"
                    >
                      Importer le catalogue initial
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 dark:bg-neutral-900/80 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                      <tr>
                        <th className="py-3 px-4 font-medium">Produit</th>
                        <th className="py-3 px-4 font-medium">Catégorie & Collection</th>
                        <th className="py-3 px-4 font-medium">Statut</th>
                        <th className="py-3 px-4 font-medium text-right">Stock</th>
                        <th className="py-3 px-4 font-medium text-right">Prix</th>
                        <th className="py-3 px-4 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                      {filteredProducts.map((product) => {
                        const galleryCount =
                          product.images && product.images.length > 1
                            ? product.images.length
                            : 0;
                        const catalogName = product.catalogId
                          ? catalogNameById.get(product.catalogId)
                          : undefined;
                        return (
                        <tr key={product.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="relative shrink-0">
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  className={`w-10 h-10 object-cover ${getProductImageObjectPosition(product.category)} bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700`}
                                  referrerPolicy="no-referrer"
                                />
                                {galleryCount > 0 && (
                                  <span className="absolute -bottom-1 -right-1 bg-neutral-900 dark:bg-[#D4AF37] text-white dark:text-neutral-950 text-[9px] font-bold px-1 rounded tabular-nums">
                                    {galleryCount}
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="font-medium text-neutral-900 dark:text-neutral-100 truncate max-w-[240px]">
                                  {product.name}
                                </div>
                                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
                                  {product.sku ?? product.id}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300">
                            <div className="font-medium text-neutral-800 dark:text-neutral-200">
                              {product.category}
                            </div>
                            {catalogName && (
                              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate max-w-[180px]">
                                {catalogName}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {product.status === 'active' && (
                              <span className="px-2 py-0.5 text-[11px] font-medium border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                Actif
                              </span>
                            )}
                            {product.status === 'draft' && (
                              <span className="px-2 py-0.5 text-[11px] font-medium border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                Brouillon
                              </span>
                            )}
                            {product.status === 'deleted' && (
                              <span className="px-2 py-0.5 text-[11px] font-medium border border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300">
                                Supprimé
                              </span>
                            )}
                          </td>
                          <td
                            className={`py-3 px-4 text-right tabular-nums font-medium ${
                              getProductStockLevel(product, 0) === 0
                                ? 'text-red-600 dark:text-red-400'
                                : isProductAtOrBelowThreshold(product)
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-neutral-900 dark:text-neutral-100'
                            }`}
                          >
                            <div>{getProductStockLevel(product, 0)} en stock</div>
                            {product.status !== 'deleted' && isProductAtOrBelowThreshold(product) && (
                              <div className="text-[10px] font-semibold">
                                {getProductStockLevel(product, 0) === 0
                                  ? 'Rupture'
                                  : `Seuil ≤ ${getProductLowStockThreshold(product)} atteint`}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-semibold text-neutral-900 dark:text-neutral-100">
                            {formatPrice(product.price)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {product.status === 'deleted' ? (
                                <>
                                  <button
                                    onClick={async () => {
                                      await restoreProduct(product.id);
                                      onNotify(`${product.name} restauré en boutique.`);
                                    }}
                                    title="Restaurer"
                                    className="px-2.5 py-1 text-[11px] font-medium border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 inline-flex items-center gap-1"
                                  >
                                    <RotateCcw size={12} />
                                    Restaurer
                                  </button>
                                  <button
                                    onClick={async () => {
                                      await permanentlyDeleteProduct(product.id);
                                      onNotify(`${product.name} supprimé définitivement.`);
                                    }}
                                    title="Supprimer définitivement"
                                    className="px-2.5 py-1 text-[11px] font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded hover:bg-red-50 dark:hover:bg-red-950/50 inline-flex items-center gap-1"
                                  >
                                    <Trash2 size={12} />
                                    Purger
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={() => {
                                      setEditingProduct(product);
                                      setProductModalOpen(true);
                                    }}
                                    title="Modifier"
                                    className="p-1.5 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200/60 dark:hover:bg-neutral-800 rounded"
                                  >
                                    <Edit3 size={14} />
                                  </button>
                                  <button
                                    onClick={async () => {
                                      await softDeleteProduct(product.id);
                                      onNotify(`${product.name} déplacé dans les produits supprimés.`);
                                    }}
                                    title="Mettre à la corbeille"
                                    className="p-1.5 text-neutral-500 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ==================== INVENTORY / STOCKS ==================== */}
          {activeTab === 'inventory' && (
            <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800">
              <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-900 p-1 rounded-md overflow-x-auto max-w-full scrollbar-hide">
                  {(
                    [
                      { id: 'all', label: `Tous (${activeProducts.length})` },
                      {
                        id: 'low',
                        label: `Seuil ≤ 5 (${
                          activeProducts.filter((p) => {
                            const s = getProductStockLevel(p, 0);
                            return s > 0 && s <= getProductLowStockThreshold(p);
                          }).length
                        })`,
                      },
                      {
                        id: 'out',
                        label: `Rupture (${
                          activeProducts.filter((p) => getProductStockLevel(p, 0) === 0).length
                        })`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setInventoryFilter(tab.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        inventoryFilter === tab.id
                          ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs'
                          : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-auto">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                  />
                  <input
                    type="text"
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                    placeholder="Filtrer par nom ou SKU..."
                    className="border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 rounded-md pl-8 pr-3 py-1.5 text-xs w-full sm:w-60 focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 dark:bg-neutral-900/80 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                    <tr>
                      <th className="py-3 px-4 font-medium">Produit</th>
                      <th className="py-3 px-4 font-medium">SKU</th>
                      <th className="py-3 px-4 font-medium">État (seuil)</th>
                      <th className="py-3 px-4 font-medium text-right">Stock actuel</th>
                      <th className="py-3 px-4 font-medium text-right">Ajustement rapide</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {filteredInventory.map((product) => {
                      const currentStock = getProductStockLevel(product, 0);
                      const threshold = getProductLowStockThreshold(product);
                      const draftVal = stockDrafts[product.id] ?? currentStock;
                      const notifyStockChange = (nextStock: number) => {
                        if (nextStock === 0) {
                          onNotify(`Rupture de stock enregistrée pour ${product.name}.`);
                        } else if (nextStock <= threshold) {
                          onNotify(
                            `Seuil critique (≤ ${threshold}) déclenché : ${nextStock} restant(s) pour ${product.name}.`
                          );
                        } else {
                          onNotify(`Stock mis à jour (${product.name} : ${nextStock} en stock).`);
                        }
                      };
                      return (
                        <tr key={product.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                          <td className="py-3 px-4 font-medium text-neutral-900 dark:text-neutral-100">
                            {product.name}
                          </td>
                          <td className="py-3 px-4 font-mono text-neutral-500 dark:text-neutral-400">
                            {product.sku ?? product.id}
                          </td>
                          <td className="py-3 px-4">
                            {currentStock === 0 ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300 text-[11px] font-medium">
                                <AlertTriangle size={11} />
                                Rupture (seuil {threshold})
                              </span>
                            ) : currentStock <= threshold ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[11px] font-medium">
                                <AlertTriangle size={11} />
                                Seuil ≤ {threshold} ({currentStock} restant{currentStock > 1 ? 's' : ''})
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[11px] font-medium">
                                <CheckCircle2 size={11} />
                                Disponible (seuil {threshold})
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-semibold text-neutral-900 dark:text-neutral-100">
                            {currentStock}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={async () => {
                                  const next = Math.max(0, currentStock - 1);
                                  await adjustProductStock(product.id, next, threshold);
                                  notifyStockChange(next);
                                }}
                                className="p-1.5 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                aria-label="Diminuer le stock"
                              >
                                <Minus size={12} />
                              </button>
                              <input
                                type="number"
                                min={0}
                                value={draftVal}
                                onChange={(e) =>
                                  setStockDrafts((prev) => ({
                                    ...prev,
                                    [product.id]: Math.max(0, Number(e.target.value) || 0),
                                  }))
                                }
                                className="w-16 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded px-2 py-1 text-center tabular-nums text-xs"
                              />
                              <button
                                onClick={async () => {
                                  const next = currentStock + 1;
                                  await adjustProductStock(product.id, next, threshold);
                                  notifyStockChange(next);
                                }}
                                className="p-1.5 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                aria-label="Augmenter le stock"
                              >
                                <Plus size={12} />
                              </button>
                              {draftVal !== currentStock && (
                                <button
                                  onClick={async () => {
                                    await adjustProductStock(product.id, draftVal, threshold);
                                    notifyStockChange(draftVal);
                                  }}
                                  className="px-2.5 py-1 bg-neutral-900 dark:bg-[#D4AF37] text-white dark:text-neutral-950 rounded text-[11px] font-medium"
                                >
                                  Appliquer
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== CATALOGS ==================== */}
          {activeTab === 'catalogs' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <div>
                  <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                    Catalogues & Collections ({catalogs.length})
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Organisez vos produits en collections éditoriales et campagnes. Cliquez sur un
                    compteur pour afficher ses articles.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={handleSeedCatalog}
                    disabled={seeding}
                    className="px-3.5 py-2 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 text-xs font-medium rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-2"
                  >
                    <Database size={14} />
                    {seeding ? 'Synchronisation...' : 'Synchroniser les collections'}
                  </button>
                  <button
                    onClick={() => {
                      setEditingCatalog(null);
                      setCatalogModalOpen(true);
                    }}
                    className="px-4 py-2 bg-neutral-900 dark:bg-[#D4AF37] text-white dark:text-neutral-950 text-xs font-medium rounded-md hover:bg-neutral-800 dark:hover:bg-[#E5C158] inline-flex items-center gap-2"
                  >
                    <Plus size={14} />
                    Nouveau catalogue
                  </button>
                </div>
              </div>

              {lowStockProducts.length > 0 && (
                <div className="bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-800 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                    <AlertTriangle size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
                    <div>
                      <span className="font-semibold">
                        Signalement seuil minimum (≤ {DEFAULT_LOW_STOCK_THRESHOLD} unités) :
                      </span>{' '}
                      {lowStockProducts.length} article{lowStockProducts.length > 1 ? 's' : ''} sous
                      ou au seuil réparti{impactedCatalogsCount > 1 ? 's' : ''} sur{' '}
                      {impactedCatalogsCount} catalogue{impactedCatalogsCount > 1 ? 's' : ''}.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProductFilter('low_stock');
                      setProductCategoryFilter('Toutes');
                      setProductCatalogFilter('all');
                      setActiveTab('products');
                    }}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-medium rounded whitespace-nowrap shrink-0 transition-colors"
                  >
                    Voir les {lowStockProducts.length} article{lowStockProducts.length > 1 ? 's' : ''} en alerte
                  </button>
                </div>
              )}

              <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 dark:bg-neutral-900/80 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                    <tr>
                      <th className="py-3 px-4 font-medium">Nom du catalogue</th>
                      <th className="py-3 px-4 font-medium">Slug</th>
                      <th className="py-3 px-4 font-medium">Produits liés</th>
                      <th className="py-3 px-4 font-medium">Signalement seuil (≤ 5)</th>
                      <th className="py-3 px-4 font-medium">Statut</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {catalogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-neutral-500 dark:text-neutral-400">
                          Aucun catalogue créé. Cliquez sur « Nouveau catalogue » ou synchronisez le
                          catalogue initial.
                        </td>
                      </tr>
                    ) : (
                      catalogs.map((cat) => {
                        const summary = catalogThresholdSummaries.get(cat.id) ?? {
                          linkedCount: 0,
                          alertProducts: [],
                          outCount: 0,
                          lowOnlyCount: 0,
                          lowestStock: null,
                        };
                        const linkedCount = summary.linkedCount;
                        const alertCount = summary.alertProducts.length;
                        return (
                          <tr key={cat.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                            <td className="py-3 px-4">
                              <button
                                type="button"
                                onClick={() => {
                                  setProductFilter('all');
                                  setProductCategoryFilter('Toutes');
                                  setProductCatalogFilter(cat.id);
                                  setActiveTab('products');
                                }}
                                className="font-medium text-left text-neutral-900 dark:text-neutral-100 hover:text-[#D4AF37] transition-colors"
                              >
                                {cat.name}
                              </button>
                              {cat.description && (
                                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate max-w-md">
                                  {cat.description}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 font-mono text-neutral-500 dark:text-neutral-400">
                              {cat.slug}
                            </td>
                            <td className="py-3 px-4">
                              <button
                                type="button"
                                onClick={() => {
                                  setProductFilter('all');
                                  setProductCategoryFilter('Toutes');
                                  setProductCatalogFilter(cat.id);
                                  setActiveTab('products');
                                }}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 hover:border-[#D4AF37] tabular-nums font-medium text-neutral-900 dark:text-neutral-100 transition-colors"
                                title={`Voir les ${linkedCount} articles de ${cat.name}`}
                              >
                                <span>{linkedCount}</span>
                                <span className="text-[10px] text-neutral-500 dark:text-neutral-400">
                                  article{linkedCount > 1 ? 's' : ''}
                                </span>
                              </button>
                            </td>
                            <td className="py-3 px-4">
                              {alertCount > 0 ? (
                                <div className="space-y-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setProductFilter('low_stock');
                                      setProductCategoryFilter('Toutes');
                                      setProductCatalogFilter(cat.id);
                                      setActiveTab('products');
                                    }}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-semibold tabular-nums transition-colors ${
                                      summary.outCount > 0
                                        ? 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300'
                                        : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                    }`}
                                    title="Afficher les articles en alerte dans cette collection"
                                  >
                                    <AlertTriangle size={12} className="shrink-0" />
                                    <span>
                                      Seuil ≤ {DEFAULT_LOW_STOCK_THRESHOLD} : {alertCount} article
                                      {alertCount > 1 ? 's' : ''}
                                    </span>
                                    {summary.outCount > 0 && (
                                      <span className="text-[10px] opacity-85">
                                        ({summary.outCount} rupture{summary.outCount > 1 ? 's' : ''})
                                      </span>
                                    )}
                                  </button>
                                  <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate max-w-[240px]">
                                    {summary.alertProducts
                                      .slice(0, 2)
                                      .map(
                                        (p) =>
                                          `${p.name} (${getProductStockLevel(p, 0)} restant${
                                            getProductStockLevel(p, 0) > 1 ? 's' : ''
                                          })`
                                      )
                                      .join(' · ')}
                                    {alertCount > 2 ? ` (+${alertCount - 2})` : ''}
                                  </div>
                                </div>
                              ) : linkedCount > 0 ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[11px] font-medium">
                                  <CheckCircle2 size={11} />
                                  Stock sain (&gt; 5)
                                </span>
                              ) : (
                                <span className="text-[11px] text-neutral-400">—</span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 text-[11px] font-medium border ${
                                  cat.status === 'active'
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                }`}
                              >
                                {cat.status === 'active' ? 'Actif' : 'Brouillon'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  onClick={() => {
                                    setEditingCatalog(cat);
                                    setCatalogModalOpen(true);
                                  }}
                                  className="p-1.5 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200/60 dark:hover:bg-neutral-800 rounded"
                                  title="Modifier"
                                >
                                  <Edit3 size={14} />
                                </button>
                                <button
                                  onClick={async () => {
                                    await deleteCatalog(cat.id);
                                    onNotify(`Catalogue "${cat.name}" supprimé.`);
                                  }}
                                  className="p-1.5 text-neutral-500 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded"
                                  title="Supprimer"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== ORDERS ==================== */}
          {activeTab === 'orders' && (
            <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800">
              <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-900 p-1 rounded-md overflow-x-auto max-w-full scrollbar-hide">
                  {(
                    [
                      { id: 'all', label: 'Toutes' },
                      { id: 'pending', label: 'En attente' },
                      { id: 'confirmed', label: 'Confirmées' },
                      { id: 'processing', label: 'Préparation' },
                      { id: 'shipped', label: 'Expédiées' },
                      { id: 'delivered', label: 'Livrées' },
                      { id: 'cancelled', label: 'Annulées' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setOrderFilter(tab.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        orderFilter === tab.id
                          ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs'
                          : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-grow sm:flex-grow-0">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                    />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="N° commande ou client..."
                      className="border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 rounded-md pl-8 pr-3 py-1.5 text-xs w-full sm:w-52 focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                    />
                  </div>
                  <button
                    onClick={() => {
                      setEditingOrder(null);
                      setOrderModalOpen(true);
                    }}
                    className="px-3.5 py-1.5 bg-neutral-900 dark:bg-[#D4AF37] text-white dark:text-neutral-950 text-xs font-medium rounded-md hover:bg-neutral-800 dark:hover:bg-[#E5C158] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Plus size={14} />
                    Créer commande
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 dark:bg-neutral-900/80 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                    <tr>
                      <th className="py-3 px-4 font-medium">Commande</th>
                      <th className="py-3 px-4 font-medium">Client</th>
                      <th className="py-3 px-4 font-medium">Paiement</th>
                      <th className="py-3 px-4 font-medium">Statut</th>
                      <th className="py-3 px-4 font-medium text-right">Articles</th>
                      <th className="py-3 px-4 font-medium text-right">Total</th>
                      <th className="py-3 px-4 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-neutral-500 dark:text-neutral-400">
                          Aucune commande trouvée.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                          <td className="py-3 px-4 font-mono font-medium text-neutral-900 dark:text-neutral-100">
                            {order.orderNumber}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-neutral-900 dark:text-neutral-100">
                              {order.customerName}
                            </div>
                            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              {order.customerPhone}
                            </div>
                          </td>
                          <td className="py-3 px-4 uppercase text-neutral-600 dark:text-neutral-300">
                            {order.paymentMethod} ·{' '}
                            <span className="font-medium">
                              {order.paymentStatus === 'paid'
                                ? 'Payée'
                                : order.paymentStatus === 'refunded'
                                ? 'Remboursée'
                                : 'En attente'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-medium border ${
                                ORDER_STATUS_LABELS[order.status].style
                              }`}
                            >
                              {ORDER_STATUS_LABELS[order.status].label}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-neutral-800 dark:text-neutral-200">
                            {order.items.reduce((acc, i) => acc + i.quantity, 0)}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-semibold text-neutral-900 dark:text-neutral-100">
                            {formatPrice(order.totalAmount)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => {
                                setEditingOrder(order);
                                setOrderModalOpen(true);
                              }}
                              className="px-3 py-1 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 rounded text-[11px] font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            >
                              Gérer
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== USERS ==================== */}
          {activeTab === 'users' && (
            <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800">
              <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-900 p-1 rounded-md overflow-x-auto max-w-full scrollbar-hide">
                  {(
                    [
                      { id: 'all', label: `Tous (${users.length})` },
                      {
                        id: 'customer',
                        label: `Clients (${users.filter((u) => u.role === 'customer').length})`,
                      },
                      {
                        id: 'admin',
                        label: `Admins (${users.filter((u) => u.role === 'admin').length})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setUserRoleFilter(tab.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        userRoleFilter === tab.id
                          ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs'
                          : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-auto">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                  />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Rechercher un utilisateur..."
                    className="border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 rounded-md pl-8 pr-3 py-1.5 text-xs w-full sm:w-60 focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 dark:bg-neutral-900/80 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                    <tr>
                      <th className="py-3 px-4 font-medium">Utilisateur</th>
                      <th className="py-3 px-4 font-medium">Email</th>
                      <th className="py-3 px-4 font-medium">Rôle</th>
                      <th className="py-3 px-4 font-medium">Statut</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-neutral-500 dark:text-neutral-400">
                          Aucun utilisateur enregistré pour le moment.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => (
                        <tr key={u.uid} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                          <td className="py-3 px-4 font-medium text-neutral-900 dark:text-neutral-100">
                            {u.displayName}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300">
                            {u.email}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-medium border ${
                                u.role === 'admin'
                                  ? 'border-neutral-900 bg-neutral-900 text-white dark:border-[#D4AF37] dark:bg-[#D4AF37] dark:text-neutral-950'
                                  : 'border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                              }`}
                            >
                              {u.role === 'admin' ? 'Administrateur' : 'Client'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-medium border ${
                                u.status === 'active'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300'
                              }`}
                            >
                              {u.status === 'active' ? 'Actif' : 'Suspendu'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                onClick={async () => {
                                  const nextRole = u.role === 'admin' ? 'customer' : 'admin';
                                  await updateUserByAdmin(u.uid, { role: nextRole }, u.email);
                                  onNotify(`${u.displayName} est maintenant ${nextRole}.`);
                                }}
                                className="px-2.5 py-1 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 rounded text-[11px] font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
                              >
                                {u.role === 'admin' ? 'Passer Client' : 'Nommer Admin'}
                              </button>
                              <button
                                onClick={async () => {
                                  const nextStatus =
                                    u.status === 'active' ? 'suspended' : 'active';
                                  await updateUserByAdmin(u.uid, { status: nextStatus });
                                  onNotify(`Statut de ${u.displayName} mis à jour.`);
                                }}
                                className="px-2.5 py-1 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 rounded text-[11px] font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
                              >
                                {u.status === 'active' ? 'Suspendre' : 'Réactiver'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== CARTS ==================== */}
          {activeTab === 'carts' && (
            <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800">
              <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex justify-between items-center">
                <div>
                  <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    Paniers clients synchronisés
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Suivez les paniers actifs, convertis ou abandonnés par les clients connectés.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 dark:bg-neutral-900/80 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                    <tr>
                      <th className="py-3 px-4 font-medium">Client</th>
                      <th className="py-3 px-4 font-medium">Articles</th>
                      <th className="py-3 px-4 font-medium">Statut</th>
                      <th className="py-3 px-4 font-medium text-right">Montant</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {carts.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-neutral-500 dark:text-neutral-400">
                          Aucun panier client synchronisé pour le moment.
                        </td>
                      </tr>
                    ) : (
                      carts.map((cart) => (
                        <tr key={cart.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-medium text-neutral-900 dark:text-neutral-100">
                              {cart.userName || 'Client'}
                            </div>
                            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              {cart.userEmail || cart.userId}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="text-neutral-800 dark:text-neutral-200 tabular-nums">
                              {cart.itemCount} article(s)
                            </div>
                            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate max-w-xs">
                              {cart.items.map((i) => `${i.name} (x${i.quantity})`).join(', ') ||
                                'Panier vidé'}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-medium border ${
                                cart.status === 'active'
                                  ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                                  : cart.status === 'converted'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              }`}
                            >
                              {cart.status === 'active'
                                ? 'Actif'
                                : cart.status === 'converted'
                                ? 'Converti'
                                : 'Abandonné'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-semibold text-neutral-900 dark:text-neutral-100">
                            {formatPrice(cart.totalAmount)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {cart.status !== 'abandoned' && (
                                <button
                                  onClick={async () => {
                                    await updateCartStatusByAdmin(cart.id, 'abandoned');
                                    onNotify('Panier marqué comme abandonné.');
                                  }}
                                  className="px-2.5 py-1 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 rounded text-[11px] font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                >
                                  Marquer abandonné
                                </button>
                              )}
                              <button
                                onClick={async () => {
                                  await deleteCartByAdmin(cart.id);
                                  onNotify('Panier supprimé.');
                                }}
                                className="p-1.5 text-neutral-500 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded"
                                title="Supprimer le panier"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== SETTINGS ==================== */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleSaveSettings}
                className="lg:col-span-2 bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-6 space-y-5 text-sm"
              >
                <div>
                  <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                    Informations de la boutique
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Ces informations apparaissent dans la barre supérieure et le pied de page.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                      Nom de la boutique
                    </label>
                    <input
                      type="text"
                      value={storeSettings.name}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                      Slogan
                    </label>
                    <input
                      type="text"
                      value={storeSettings.tagline ?? ''}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, tagline: e.target.value }))
                      }
                      className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                      Téléphone
                    </label>
                    <input
                      type="text"
                      value={storeSettings.phone}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                      Email support
                    </label>
                    <input
                      type="email"
                      value={storeSettings.email}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, email: e.target.value }))
                      }
                      className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                      Horaires d’ouverture
                    </label>
                    <input
                      type="text"
                      value={storeSettings.hours ?? ''}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, hours: e.target.value }))
                      }
                      className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                      Ville / Pays
                    </label>
                    <input
                      type="text"
                      value={storeSettings.location ?? ''}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, location: e.target.value }))
                      }
                      className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                      Seuil livraison gratuite (FCFA, 0 = désactivé)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={storeSettings.freeShippingThreshold ?? 0}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({
                          ...prev,
                          freeShippingThreshold: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                      Marge nette estimée CEO (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={storeSettings.estimatedMarginPercent ?? 38}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({
                          ...prev,
                          estimatedMarginPercent: Math.min(
                            100,
                            Math.max(0, Number(e.target.value) || 0)
                          ),
                        }))
                      }
                      className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="px-5 py-2.5 bg-neutral-900 dark:bg-[#D4AF37] text-white dark:text-neutral-950 text-xs font-medium rounded-md hover:bg-neutral-800 dark:hover:bg-[#E5C158] disabled:opacity-50"
                  >
                    {savingSettings ? 'Enregistrement...' : 'Enregistrer les paramètres'}
                  </button>
                </div>
              </form>

              <div className="space-y-6 h-fit">
                <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      Apparence globale
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                      Choisissez le thème appliqué à la boutique et à la console d’administration.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (theme !== 'light') onToggleTheme();
                      }}
                      className={`px-3 py-2.5 rounded-md border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors ${
                        theme === 'light'
                          ? 'bg-neutral-900 text-white border-neutral-900'
                          : 'border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <Sun size={14} />
                      Clair
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (theme !== 'dark') onToggleTheme();
                      }}
                      className={`px-3 py-2.5 rounded-md border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors ${
                        theme === 'dark'
                          ? 'bg-[#D4AF37] text-neutral-950 border-[#D4AF37]'
                          : 'border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <Moon size={14} />
                      Sombre
                    </button>
                  </div>
                </div>

                <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
                  <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    Synchronisation catalogue
                  </h3>
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    Synchronisez les {PRODUCTS.length} articles et {INITIAL_CATALOGS.length}{' '}
                    catalogues & collections d’ArtéNova Shop dans Firestore et nettoyez les anciens
                    articles de démonstration.
                  </p>
                  <button
                    onClick={handleSeedCatalog}
                    disabled={seeding}
                    className="w-full px-4 py-2.5 border border-neutral-300 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100 text-xs font-medium rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center justify-center gap-2"
                  >
                    <Database size={14} />
                    {seeding ? 'Synchronisation...' : 'Synchroniser les collections'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Admin Modals */}
      <AdminProductModal
        isOpen={productModalOpen}
        product={editingProduct}
        catalogs={catalogs}
        onClose={() => setProductModalOpen(false)}
        onSave={async (prod, isNew) => {
          await saveProduct(prod, isNew);
          onNotify(isNew ? `Produit "${prod.name}" créé.` : `Produit "${prod.name}" mis à jour.`);
        }}
      />

      <AdminCatalogModal
        isOpen={catalogModalOpen}
        catalog={editingCatalog}
        onClose={() => setCatalogModalOpen(false)}
        onSave={async (cat, isNew) => {
          await saveCatalog(cat, isNew);
          onNotify(isNew ? `Catalogue "${cat.name}" créé.` : `Catalogue "${cat.name}" mis à jour.`);
        }}
      />

      <AdminOrderModal
        isOpen={orderModalOpen}
        order={editingOrder}
        products={products}
        onClose={() => setOrderModalOpen(false)}
        onUpdateOrder={async (orderId, updates) => {
          await updateOrderByAdmin(orderId, updates);
          onNotify('Commande mise à jour.');
        }}
        onCreateManualOrder={async (params) => {
          await createOrderManuallyByAdmin(params);
          onNotify('Nouvelle commande créée.');
        }}
        onDeleteOrder={async (orderId) => {
          await deleteOrderByAdmin(orderId);
          onNotify('Commande supprimée.');
        }}
      />
    </div>
  );
};

export default AdminDashboard;
