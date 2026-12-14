import { useEffect, useMemo, useState, FormEvent } from 'react';
import { User } from 'firebase/auth';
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
  LogOut,
  LogIn,
  ShieldAlert,
  Database,
  Menu,
  X,
  Minus,
  BarChart3,
  Globe,
  Lock,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import {
  ActiveSession,
  AdminCart,
  AdminOrder,
  AnalyticsEvent,
  Catalog,
  OrderStatus,
  Product,
  SeoGeoConfig,
  StoreSettings,
  UserProfile,
} from '../../types';
import { STORE_INFO } from '../../constants';
import { formatPrice } from '../../utils/shopUtils';
import {
  DEFAULT_SEO_GEO_CONFIG,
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
  signInWithGoogleAndSyncProfile,
  signOutAccount,
  softDeleteProduct,
  timestampToIso,
  updateCartStatusByAdmin,
  updateOrderByAdmin,
  updateUserByAdmin,
} from '../../services/storeService';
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
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  onExitAdmin: () => void;
  onLockAdmin: () => void;
  onNotify: (message: string) => void;
}

const ORDER_STATUS_LABELS: Record<OrderStatus, { label: string; style: string }> = {
  pending: { label: 'En attente', style: 'text-amber-700 bg-amber-50 border-amber-200' },
  confirmed: { label: 'Confirmée', style: 'text-blue-700 bg-blue-50 border-blue-200' },
  processing: { label: 'En préparation', style: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
  shipped: { label: 'Expédiée', style: 'text-purple-700 bg-purple-50 border-purple-200' },
  delivered: { label: 'Livrée', style: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  cancelled: { label: 'Annulée', style: 'text-red-700 bg-red-50 border-red-200' },
};

const AdminDashboard = ({
  user,
  authReady,
  isAdmin,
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
  const [productFilter, setProductFilter] = useState<'all' | 'active' | 'draft' | 'deleted'>('all');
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

  // Live Firestore subscriptions (strictly gated on authReady && isAdmin)
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubProducts = onSnapshot(
      query(collection(db, 'products'), orderBy('updatedAt', 'desc'), limit(100)),
      (snap) => {
        const list: Product[] = snap.docs.map((d) => {
          const data = d.data();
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
            status: data.status ?? 'active',
            isDeal: Boolean(data.isDeal),
            rating: typeof data.rating === 'number' ? data.rating : 5,
            image: String(data.image ?? ''),
            description: String(data.description ?? ''),
            sizes: Array.isArray(data.sizes) ? data.sizes : undefined,
            colors: Array.isArray(data.colors) ? data.colors : undefined,
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
            deletedAt: timestampToIso(data.deletedAt),
          };
        });
        setProducts(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'products');
      }
    );

    const unsubCatalogs = onSnapshot(
      query(collection(db, 'catalogs'), limit(50)),
      (snap) => {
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
      (err) => handleFirestoreError(err, OperationType.LIST, 'catalogs')
    );

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        setOrders(snap.docs.map((d) => mapOrderDoc(d.id, d.data())));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    const unsubUsers = onSnapshot(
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

    const unsubCarts = onSnapshot(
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

    const unsubSettings = onSnapshot(
      collection(db, 'storeSettings'),
      (snap) => {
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
      (err) => handleFirestoreError(err, OperationType.LIST, 'storeSettings')
    );

    const unsubEvents = onSnapshot(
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

    const unsubSessions = onSnapshot(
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

    const unsubSeoGeo = onSnapshot(
      query(collection(db, 'seoGeoConfig'), limit(5)),
      (snap) => {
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
      (err) => handleFirestoreError(err, OperationType.LIST, 'seoGeoConfig')
    );

    return () => {
      unsubProducts();
      unsubCatalogs();
      unsubOrders();
      unsubUsers();
      unsubCarts();
      unsubSettings();
      unsubEvents();
      unsubSessions();
      unsubSeoGeo();
    };
  }, [authReady, user, isAdmin]);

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
    () => activeProducts.filter((p) => (p.stock ?? 0) <= 5),
    [activeProducts]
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

  // Filtered lists
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const statusMatch = productFilter === 'all' ? true : p.status === productFilter;
      const q = productSearch.toLowerCase();
      const searchMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.sku ?? '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return statusMatch && searchMatch;
    });
  }, [products, productFilter, productSearch]);

  const filteredInventory = useMemo(() => {
    return activeProducts.filter((p) => {
      const stockVal = p.stock ?? 0;
      const filterMatch =
        inventoryFilter === 'all'
          ? true
          : inventoryFilter === 'low'
          ? stockVal > 0 && stockVal <= 5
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
      await seedStoreDataToFirestore();
      onNotify('Catalogue initial et collections synchronisés dans Firestore.');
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

  const handleSignIn = async () => {
    try {
      await signInWithGoogleAndSyncProfile();
      onNotify('Connexion réussie.');
    } catch {
      onNotify('Connexion annulée ou impossible.');
    }
  };

  // ==================== AUTH GATE ====================
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F6F7] flex items-center justify-center p-6">
        <div className="text-sm text-neutral-500">Vérification de la session administrateur...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F6F6F7] flex items-center justify-center p-6">
        <div className="bg-white border border-neutral-200 max-w-md w-full p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-neutral-900 text-white flex items-center justify-center font-serif text-xl">
              A
            </div>
            <div>
              <h1 className="text-lg font-semibold text-neutral-900">ArtéNova Admin</h1>
              <p className="text-xs text-neutral-500">Console de gestion boutique</p>
            </div>
          </div>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Connectez-vous avec votre compte Google administrateur pour gérer les produits, les
            stocks, les catalogues, les utilisateurs, les paniers et les commandes.
          </p>
          <div className="space-y-3">
            <button
              onClick={handleSignIn}
              className="w-full bg-neutral-900 text-white py-3 px-4 text-xs font-medium rounded-md hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2"
            >
              <LogIn size={15} />
              Se connecter avec Google
            </button>
            <button
              onClick={onExitAdmin}
              className="w-full border border-neutral-300 text-neutral-700 py-3 px-4 text-xs font-medium rounded-md hover:bg-neutral-50 transition-colors"
            >
              Retour à la boutique
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F6F6F7] flex items-center justify-center p-6">
        <div className="bg-white border border-neutral-200 max-w-md w-full p-8 space-y-5">
          <div className="w-11 h-11 bg-red-50 text-red-600 rounded-md flex items-center justify-center">
            <ShieldAlert size={22} />
          </div>
          <h1 className="text-lg font-semibold text-neutral-900">Accès administrateur requis</h1>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Le compte <span className="font-medium text-neutral-900">{user.email}</span> n’a pas
            les autorisations administrateur sur cette boutique.
          </p>
          <div className="flex gap-3">
            <button
              onClick={onExitAdmin}
              className="flex-1 bg-neutral-900 text-white py-2.5 px-4 text-xs font-medium rounded-md hover:bg-neutral-800"
            >
              Retour boutique
            </button>
            <button
              onClick={() => signOutAccount()}
              className="px-4 py-2.5 text-xs font-medium border border-neutral-300 rounded-md hover:bg-neutral-50"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </div>
    );
  }

  const liveSessionsCount = useMemo(() => {
    const fiveMinAgo = Date.now() - 5 * 60 * 1000;
    return activeSessions.filter((s) => {
      if (!s.lastSeenAt) return false;
      const t = new Date(s.lastSeenAt).getTime();
      return !Number.isNaN(t) && t >= fiveMinAgo;
    }).length;
  }, [activeSessions]);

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
    <div className="min-h-screen bg-[#F6F6F7] text-neutral-900 flex flex-col lg:flex-row font-sans">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-[150] w-64 bg-[#1A1A1A] text-neutral-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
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
            <span className="truncate">{user.email}</span>
            <button
              onClick={() => signOutAccount()}
              title="Se déconnecter"
              aria-label="Se déconnecter"
              className="p-1.5 hover:text-white rounded"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-grow flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="bg-white border-b border-neutral-200 px-6 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Menu"
              className="lg:hidden p-2 -ml-2 text-neutral-600 hover:text-neutral-900"
            >
              <Menu size={18} />
            </button>
            <div className="flex items-center gap-2 text-xs text-neutral-500 truncate">
              <span className="font-medium text-neutral-900">ArtéNova Boutique</span>
              <span aria-hidden="true">/</span>
              <span className="truncate">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={onLockAdmin}
              className="px-3 py-2 text-xs font-medium border border-neutral-300 bg-white text-neutral-700 rounded-md hover:bg-neutral-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Verrouiller la session et revenir à la boutique"
            >
              <Lock size={13} />
              <span className="hidden sm:inline">Verrouiller</span>
            </button>
            {products.length === 0 && (
              <button
                onClick={handleSeedCatalog}
                disabled={seeding}
                className="px-3.5 py-2 text-xs font-medium border border-neutral-300 bg-white text-neutral-800 rounded-md hover:bg-neutral-50 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Database size={14} />
                {seeding ? 'Synchronisation...' : 'Synchroniser catalogue'}
              </button>
            )}
            <button
              onClick={() => {
                setEditingProduct(null);
                setProductModalOpen(true);
              }}
              className="px-4 py-2 text-xs font-medium bg-neutral-900 text-white rounded-md hover:bg-neutral-800 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Plus size={14} />
              Ajouter un produit
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* ==================== OVERVIEW ==================== */}
          {activeTab === 'overview' && (
            <>
              {products.length === 0 && !loading && (
                <div className="bg-white border border-amber-300 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="text-sm font-semibold text-neutral-900">
                      Base Firestore prête — catalogue initial non synchronisé
                    </h2>
                    <p className="text-xs text-neutral-600">
                      Importez en un clic les 21 produits et 4 catalogues d’ArtéNova Shop dans
                      Firestore pour les modifier, gérer leurs stocks et supprimer/restaurer des
                      articles.
                    </p>
                  </div>
                  <button
                    onClick={handleSeedCatalog}
                    disabled={seeding}
                    className="px-4 py-2.5 bg-neutral-900 text-white text-xs font-medium rounded-md hover:bg-neutral-800 whitespace-nowrap shrink-0 inline-flex items-center gap-2"
                  >
                    <Database size={14} />
                    {seeding ? 'Importation...' : 'Importer le catalogue initial'}
                  </button>
                </div>
              )}

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-neutral-200 p-5">
                  <div className="text-xs text-neutral-500 mb-1">Chiffre d’affaires</div>
                  <div className="text-2xl font-semibold text-neutral-900 tabular-nums">
                    {formatPrice(totalRevenue)}
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-1 tabular-nums">
                    {orders.length} commandes enregistrées
                  </div>
                </div>

                <div className="bg-white border border-neutral-200 p-5">
                  <div className="text-xs text-neutral-500 mb-1">Produits actifs</div>
                  <div className="text-2xl font-semibold text-neutral-900 tabular-nums">
                    {activeProducts.filter((p) => p.status === 'active').length}
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-1 tabular-nums">
                    {deletedProducts.length} dans la corbeille
                  </div>
                </div>

                <div className="bg-white border border-neutral-200 p-5">
                  <div className="text-xs text-neutral-500 mb-1">Stocks critiques (≤ 5)</div>
                  <div className="text-2xl font-semibold text-amber-700 tabular-nums">
                    {lowStockProducts.length}
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-1">
                    À réapprovisionner rapidement
                  </div>
                </div>

                <div className="bg-white border border-neutral-200 p-5">
                  <div className="text-xs text-neutral-500 mb-1">Paniers actifs & clients</div>
                  <div className="text-2xl font-semibold text-neutral-900 tabular-nums">
                    {activeCarts.length} / {users.length}
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-1">
                    Paniers en cours · Comptes
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Orders */}
                <div className="lg:col-span-2 bg-white border border-neutral-200">
                  <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
                    <h2 className="text-sm font-semibold">Dernières commandes</h2>
                    <button
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-medium text-neutral-600 hover:text-neutral-900"
                    >
                      Tout voir
                    </button>
                  </div>
                  {orders.length === 0 ? (
                    <div className="p-8 text-center text-xs text-neutral-500 space-y-3">
                      <p>Aucune commande enregistrée pour le moment.</p>
                      <button
                        onClick={() => {
                          setEditingOrder(null);
                          setOrderModalOpen(true);
                        }}
                        className="px-4 py-2 bg-neutral-900 text-white rounded-md text-xs font-medium"
                      >
                        Créer une commande test
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
                          <tr>
                            <th className="py-2.5 px-4 font-medium">Commande</th>
                            <th className="py-2.5 px-4 font-medium">Client</th>
                            <th className="py-2.5 px-4 font-medium">Statut</th>
                            <th className="py-2.5 px-4 font-medium text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200">
                          {orders.slice(0, 6).map((order) => (
                            <tr
                              key={order.id}
                              onClick={() => {
                                setEditingOrder(order);
                                setOrderModalOpen(true);
                              }}
                              className="hover:bg-neutral-50 cursor-pointer"
                            >
                              <td className="py-3 px-4 font-mono font-medium">
                                {order.orderNumber}
                              </td>
                              <td className="py-3 px-4">{order.customerName}</td>
                              <td className="py-3 px-4">
                                <span
                                  className={`px-2 py-0.5 border text-[11px] font-medium ${
                                    ORDER_STATUS_LABELS[order.status].style
                                  }`}
                                >
                                  {ORDER_STATUS_LABELS[order.status].label}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right font-semibold tabular-nums">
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
                <div className="bg-white border border-neutral-200">
                  <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
                    <h2 className="text-sm font-semibold">Alertes stock</h2>
                    <button
                      onClick={() => setActiveTab('inventory')}
                      className="text-xs font-medium text-neutral-600 hover:text-neutral-900"
                    >
                      Gérer stocks
                    </button>
                  </div>
                  {lowStockProducts.length === 0 ? (
                    <div className="p-8 text-center text-xs text-neutral-500">
                      Tous les stocks sont à un niveau sain.
                    </div>
                  ) : (
                    <div className="divide-y divide-neutral-200">
                      {lowStockProducts.slice(0, 6).map((p) => (
                        <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-neutral-900 truncate">
                              {p.name}
                            </div>
                            <div className="text-[11px] text-neutral-500 font-mono">{p.sku}</div>
                          </div>
                          <span
                            className={`text-xs font-semibold tabular-nums shrink-0 ${
                              (p.stock ?? 0) === 0 ? 'text-red-600' : 'text-amber-700'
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
            <div className="bg-white border border-neutral-200">
              <div className="p-4 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-1 bg-neutral-100 p-1 rounded-md">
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
                      { id: 'deleted', label: `Supprimés (${deletedProducts.length})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setProductFilter(tab.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                        productFilter === tab.id
                          ? 'bg-white text-neutral-900 shadow-xs'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                    />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Rechercher produit ou SKU..."
                      className="border border-neutral-300 rounded-md pl-8 pr-3 py-1.5 text-xs w-60 focus:outline-none focus:border-neutral-900"
                    />
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="p-8 text-center text-xs text-neutral-500">
                  Chargement des produits...
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <p className="text-sm text-neutral-600">
                    {productFilter === 'deleted'
                      ? 'Aucun produit dans la corbeille.'
                      : 'Aucun produit trouvé.'}
                  </p>
                  {products.length === 0 && (
                    <button
                      onClick={handleSeedCatalog}
                      className="px-4 py-2 bg-neutral-900 text-white text-xs font-medium rounded-md"
                    >
                      Importer le catalogue initial
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
                      <tr>
                        <th className="py-3 px-4 font-medium">Produit</th>
                        <th className="py-3 px-4 font-medium">Catégorie</th>
                        <th className="py-3 px-4 font-medium">Statut</th>
                        <th className="py-3 px-4 font-medium text-right">Stock</th>
                        <th className="py-3 px-4 font-medium text-right">Prix</th>
                        <th className="py-3 px-4 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {filteredProducts.map((product) => (
                        <tr key={product.id} className="hover:bg-neutral-50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={product.image}
                                alt={product.name}
                                className="w-10 h-10 object-cover bg-neutral-100 border border-neutral-200 shrink-0"
                                referrerPolicy="no-referrer"
                              />
                              <div className="min-w-0">
                                <div className="font-medium text-neutral-900 truncate max-w-[240px]">
                                  {product.name}
                                </div>
                                <div className="text-[11px] text-neutral-500 font-mono">
                                  {product.sku ?? product.id}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-neutral-600">{product.category}</td>
                          <td className="py-3 px-4">
                            {product.status === 'active' && (
                              <span className="px-2 py-0.5 text-[11px] font-medium border border-emerald-200 bg-emerald-50 text-emerald-700">
                                Actif
                              </span>
                            )}
                            {product.status === 'draft' && (
                              <span className="px-2 py-0.5 text-[11px] font-medium border border-amber-200 bg-amber-50 text-amber-700">
                                Brouillon
                              </span>
                            )}
                            {product.status === 'deleted' && (
                              <span className="px-2 py-0.5 text-[11px] font-medium border border-red-200 bg-red-50 text-red-700">
                                Supprimé
                              </span>
                            )}
                          </td>
                          <td
                            className={`py-3 px-4 text-right tabular-nums font-medium ${
                              (product.stock ?? 0) === 0
                                ? 'text-red-600'
                                : (product.stock ?? 0) <= 5
                                ? 'text-amber-700'
                                : 'text-neutral-900'
                            }`}
                          >
                            {product.stock ?? 0} en stock
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-semibold">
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
                                    className="px-2.5 py-1 text-[11px] font-medium border border-neutral-300 rounded hover:bg-neutral-100 inline-flex items-center gap-1"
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
                                    className="px-2.5 py-1 text-[11px] font-medium text-red-600 border border-red-200 rounded hover:bg-red-50 inline-flex items-center gap-1"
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
                                    className="p-1.5 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/60 rounded"
                                  >
                                    <Edit3 size={14} />
                                  </button>
                                  <button
                                    onClick={async () => {
                                      await softDeleteProduct(product.id);
                                      onNotify(`${product.name} déplacé dans les produits supprimés.`);
                                    }}
                                    title="Mettre à la corbeille"
                                    className="p-1.5 text-neutral-500 hover:text-red-600 hover:bg-red-50 rounded"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ==================== INVENTORY / STOCKS ==================== */}
          {activeTab === 'inventory' && (
            <div className="bg-white border border-neutral-200">
              <div className="p-4 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-md">
                  {(
                    [
                      { id: 'all', label: `Tous (${activeProducts.length})` },
                      {
                        id: 'low',
                        label: `Stock faible (${
                          activeProducts.filter((p) => (p.stock ?? 0) > 0 && (p.stock ?? 0) <= 5)
                            .length
                        })`,
                      },
                      {
                        id: 'out',
                        label: `Rupture (${
                          activeProducts.filter((p) => (p.stock ?? 0) === 0).length
                        })`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setInventoryFilter(tab.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                        inventoryFilter === tab.id
                          ? 'bg-white text-neutral-900 shadow-xs'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                  />
                  <input
                    type="text"
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                    placeholder="Filtrer par nom ou SKU..."
                    className="border border-neutral-300 rounded-md pl-8 pr-3 py-1.5 text-xs w-60 focus:outline-none focus:border-neutral-900"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
                    <tr>
                      <th className="py-3 px-4 font-medium">Produit</th>
                      <th className="py-3 px-4 font-medium">SKU</th>
                      <th className="py-3 px-4 font-medium">État</th>
                      <th className="py-3 px-4 font-medium text-right">Stock actuel</th>
                      <th className="py-3 px-4 font-medium text-right">Ajustement rapide</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {filteredInventory.map((product) => {
                      const currentStock = product.stock ?? 0;
                      const draftVal = stockDrafts[product.id] ?? currentStock;
                      return (
                        <tr key={product.id} className="hover:bg-neutral-50">
                          <td className="py-3 px-4 font-medium text-neutral-900">{product.name}</td>
                          <td className="py-3 px-4 font-mono text-neutral-500">
                            {product.sku ?? product.id}
                          </td>
                          <td className="py-3 px-4">
                            {currentStock === 0 ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-red-200 bg-red-50 text-red-700 text-[11px] font-medium">
                                <AlertTriangle size={11} />
                                Rupture
                              </span>
                            ) : currentStock <= 5 ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-amber-200 bg-amber-50 text-amber-700 text-[11px] font-medium">
                                <AlertTriangle size={11} />
                                Stock faible
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-emerald-200 bg-emerald-50 text-emerald-700 text-[11px] font-medium">
                                <CheckCircle2 size={11} />
                                Disponible
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-semibold">
                            {currentStock}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={async () => {
                                  await adjustProductStock(product.id, Math.max(0, currentStock - 1));
                                  onNotify(`Stock mis à jour (${product.name})`);
                                }}
                                className="p-1.5 border border-neutral-300 rounded hover:bg-neutral-100"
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
                                className="w-16 border border-neutral-300 rounded px-2 py-1 text-center tabular-nums text-xs"
                              />
                              <button
                                onClick={async () => {
                                  await adjustProductStock(product.id, currentStock + 1);
                                  onNotify(`Stock mis à jour (${product.name})`);
                                }}
                                className="p-1.5 border border-neutral-300 rounded hover:bg-neutral-100"
                                aria-label="Augmenter le stock"
                              >
                                <Plus size={12} />
                              </button>
                              {draftVal !== currentStock && (
                                <button
                                  onClick={async () => {
                                    await adjustProductStock(product.id, draftVal);
                                    onNotify(`Stock de ${product.name} défini à ${draftVal}.`);
                                  }}
                                  className="px-2.5 py-1 bg-neutral-900 text-white rounded text-[11px] font-medium"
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
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-base font-semibold">Catalogues & Collections</h2>
                  <p className="text-xs text-neutral-500">
                    Organisez vos produits en collections éditoriales et campagnes.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingCatalog(null);
                    setCatalogModalOpen(true);
                  }}
                  className="px-4 py-2 bg-neutral-900 text-white text-xs font-medium rounded-md hover:bg-neutral-800 inline-flex items-center gap-2"
                >
                  <Plus size={14} />
                  Nouveau catalogue
                </button>
              </div>

              <div className="bg-white border border-neutral-200 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
                    <tr>
                      <th className="py-3 px-4 font-medium">Nom du catalogue</th>
                      <th className="py-3 px-4 font-medium">Slug</th>
                      <th className="py-3 px-4 font-medium">Produits liés</th>
                      <th className="py-3 px-4 font-medium">Statut</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {catalogs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-neutral-500">
                          Aucun catalogue créé. Cliquez sur « Nouveau catalogue » ou synchronisez le
                          catalogue initial.
                        </td>
                      </tr>
                    ) : (
                      catalogs.map((cat) => {
                        const linkedCount = activeProducts.filter(
                          (p) => p.catalogId === cat.id
                        ).length;
                        return (
                          <tr key={cat.id} className="hover:bg-neutral-50">
                            <td className="py-3 px-4">
                              <div className="font-medium text-neutral-900">{cat.name}</div>
                              {cat.description && (
                                <div className="text-[11px] text-neutral-500 truncate max-w-md">
                                  {cat.description}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 font-mono text-neutral-500">{cat.slug}</td>
                            <td className="py-3 px-4 tabular-nums font-medium">{linkedCount}</td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 text-[11px] font-medium border ${
                                  cat.status === 'active'
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-amber-200 bg-amber-50 text-amber-700'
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
                                  className="p-1.5 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/60 rounded"
                                  title="Modifier"
                                >
                                  <Edit3 size={14} />
                                </button>
                                <button
                                  onClick={async () => {
                                    await deleteCatalog(cat.id);
                                    onNotify(`Catalogue "${cat.name}" supprimé.`);
                                  }}
                                  className="p-1.5 text-neutral-500 hover:text-red-600 hover:bg-red-50 rounded"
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
            <div className="bg-white border border-neutral-200">
              <div className="p-4 border-b border-neutral-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-1 bg-neutral-100 p-1 rounded-md">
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
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                        orderFilter === tab.id
                          ? 'bg-white text-neutral-900 shadow-xs'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                    />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="N° commande ou client..."
                      className="border border-neutral-300 rounded-md pl-8 pr-3 py-1.5 text-xs w-52 focus:outline-none focus:border-neutral-900"
                    />
                  </div>
                  <button
                    onClick={() => {
                      setEditingOrder(null);
                      setOrderModalOpen(true);
                    }}
                    className="px-3.5 py-1.5 bg-neutral-900 text-white text-xs font-medium rounded-md hover:bg-neutral-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Plus size={14} />
                    Créer commande
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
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
                  <tbody className="divide-y divide-neutral-200">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-neutral-500">
                          Aucune commande trouvée.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-neutral-50">
                          <td className="py-3 px-4 font-mono font-medium">{order.orderNumber}</td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-neutral-900">{order.customerName}</div>
                            <div className="text-[11px] text-neutral-500">
                              {order.customerPhone}
                            </div>
                          </td>
                          <td className="py-3 px-4 uppercase text-neutral-600">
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
                          <td className="py-3 px-4 text-right tabular-nums">
                            {order.items.reduce((acc, i) => acc + i.quantity, 0)}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-semibold">
                            {formatPrice(order.totalAmount)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => {
                                setEditingOrder(order);
                                setOrderModalOpen(true);
                              }}
                              className="px-3 py-1 border border-neutral-300 rounded text-[11px] font-medium hover:bg-neutral-100"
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
            <div className="bg-white border border-neutral-200">
              <div className="p-4 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-md">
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
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                        userRoleFilter === tab.id
                          ? 'bg-white text-neutral-900 shadow-xs'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                  />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Rechercher un utilisateur..."
                    className="border border-neutral-300 rounded-md pl-8 pr-3 py-1.5 text-xs w-60 focus:outline-none focus:border-neutral-900"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
                    <tr>
                      <th className="py-3 px-4 font-medium">Utilisateur</th>
                      <th className="py-3 px-4 font-medium">Email</th>
                      <th className="py-3 px-4 font-medium">Rôle</th>
                      <th className="py-3 px-4 font-medium">Statut</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-neutral-500">
                          Aucun utilisateur enregistré pour le moment.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => (
                        <tr key={u.uid} className="hover:bg-neutral-50">
                          <td className="py-3 px-4 font-medium text-neutral-900">
                            {u.displayName}
                          </td>
                          <td className="py-3 px-4 text-neutral-600">{u.email}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-medium border ${
                                u.role === 'admin'
                                  ? 'border-neutral-900 bg-neutral-900 text-white'
                                  : 'border-neutral-200 bg-neutral-50 text-neutral-700'
                              }`}
                            >
                              {u.role === 'admin' ? 'Administrateur' : 'Client'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-medium border ${
                                u.status === 'active'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : 'border-red-200 bg-red-50 text-red-700'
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
                                className="px-2.5 py-1 border border-neutral-300 rounded text-[11px] font-medium hover:bg-neutral-100"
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
                                className="px-2.5 py-1 border border-neutral-300 rounded text-[11px] font-medium hover:bg-neutral-100"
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
            <div className="bg-white border border-neutral-200">
              <div className="p-4 border-b border-neutral-200 flex justify-between items-center">
                <div>
                  <h2 className="text-sm font-semibold">Paniers clients synchronisés</h2>
                  <p className="text-xs text-neutral-500">
                    Suivez les paniers actifs, convertis ou abandonnés par les clients connectés.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
                    <tr>
                      <th className="py-3 px-4 font-medium">Client</th>
                      <th className="py-3 px-4 font-medium">Articles</th>
                      <th className="py-3 px-4 font-medium">Statut</th>
                      <th className="py-3 px-4 font-medium text-right">Montant</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {carts.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-neutral-500">
                          Aucun panier client synchronisé pour le moment.
                        </td>
                      </tr>
                    ) : (
                      carts.map((cart) => (
                        <tr key={cart.id} className="hover:bg-neutral-50">
                          <td className="py-3 px-4">
                            <div className="font-medium text-neutral-900">
                              {cart.userName || 'Client'}
                            </div>
                            <div className="text-[11px] text-neutral-500">
                              {cart.userEmail || cart.userId}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="text-neutral-800 tabular-nums">
                              {cart.itemCount} article(s)
                            </div>
                            <div className="text-[11px] text-neutral-500 truncate max-w-xs">
                              {cart.items.map((i) => `${i.name} (x${i.quantity})`).join(', ') ||
                                'Panier vidé'}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-medium border ${
                                cart.status === 'active'
                                  ? 'border-blue-200 bg-blue-50 text-blue-700'
                                  : cart.status === 'converted'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : 'border-amber-200 bg-amber-50 text-amber-700'
                              }`}
                            >
                              {cart.status === 'active'
                                ? 'Actif'
                                : cart.status === 'converted'
                                ? 'Converti'
                                : 'Abandonné'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-semibold">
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
                                  className="px-2.5 py-1 border border-neutral-300 rounded text-[11px] font-medium hover:bg-neutral-100"
                                >
                                  Marquer abandonné
                                </button>
                              )}
                              <button
                                onClick={async () => {
                                  await deleteCartByAdmin(cart.id);
                                  onNotify('Panier supprimé.');
                                }}
                                className="p-1.5 text-neutral-500 hover:text-red-600 hover:bg-red-50 rounded"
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
                className="lg:col-span-2 bg-white border border-neutral-200 p-6 space-y-5 text-sm"
              >
                <div>
                  <h2 className="text-base font-semibold">Informations de la boutique</h2>
                  <p className="text-xs text-neutral-500">
                    Ces informations apparaissent dans la barre supérieure et le pied de page.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Nom de la boutique
                    </label>
                    <input
                      type="text"
                      value={storeSettings.name}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Slogan
                    </label>
                    <input
                      type="text"
                      value={storeSettings.tagline ?? ''}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, tagline: e.target.value }))
                      }
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Téléphone
                    </label>
                    <input
                      type="text"
                      value={storeSettings.phone}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Email support
                    </label>
                    <input
                      type="email"
                      value={storeSettings.email}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, email: e.target.value }))
                      }
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Horaires d’ouverture
                    </label>
                    <input
                      type="text"
                      value={storeSettings.hours ?? ''}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, hours: e.target.value }))
                      }
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Ville / Pays
                    </label>
                    <input
                      type="text"
                      value={storeSettings.location ?? ''}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({ ...prev, location: e.target.value }))
                      }
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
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
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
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
                      className="w-full border border-neutral-300 rounded-md px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-neutral-200 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="px-5 py-2.5 bg-neutral-900 text-white text-xs font-medium rounded-md hover:bg-neutral-800 disabled:opacity-50"
                  >
                    {savingSettings ? 'Enregistrement...' : 'Enregistrer les paramètres'}
                  </button>
                </div>
              </form>

              <div className="bg-white border border-neutral-200 p-6 space-y-4 h-fit">
                <h3 className="text-sm font-semibold">Synchronisation catalogue</h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Réimportez les 21 articles et 4 catalogues initiaux d’ArtéNova Shop dans Firestore
                  si besoin.
                </p>
                <button
                  onClick={handleSeedCatalog}
                  disabled={seeding}
                  className="w-full px-4 py-2.5 border border-neutral-300 text-neutral-800 text-xs font-medium rounded-md hover:bg-neutral-50 inline-flex items-center justify-center gap-2"
                >
                  <Database size={14} />
                  {seeding ? 'Synchronisation...' : 'Synchroniser le catalogue initial'}
                </button>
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
