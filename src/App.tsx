import { useState, useMemo, useEffect, useRef, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { ArrowRight, Instagram, Facebook, Twitter, Mail, Phone, Clock } from 'lucide-react';
import { Category, Product, CartItem, Catalog, SeoGeoConfig, StoreSettings } from './types';
import { PRODUCTS, BLOG_POSTS, STORE_INFO } from './constants';
import { validateEmail } from './utils/shopUtils';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_SEO_GEO_CONFIG,
  checkIsAdminUser,
  signInWithGoogleAndSyncProfile,
  signOutAccount,
  syncCartToFirestore,
  timestampToIso,
} from './services/storeService';
import { applySeoGeoToDocument, trackAnalyticsEvent } from './services/analyticsService';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import CartDrawer from './components/CartDrawer';
import ProductModal from './components/ProductModal';
import BlogSection from './components/BlogSection';
import CheckoutModal from './components/CheckoutModal';
import AboutSection from './components/AboutSection';
import ServicesSection from './components/ServicesSection';
import DealsSection from './components/DealsSection';
import InfoModal, { InfoModalType } from './components/InfoModal';
import Toast from './components/Toast';
import AdminDashboard from './components/admin/AdminDashboard';
import AdminLockModal from './components/admin/AdminLockModal';

const CART_STORAGE_KEY = 'artenova_cart_v1';
const WISHLIST_STORAGE_KEY = 'artenova_wishlist_v1';

export default function App() {
  const [isPasscodeUnlocked, setIsPasscodeUnlocked] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'storefront' | 'admin'>('storefront');
  const [isLockModalOpen, setIsLockModalOpen] = useState(false);

  // Firebase Auth State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Live Firestore Catalog & SEO/GEO State
  const [liveProducts, setLiveProducts] = useState<Product[] | null>(null);
  const [liveCatalogs, setLiveCatalogs] = useState<Catalog[]>([]);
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

  const initialPageTrackedRef = useRef(false);

  // Storefront UI State
  const [activeCategory, setActiveCategory] = useState<Category>('Toutes');
  const [activeCatalogId, setActiveCatalogId] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [infoModal, setInfoModal] = useState<InfoModalType>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      const adminFlag = await checkIsAdminUser(currentUser);
      setIsAdmin(adminFlag);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Live Public Storefront Products Listener
  useEffect(() => {
    const productsQuery = query(
      collection(db, 'products'),
      where('status', '==', 'active'),
      limit(100)
    );
    const unsubProducts = onSnapshot(
      productsQuery,
      (snap) => {
        if (snap.empty) {
          setLiveProducts(null);
          return;
        }
        setLiveProducts(
          snap.docs.map((d) => {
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
              stock: typeof data.stock === 'number' ? data.stock : 10,
              status: data.status,
              isDeal: Boolean(data.isDeal),
              rating: typeof data.rating === 'number' ? data.rating : 5,
              image: String(data.image ?? ''),
              description: String(data.description ?? ''),
              sizes: Array.isArray(data.sizes) ? data.sizes : undefined,
              colors: Array.isArray(data.colors) ? data.colors : undefined,
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'products')
    );

    const catalogsQuery = query(
      collection(db, 'catalogs'),
      where('status', '==', 'active'),
      limit(20)
    );
    const unsubCatalogs = onSnapshot(
      catalogsQuery,
      (snap) => {
        setLiveCatalogs(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name ?? ''),
              slug: String(data.slug ?? ''),
              description: data.description ? String(data.description) : undefined,
              status: 'active',
              featured: Boolean(data.featured),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'catalogs')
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
      unsubSettings();
      unsubSeoGeo();
    };
  }, []);

  // Secret Keyboard Shortcut for Camouflaged Admin Gate (Ctrl+Shift+A / Ctrl+Shift+L or Cmd+Shift+A / Cmd+Shift+L)
  useEffect(() => {
    try {
      sessionStorage.removeItem('artenova_admin_unlocked_v1');
    } catch {
      // Ignore
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (key === 'a' || key === 'l')) {
        e.preventDefault();
        if (viewMode === 'storefront') {
          setIsPasscodeUnlocked(false);
          setIsLockModalOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode]);

  // LocalStorage Persistence
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage errors
    }
  }, [wishlist]);

  // Debounced Cart Sync to Firestore when user is signed in
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || cartItems.length === 0) return;
    const timer = setTimeout(() => {
      syncCartToFirestore(user, cartItems, 'active').catch(() => {
        // Handled cleanly inside syncCartToFirestore
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [authReady, user, cartItems]);

  const showNotification = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3200);
  };

  const catalogProducts = useMemo(
    () => (liveProducts && liveProducts.length > 0 ? liveProducts : PRODUCTS),
    [liveProducts]
  );

  // Apply SEO & GEO metadata + Schema.org JSON-LD dynamically
  useEffect(() => {
    applySeoGeoToDocument(seoGeoConfig, catalogProducts);
  }, [seoGeoConfig, catalogProducts]);

  // Initial Storefront Page View Tracking (non-blocking)
  useEffect(() => {
    if (viewMode === 'storefront' && !initialPageTrackedRef.current) {
      initialPageTrackedRef.current = true;
      trackAnalyticsEvent({
        type: 'page_view',
        page: 'Accueil Boutique',
      });
    }
  }, [viewMode]);

  // Debounced Search Analytics Tracking
  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (trimmed.length < 2) return;
    const timer = setTimeout(() => {
      trackAnalyticsEvent({
        type: 'search',
        page: 'Catalogue Boutique',
        searchQuery: trimmed,
      });
    }, 900);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const weeklyDeals = useMemo(
    () => catalogProducts.filter((p) => p.isDeal),
    [catalogProducts]
  );

  const filteredProducts = useMemo(() => {
    return catalogProducts.filter((p) => {
      const matchCategory = activeCategory === 'Toutes' || p.category === activeCategory;
      const matchCatalog = activeCatalogId === 'all' || p.catalogId === activeCatalogId;
      const matchSearch =
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchWishlist = !showWishlistOnly || wishlist.includes(p.id);
      return matchCategory && matchCatalog && matchSearch && matchWishlist;
    });
  }, [catalogProducts, activeCategory, activeCatalogId, searchTerm, showWishlistOnly, wishlist]);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const toggleWishlist = (id: string) => {
    const product = catalogProducts.find((p) => p.id === id);
    setWishlist((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        showNotification(`${product?.name ?? 'Produit'} retiré des favoris`);
        return prev.filter((item) => item !== id);
      }
      showNotification(`${product?.name ?? 'Produit'} ajouté aux favoris`);
      return [...prev, id];
    });
  };

  const addToCart = (product: Product, selectedSize?: string, selectedColor?: string) => {
    if (typeof product.stock === 'number' && product.stock <= 0) {
      showNotification(`${product.name} est actuellement en rupture de stock.`);
      return;
    }

    const resolvedSize = selectedSize ?? product.sizes?.[0];
    const resolvedColor = selectedColor ?? product.colors?.[0]?.name;

    setCartItems((prev) => {
      const existing = prev.find(
        (item) =>
          item.id === product.id &&
          item.selectedSize === resolvedSize &&
          item.selectedColor === resolvedColor
      );
      if (existing) {
        return prev.map((item) =>
          item.id === product.id &&
          item.selectedSize === resolvedSize &&
          item.selectedColor === resolvedColor
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          ...product,
          quantity: 1,
          selectedSize: resolvedSize,
          selectedColor: resolvedColor,
        },
      ];
    });
    showNotification(`${product.name} ajouté au panier !`);
    trackAnalyticsEvent({
      type: 'add_to_cart',
      page: 'Catalogue Boutique',
      productId: product.id,
      productName: product.name,
      category: product.category,
      amount: product.price,
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (
    id: string,
    delta: number,
    selectedSize?: string,
    selectedColor?: string
  ) => {
    setCartItems((prev) =>
      prev.map((item) => {
        if (
          item.id === id &&
          item.selectedSize === selectedSize &&
          item.selectedColor === selectedColor
        ) {
          const newQty = Math.max(1, item.quantity + delta);
          return { ...item, quantity: newQty };
        }
        return item;
      })
    );
  };

  const removeCartItem = (id: string, selectedSize?: string, selectedColor?: string) => {
    setCartItems((prev) =>
      prev.filter(
        (item) =>
          !(
            item.id === id &&
            item.selectedSize === selectedSize &&
            item.selectedColor === selectedColor
          )
      )
    );
  };

  const handleNewsletterSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validateEmail(newsletterEmail)) {
      showNotification('Veuillez entrer une adresse e-mail valide.');
      return;
    }
    showNotification(`Merci pour votre inscription avec l'email : ${newsletterEmail}`);
    setNewsletterEmail('');
  };

  const totalItems = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const isDefaultView =
    activeCategory === 'Toutes' &&
    activeCatalogId === 'all' &&
    searchTerm === '' &&
    !showWishlistOnly;

  const handleLockAdmin = () => {
    setIsPasscodeUnlocked(false);
    setViewMode('storefront');
    window.location.hash = '';
    showNotification('Espace admin verrouillé.');
  };

  const handleOpenLockedAdminGate = () => {
    setIsPasscodeUnlocked(false);
    setIsLockModalOpen(true);
  };

  // ==================== ADMIN VIEW (LOCKED & CAMOUFLAGED) ====================
  if (viewMode === 'admin' && isPasscodeUnlocked) {
    return (
      <>
        <AdminDashboard
          user={user}
          authReady={authReady}
          isAdmin={isAdmin}
          onExitAdmin={handleLockAdmin}
          onLockAdmin={handleLockAdmin}
          onNotify={showNotification}
        />
        <Toast message={toastMessage} />
      </>
    );
  }

  // ==================== STOREFRONT VIEW ====================
  return (
    <div className="min-h-screen flex flex-col bg-off-white selection:bg-gold selection:text-white">
      <Navbar
        cartCount={totalItems}
        wishlistCount={wishlist.length}
        showWishlistOnly={showWishlistOnly}
        user={user}
        storeSettings={storeSettings}
        onSignIn={async () => {
          try {
            await signInWithGoogleAndSyncProfile();
            showNotification('Connexion réussie !');
          } catch {
            showNotification('Connexion annulée.');
          }
        }}
        onSignOut={async () => {
          await signOutAccount();
          showNotification('Vous êtes déconnecté.');
        }}
        onToggleWishlistView={() => {
          setShowWishlistOnly((prev) => !prev);
          scrollToSection('shop-grid');
        }}
        onOpenCart={() => setIsCartOpen(true)}
        onNavigateSection={scrollToSection}
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
      />

      <main className="flex-grow">
        {/* Hero Banner */}
        {isDefaultView && (
          <section className="relative min-h-[82vh] flex items-center overflow-hidden">
            <div className="absolute right-0 top-0 w-full md:w-3/5 h-full z-0">
              <motion.div
                initial={{ scale: 1.1, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 1.5 }}
                className="w-full h-full"
              >
                <img
                  src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=2070&auto=format&fit=crop"
                  alt="ArtéNova Shop — Collection Mode 2026"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-off-white/60 md:bg-off-white/20" />
              </motion.div>
            </div>

            <div className="container mx-auto px-6 py-16 relative z-10">
              <div className="max-w-2xl">
                <motion.div
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.8, delay: 0.3 }}
                >
                  <span className="text-xs tracking-[0.6em] uppercase mb-6 block text-gold font-bold">
                    {storeSettings.tagline || STORE_INFO.tagline} · 2026
                  </span>
                  <h1 className="font-serif text-6xl sm:text-7xl md:text-9xl mb-8 leading-[0.9]">
                    Arté
                    <br />
                    <span className="italic ml-8 md:ml-12">Nova</span>
                  </h1>
                  <p className="text-lg md:text-xl text-charcoal/80 mb-10 font-light leading-relaxed max-w-md">
                    Découvrez notre sélection de créations de mode de qualité supérieure. Chaque
                    pièce est pensée avec exigence pour incarner l’excellence et l’intemporalité.
                  </p>
                  <div className="flex flex-wrap gap-4">
                    <button
                      onClick={() => scrollToSection('shop-grid')}
                      className="bg-charcoal text-off-white px-10 py-5 text-sm font-bold tracking-[0.2em] uppercase hover:bg-gold transition-all duration-300 flex items-center gap-4 group"
                    >
                      Acheter maintenant
                      <ArrowRight
                        size={18}
                        className="group-hover:translate-x-1 transition-transform"
                      />
                    </button>
                    <button
                      onClick={() => scrollToSection('about')}
                      className="bg-white/85 backdrop-blur-sm border border-charcoal/20 text-charcoal px-8 py-5 text-sm font-bold tracking-[0.2em] uppercase hover:border-gold hover:text-gold transition-all duration-300"
                    >
                      En savoir plus
                    </button>
                  </div>
                </motion.div>
              </div>
            </div>

            <div className="absolute bottom-12 left-6 hidden md:flex items-center gap-12 vertical-text text-[10px] tracking-[0.3em] font-bold opacity-30">
              <span>{storeSettings.location || STORE_INFO.location}</span>
              <span>Qualité Premium</span>
              <span>2026</span>
            </div>

            <div className="absolute bottom-0 right-0 w-1/2 h-1 bg-gradient-to-r from-transparent to-gold opacity-30" />
          </section>
        )}

        {/* Product Grid Section */}
        <section id="shop-grid" className="py-24 container mx-auto px-6">
          <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mb-10">
            <div>
              <h2 className="font-serif text-4xl md:text-5xl mb-4">
                {showWishlistOnly
                  ? 'Mes Favoris'
                  : activeCategory !== 'Toutes'
                  ? activeCategory
                  : 'Toutes les collections'}
              </h2>
              <div className="w-20 h-1 bg-gold/50" />
            </div>
            <div className="flex items-center gap-4">
              {showWishlistOnly && (
                <button
                  onClick={() => setShowWishlistOnly(false)}
                  className="text-xs font-bold uppercase tracking-widest underline underline-offset-4 hover:text-gold"
                >
                  Voir toute la boutique
                </button>
              )}
              <p className="text-sm font-medium text-charcoal/40 uppercase tracking-widest tabular-nums">
                {filteredProducts.length} Produits
              </p>
            </div>
          </div>

          {/* Live Catalog Filter Strip when catalogs exist in Firestore */}
          {liveCatalogs.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-12">
              <button
                onClick={() => setActiveCatalogId('all')}
                className={`px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] border transition-colors ${
                  activeCatalogId === 'all'
                    ? 'bg-charcoal text-white border-charcoal'
                    : 'bg-white text-charcoal/70 border-charcoal/15 hover:border-gold'
                }`}
              >
                Tous les catalogues
              </button>
              {liveCatalogs.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCatalogId(cat.id)}
                  className={`px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] border transition-colors ${
                    activeCatalogId === cat.id
                      ? 'bg-charcoal text-white border-charcoal'
                      : 'bg-white text-charcoal/70 border-charcoal/15 hover:border-gold'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-12 gap-x-4 md:gap-y-16 md:gap-x-8">
              {filteredProducts.map((product: Product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted={wishlist.includes(product.id)}
                  onAddToCart={(p: Product) => addToCart(p)}
                  onToggleWishlist={toggleWishlist}
                  onViewDetails={(p: Product) => {
                    setSelectedProduct(p);
                    trackAnalyticsEvent({
                      type: 'product_view',
                      page: `Produit: ${p.name}`,
                      productId: p.id,
                      productName: p.name,
                      category: p.category,
                      amount: p.price,
                    });
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="py-32 text-center border-2 border-dashed border-charcoal/10 rounded-xl">
              <p className="font-serif text-2xl italic text-charcoal/40 mb-6">
                {showWishlistOnly
                  ? 'Votre liste de favoris est vide.'
                  : 'Aucun produit trouvé pour votre recherche.'}
              </p>
              <button
                onClick={() => {
                  setActiveCategory('Toutes');
                  setActiveCatalogId('all');
                  setSearchTerm('');
                  setShowWishlistOnly(false);
                }}
                className="text-xs font-bold tracking-widest uppercase underline underline-offset-8 decoration-gold"
              >
                Réinitialiser les filtres
              </button>
            </div>
          )}
        </section>

        {/* Weekly Deals + Live Countdown */}
        {isDefaultView && (
          <DealsSection
            deals={weeklyDeals}
            onAddToCart={(p) => addToCart(p)}
            onViewDetails={(p) => {
              setSelectedProduct(p);
              trackAnalyticsEvent({
                type: 'product_view',
                page: `Offre: ${p.name}`,
                productId: p.id,
                productName: p.name,
                category: p.category,
                amount: p.price,
              });
            }}
          />
        )}

        {/* About Section */}
        {isDefaultView && (
          <AboutSection onExploreProducts={() => scrollToSection('shop-grid')} />
        )}

        {/* Services Section */}
        {isDefaultView && <ServicesSection />}

        {/* Blog Section */}
        {isDefaultView && <BlogSection posts={BLOG_POSTS} />}

        {/* Newsletter / CTA Section */}
        <section className="bg-charcoal py-28 overflow-hidden relative">
          <div className="container mx-auto px-6 relative z-10 text-center">
            <h2 className="font-serif text-4xl md:text-6xl text-off-white mb-6">
              Abonnez-vous à notre Newsletter
            </h2>
            <p className="text-off-white/60 mb-12 max-w-lg mx-auto font-light leading-relaxed">
              Recevez nos dernières offres, sorties exclusives, nouveautés et 15% de réduction sur
              votre première commande.
            </p>
            <form
              onSubmit={handleNewsletterSubmit}
              className="max-w-md mx-auto flex flex-col sm:flex-row gap-4"
            >
              <div className="flex-grow relative">
                <Mail
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-off-white/30"
                  size={18}
                />
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Votre adresse email"
                  className="w-full bg-white/5 border border-white/10 rounded-sm py-5 pl-12 pr-4 text-off-white focus:outline-none focus:border-gold transition-colors font-light"
                />
              </div>
              <button
                type="submit"
                className="bg-off-white text-charcoal px-10 py-5 font-bold tracking-widest uppercase hover:bg-gold hover:text-off-white transition-all duration-300"
              >
                S'inscrire
              </button>
            </form>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="contact" className="bg-white border-t border-charcoal/10 pt-20 pb-12">
        <div className="container mx-auto px-6">
          {/* Contact Banner */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-16 mb-16 border-b border-charcoal/10">
            <a
              href={`tel:${storeSettings.phone.replace(/[^+\d]/g, '')}`}
              className="flex items-center gap-4 p-5 bg-off-white hover:border-gold border border-transparent transition-colors"
            >
              <Phone size={20} className="text-gold flex-shrink-0" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-charcoal/50">
                  Appelez-nous
                </div>
                <div className="font-medium text-sm text-charcoal">{storeSettings.phone}</div>
              </div>
            </a>

            <a
              href={`mailto:${storeSettings.email}`}
              className="flex items-center gap-4 p-5 bg-off-white hover:border-gold border border-transparent transition-colors"
            >
              <Mail size={20} className="text-gold flex-shrink-0" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-charcoal/50">
                  E-mail
                </div>
                <div className="font-medium text-sm text-charcoal">{storeSettings.email}</div>
              </div>
            </a>

            <div className="flex items-center gap-4 p-5 bg-off-white border border-transparent">
              <Clock size={20} className="text-gold flex-shrink-0" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-charcoal/50">
                  Horaires d’ouverture
                </div>
                <div className="font-medium text-sm text-charcoal">
                  {storeSettings.hours || STORE_INFO.hours}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-16 mb-20">
            <div className="md:col-span-1">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 border-2 border-charcoal rounded-sm flex items-center justify-center">
                  <span className="font-serif text-xl font-light">A</span>
                </div>
                <div className="flex flex-col -space-y-1">
                  <span className="font-serif text-2xl font-bold uppercase tracking-wider">
                    ArtéNova
                  </span>
                  <button
                    type="button"
                    onClick={handleOpenLockedAdminGate}
                    className="font-sans text-[9px] tracking-[0.35em] font-semibold uppercase text-charcoal/55 text-left cursor-default select-none focus:outline-none"
                  >
                    Shop
                  </button>
                </div>
              </div>
              <p className="text-charcoal/55 leading-relaxed font-light mb-8">
                ArtéNova{' '}
                <button
                  type="button"
                  onClick={handleOpenLockedAdminGate}
                  className="cursor-default select-none focus:outline-none"
                >
                  Shop
                </button>{' '}
                est votre boutique en ligne dédiée aux créations de mode de qualité. Nous valorisons
                la culture africaine et l’excellence.
              </p>
              <div className="flex gap-6 text-charcoal/40">
                <button
                  onClick={() => setInfoModal('contact')}
                  aria-label="Instagram"
                  className="hover:text-gold transition-colors"
                >
                  <Instagram size={20} />
                </button>
                <button
                  onClick={() => setInfoModal('contact')}
                  aria-label="Facebook"
                  className="hover:text-gold transition-colors"
                >
                  <Facebook size={20} />
                </button>
                <button
                  onClick={() => setInfoModal('contact')}
                  aria-label="Twitter"
                  className="hover:text-gold transition-colors"
                >
                  <Twitter size={20} />
                </button>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-[10px] tracking-[0.3em] uppercase mb-8">Boutique</h4>
              <ul className="flex flex-col gap-4 text-sm font-medium text-charcoal/60">
                <li>
                  <button
                    onClick={() => {
                      setActiveCategory('Vêtements');
                      scrollToSection('shop-grid');
                    }}
                    className="hover:text-gold transition-colors"
                  >
                    Vêtements
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      setActiveCategory('Chaussures');
                      scrollToSection('shop-grid');
                    }}
                    className="hover:text-gold transition-colors"
                  >
                    Chaussures
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      setActiveCategory('Accessoires');
                      scrollToSection('shop-grid');
                    }}
                    className="hover:text-gold transition-colors"
                  >
                    Accessoires
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      setActiveCategory('Toutes');
                      scrollToSection('deals');
                    }}
                    className="hover:text-gold transition-colors"
                  >
                    Offres de la semaine
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-[10px] tracking-[0.3em] uppercase mb-8">
                Informations
              </h4>
              <ul className="flex flex-col gap-4 text-sm font-medium text-charcoal/60">
                <li>
                  <button
                    onClick={() => scrollToSection('about')}
                    className="hover:text-gold transition-colors"
                  >
                    À propos
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setInfoModal('shipping')}
                    className="hover:text-gold transition-colors"
                  >
                    Livraison & Retours
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setInfoModal('sizes')}
                    className="hover:text-gold transition-colors"
                  >
                    Guide des tailles
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setInfoModal('contact')}
                    className="hover:text-gold transition-colors"
                  >
                    Contact
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-[10px] tracking-[0.3em] uppercase mb-8">Aide</h4>
              <ul className="flex flex-col gap-4 text-sm font-medium text-charcoal/60">
                <li>
                  <button
                    onClick={() => setInfoModal('faq')}
                    className="hover:text-gold transition-colors"
                  >
                    FAQ
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setInfoModal('store')}
                    className="hover:text-gold transition-colors"
                  >
                    Localisateur de boutique
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setInfoModal('tracking')}
                    className="hover:text-gold transition-colors"
                  >
                    Suivi de commande
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setInfoModal('legal')}
                    className="hover:text-gold transition-colors"
                  >
                    Mentions légales
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-center gap-6 border-t border-charcoal/5 pt-12 text-[9px] md:text-[10px] tracking-[0.2em] font-bold uppercase opacity-50">
            <p>
              © 2026{' '}
              {storeSettings.name.toLowerCase().includes('shop') ? (
                <>
                  {storeSettings.name.replace(/\s*shop\s*/i, ' ').trim()}{' '}
                  <button
                    type="button"
                    onClick={handleOpenLockedAdminGate}
                    className="cursor-default select-none uppercase font-bold tracking-[0.2em] focus:outline-none"
                  >
                    Shop
                  </button>
                </>
              ) : (
                <>
                  {storeSettings.name}{' '}
                  <button
                    type="button"
                    onClick={handleOpenLockedAdminGate}
                    className="cursor-default select-none uppercase font-bold tracking-[0.2em] focus:outline-none"
                  >
                    Shop
                  </button>
                </>
              )}
              . {storeSettings.location || STORE_INFO.location}.
            </p>
            <div className="flex flex-wrap justify-center gap-4 md:gap-8">
              <span>Visa</span>
              <span>Mastercard</span>
              <span>Djamo</span>
              <span>Wizall</span>
              <span>Wave</span>
              <span>Orange Money</span>
              <span>Ecobank</span>
              <span>Coris Bank</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Cart Slider */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeCartItem}
        onCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
          trackAnalyticsEvent({
            type: 'checkout_start',
            page: 'Tunnel Paiement',
            amount: cartTotal,
          });
        }}
      />

      {/* Product Detail Modal */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(p, size, color) => {
          addToCart(p, size, color);
          setSelectedProduct(null);
        }}
      />

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        total={cartTotal}
        items={cartItems}
        user={user}
        geoZones={seoGeoConfig.geoZones}
        freeShippingThreshold={storeSettings.freeShippingThreshold}
        onOrderComplete={(ref) => {
          setCartItems([]);
          showNotification(`Commande ${ref} confirmée !`);
        }}
      />

      {/* Info & Contact Modal */}
      <InfoModal
        type={infoModal}
        onClose={() => setInfoModal(null)}
        onNotify={showNotification}
      />

      {/* Camouflaged Lock Modal */}
      <AdminLockModal
        isOpen={isLockModalOpen}
        onClose={() => {
          setIsPasscodeUnlocked(false);
          setIsLockModalOpen(false);
        }}
        onUnlock={() => {
          setIsPasscodeUnlocked(true);
          setIsLockModalOpen(false);
          setViewMode('admin');
        }}
      />

      {/* Toast Feedback */}
      <Toast message={toastMessage} />
    </div>
  );
}
