import { useState } from 'react';
import { User } from 'firebase/auth';
import {
  ShoppingBag,
  Search,
  Heart,
  Phone,
  Mail,
  Clock,
  Menu,
  X,
  User as UserIcon,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react';
import { Category, StoreSettings } from '../types';

interface NavbarProps {
  cartCount: number;
  wishlistCount: number;
  showWishlistOnly: boolean;
  user: User | null;
  storeSettings: StoreSettings;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onToggleWishlistView: () => void;
  onOpenCart: () => void;
  onNavigateSection: (sectionId: string) => void;
  activeCategory: Category;
  setActiveCategory: (category: Category) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}

const Navbar = ({
  cartCount,
  wishlistCount,
  showWishlistOnly,
  user,
  storeSettings,
  theme,
  onToggleTheme,
  onSignIn,
  onSignOut,
  onToggleWishlistView,
  onOpenCart,
  onNavigateSection,
  activeCategory,
  setActiveCategory,
  searchTerm,
  setSearchTerm,
}: NavbarProps) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const categories: Category[] = ['Toutes', 'Vêtements', 'Chaussures', 'Accessoires'];

  const sectionLinks = [
    { label: 'Offres', id: 'deals' },
    { label: 'À propos', id: 'about' },
    { label: 'Le Blog', id: 'blog' },
    { label: 'Contact', id: 'contact' },
  ];

  const handleCategoryClick = (cat: Category) => {
    setActiveCategory(cat);
    if (showWishlistOnly) {
      onToggleWishlistView();
    }
    setMobileMenuOpen(false);
    const el = document.getElementById('shop-grid');
    if (el && cat !== 'Toutes') {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSectionClick = (id: string) => {
    setMobileMenuOpen(false);
    onNavigateSection(id);
  };

  return (
    <header className="sticky top-0 z-50 bg-off-white/95 dark:bg-[#141414]/95 backdrop-blur-md border-b border-charcoal/10 dark:border-white/10 transition-colors duration-200">
      {/* Top Info Bar */}
      <div className="bg-charcoal dark:bg-[#0A0A0A] text-off-white/80 text-[10px] tracking-[0.14em] py-2 hidden md:block border-b border-transparent dark:border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center gap-4">
          <div className="flex items-center gap-4 lg:gap-6 min-w-0">
            <a
              href={`tel:${storeSettings.phone.replace(/[^+\d]/g, '')}`}
              className="flex items-center gap-2 hover:text-gold transition-colors whitespace-nowrap shrink-0"
            >
              <Phone size={12} className="text-gold shrink-0" />
              <span>Appelez-nous : {storeSettings.phone}</span>
            </a>
            <a
              href={`mailto:${storeSettings.email}`}
              className="flex items-center gap-2 hover:text-gold transition-colors whitespace-nowrap shrink-0"
            >
              <Mail size={12} className="text-gold shrink-0" />
              <span>{storeSettings.email}</span>
            </a>
            {storeSettings.hours && (
              <span className="hidden lg:flex items-center gap-2 whitespace-nowrap text-off-white/60 truncate">
                <Clock size={12} className="text-gold shrink-0" />
                <span className="truncate">{storeSettings.hours}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-5 shrink-0">
            {user ? (
              <div className="flex items-center gap-3">
                <span className="text-off-white/70 truncate max-w-[160px]">
                  {user.displayName || user.email}
                </span>
                <button
                  onClick={onSignOut}
                  className="hover:text-gold transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <LogOut size={11} />
                  Déconnexion
                </button>
              </div>
            ) : (
              <button
                onClick={onSignIn}
                className="hover:text-gold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <UserIcon size={11} className="text-gold" />
                Connexion
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 lg:py-3 flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-2.5 lg:gap-4 xl:gap-6">
        <div className="flex items-center justify-between gap-3 w-full lg:w-auto shrink-0">
          <button
            onClick={() => {
              setActiveCategory('Toutes');
              setSearchTerm('');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 sm:gap-3 text-left shrink-0"
          >
            <div className="relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center border-2 border-charcoal dark:border-off-white rounded-sm overflow-hidden shrink-0">
              <span className="font-serif text-xl sm:text-2xl font-light z-10">A</span>
            </div>
            <div className="flex flex-col -space-y-1">
              <span className="font-serif text-lg sm:text-xl font-semibold tracking-wide uppercase whitespace-nowrap">
                ArtéNova
              </span>
              <span className="font-sans text-[8px] tracking-[0.3em] font-medium opacity-60 uppercase">
                Shop
              </span>
            </div>
          </button>

          {/* Mobile & Tablet Compact Actions */}
          <div className="flex items-center gap-1 sm:gap-2 lg:hidden shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className="p-2 rounded-full border border-charcoal/15 dark:border-white/15 bg-white dark:bg-[#1E1E1E] text-charcoal dark:text-off-white hover:border-gold hover:text-gold transition-colors"
            >
              {theme === 'dark' ? <Sun size={15} className="text-gold" /> : <Moon size={15} />}
            </button>

            <button
              onClick={onToggleWishlistView}
              aria-label="Mes favoris"
              className={`relative p-2 rounded-full transition-colors ${
                showWishlistOnly
                  ? 'bg-gold text-white'
                  : 'hover:bg-charcoal/5 dark:hover:bg-white/10 text-charcoal dark:text-off-white'
              }`}
            >
              <Heart size={18} fill={showWishlistOnly ? 'currentColor' : 'none'} />
              {wishlistCount > 0 && (
                <span
                  className={`absolute top-0.5 right-0.5 w-4 h-4 text-[8px] rounded-full flex items-center justify-center font-bold tabular-nums ${
                    showWishlistOnly ? 'bg-charcoal text-white' : 'bg-gold text-white'
                  }`}
                >
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              onClick={onOpenCart}
              aria-label="Ouvrir le panier"
              className="relative p-2 hover:bg-charcoal/5 dark:hover:bg-white/10 rounded-full transition-colors text-charcoal dark:text-off-white"
            >
              <ShoppingBag size={19} />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-gold text-[8px] text-white rounded-full flex items-center justify-center font-bold tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="p-2 hover:bg-charcoal/5 dark:hover:bg-white/10 rounded-full transition-colors"
              aria-label="Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Desktop Single-Row Nav Links & Collapsible Mobile/Tablet Drawer */}
        <div
          className={`${
            mobileMenuOpen ? 'grid grid-cols-2 sm:flex sm:flex-wrap' : 'hidden lg:flex lg:flex-nowrap'
          } items-center justify-center gap-x-3 gap-y-2 lg:gap-2.5 xl:gap-4 2xl:gap-5 w-full lg:w-auto lg:min-w-0 lg:overflow-x-auto scrollbar-hide py-2 lg:py-0 border-t border-charcoal/10 dark:border-white/10 lg:border-t-0`}
        >
          {categories.map((cat) => {
            const isActive = activeCategory === cat && !showWishlistOnly;
            return (
              <button
                key={cat}
                onClick={() => handleCategoryClick(cat)}
                className={`text-[10px] lg:text-[9px] xl:text-[10px] font-semibold tracking-[0.12em] xl:tracking-[0.16em] uppercase transition-all duration-300 relative py-1.5 lg:py-1 whitespace-nowrap shrink-0 text-center ${
                  isActive
                    ? 'text-gold'
                    : 'text-charcoal/65 dark:text-off-white/75 hover:text-charcoal dark:hover:text-off-white'
                }`}
              >
                {cat}
                {isActive && <span className="absolute bottom-0 left-0 w-full h-[1px] bg-gold" />}
              </button>
            );
          })}

          <span className="hidden lg:inline-block w-[1px] h-2.5 bg-charcoal/15 dark:bg-white/15 shrink-0" />

          {sectionLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => handleSectionClick(link.id)}
              className="text-[10px] lg:text-[9px] xl:text-[10px] font-semibold tracking-[0.12em] xl:tracking-[0.16em] uppercase transition-all duration-300 py-1.5 lg:py-1 whitespace-nowrap shrink-0 text-center text-charcoal/65 dark:text-off-white/75 hover:text-gold dark:hover:text-gold"
            >
              {link.label}
            </button>
          ))}

          {mobileMenuOpen && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                if (user) onSignOut();
                else onSignIn();
              }}
              className="col-span-2 sm:col-span-1 md:hidden text-[10px] font-semibold tracking-[0.14em] uppercase py-2 text-gold border-t border-charcoal/10 dark:border-white/10 mt-1"
            >
              {user ? 'Déconnexion' : 'Connexion Google'}
            </button>
          )}
        </div>

        {/* Mobile Search Bar (shown only when menu is open or compactly on sm/md) */}
        <div className={`${mobileMenuOpen ? 'block' : 'hidden'} lg:hidden pb-1`}>
          <div className="relative w-full">
            <Search
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal/40 dark:text-off-white/45"
            />
            <input
              type="text"
              placeholder="Rechercher un article, une collection..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white dark:bg-[#1E1E1E] border border-charcoal/10 dark:border-white/15 text-charcoal dark:text-off-white placeholder:text-charcoal/40 dark:placeholder:text-off-white/45 rounded-full py-2 pl-9 pr-4 text-xs font-medium focus:outline-none focus:border-gold/60 transition-colors"
            />
          </div>
        </div>

        {/* Desktop Search, Appearance, Wishlist & Cart */}
        <div className="hidden lg:flex items-center gap-2 xl:gap-3 shrink-0">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/40 dark:text-off-white/45"
            />
            <input
              type="text"
              placeholder="Rechercher..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-36 xl:w-44 2xl:w-52 bg-white dark:bg-[#1E1E1E] border border-charcoal/10 dark:border-white/15 text-charcoal dark:text-off-white placeholder:text-charcoal/40 dark:placeholder:text-off-white/45 rounded-full py-1.5 pl-9 pr-3.5 text-xs font-medium focus:outline-none focus:border-gold/60 transition-all"
            />
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            title={theme === 'dark' ? 'Apparence : Mode clair' : 'Apparence : Mode sombre'}
            className="px-2.5 py-1.5 rounded-full border border-charcoal/15 dark:border-white/15 bg-white dark:bg-[#1E1E1E] text-charcoal dark:text-off-white hover:border-gold hover:text-gold dark:hover:border-gold dark:hover:text-gold transition-colors inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? <Sun size={14} className="text-gold" /> : <Moon size={14} />}
            <span className="hidden xl:inline">{theme === 'dark' ? 'Clair' : 'Sombre'}</span>
          </button>

          <button
            onClick={onToggleWishlistView}
            aria-label="Mes favoris"
            title="Mes favoris"
            className={`relative p-2 rounded-full transition-colors flex-shrink-0 ${
              showWishlistOnly
                ? 'bg-gold text-white'
                : 'hover:bg-charcoal/5 dark:hover:bg-white/10 text-charcoal dark:text-off-white'
            }`}
          >
            <Heart size={19} fill={showWishlistOnly ? 'currentColor' : 'none'} />
            {wishlistCount > 0 && (
              <span
                className={`absolute top-1 right-1 w-4 h-4 text-[8px] rounded-full flex items-center justify-center font-bold tabular-nums ${
                  showWishlistOnly ? 'bg-charcoal text-white' : 'bg-gold text-white'
                }`}
              >
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            onClick={onOpenCart}
            aria-label="Ouvrir le panier"
            className="relative p-2 hover:bg-charcoal/5 dark:hover:bg-white/10 rounded-full transition-colors flex-shrink-0 text-charcoal dark:text-off-white"
          >
            <ShoppingBag size={20} />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-gold text-[8px] text-white rounded-full flex items-center justify-center font-bold tabular-nums">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
