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
} from 'lucide-react';
import { Category, StoreSettings } from '../types';

interface NavbarProps {
  cartCount: number;
  wishlistCount: number;
  showWishlistOnly: boolean;
  user: User | null;
  storeSettings: StoreSettings;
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
    <header className="sticky top-0 z-50 bg-off-white/90 backdrop-blur-md border-b border-charcoal/10">
      {/* Top Info Bar */}
      <div className="bg-charcoal text-off-white/80 text-[10px] tracking-[0.15em] py-2 px-6 hidden md:block">
        <div className="container mx-auto flex justify-between items-center gap-4">
          <div className="flex items-center gap-6">
            <a
              href={`tel:${storeSettings.phone.replace(/[^+\d]/g, '')}`}
              className="flex items-center gap-2 hover:text-gold transition-colors whitespace-nowrap"
            >
              <Phone size={12} className="text-gold" />
              <span>Appelez-nous : {storeSettings.phone}</span>
            </a>
            <a
              href={`mailto:${storeSettings.email}`}
              className="flex items-center gap-2 hover:text-gold transition-colors whitespace-nowrap"
            >
              <Mail size={12} className="text-gold" />
              <span>{storeSettings.email}</span>
            </a>
            {storeSettings.hours && (
              <span className="flex items-center gap-2 whitespace-nowrap text-off-white/60">
                <Clock size={12} className="text-gold" />
                <span>{storeSettings.hours}</span>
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
      <nav className="px-6 py-4 flex flex-col lg:flex-row justify-between items-center gap-4 container mx-auto">
        <div className="flex items-center justify-between w-full lg:w-auto">
          <button
            onClick={() => {
              setActiveCategory('Toutes');
              setSearchTerm('');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-3 text-left shrink-0"
          >
            <div className="relative w-10 h-10 flex items-center justify-center border-2 border-charcoal rounded-sm overflow-hidden">
              <span className="font-serif text-2xl font-light z-10">A</span>
            </div>
            <div className="flex flex-col -space-y-1">
              <span className="font-serif text-xl font-semibold tracking-wide uppercase whitespace-nowrap">
                ArtéNova
              </span>
              <span className="font-sans text-[8px] tracking-[0.3em] font-medium opacity-60 uppercase">
                Shop
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="p-2 hover:bg-charcoal/5 rounded-full transition-colors"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Nav Links */}
        <div
          className={`${
            mobileMenuOpen ? 'flex' : 'hidden lg:flex'
          } flex-wrap items-center justify-center gap-6 w-full lg:w-auto py-2 lg:py-0`}
        >
          {categories.map((cat) => {
            const isActive = activeCategory === cat && !showWishlistOnly;
            return (
              <button
                key={cat}
                onClick={() => handleCategoryClick(cat)}
                className={`text-[10px] font-bold tracking-[0.2em] uppercase transition-all duration-300 relative py-1 whitespace-nowrap shrink-0 ${
                  isActive ? 'text-gold' : 'text-charcoal/60 hover:text-charcoal'
                }`}
              >
                {cat}
                {isActive && <span className="absolute bottom-0 left-0 w-full h-[1px] bg-gold" />}
              </button>
            );
          })}

          <span className="hidden lg:inline-block w-[1px] h-3 bg-charcoal/15" />

          {sectionLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => handleSectionClick(link.id)}
              className="text-[10px] font-bold tracking-[0.2em] uppercase transition-all duration-300 py-1 whitespace-nowrap shrink-0 text-charcoal/60 hover:text-gold"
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
              className="md:hidden text-[10px] font-bold tracking-[0.2em] uppercase py-1 text-gold"
            >
              {user ? 'Déconnexion' : 'Connexion Google'}
            </button>
          )}
        </div>

        {/* Search, Wishlist & Cart */}
        <div className="flex items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-grow lg:flex-grow-0">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/40" />
            <input
              type="text"
              placeholder="Rechercher..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full lg:w-48 bg-white border border-charcoal/10 rounded-full py-2 pl-9 pr-4 text-xs font-medium focus:outline-none focus:border-gold/50 transition-colors"
            />
          </div>

          <button
            onClick={onToggleWishlistView}
            aria-label="Mes favoris"
            title="Mes favoris"
            className={`relative p-2 rounded-full transition-colors flex-shrink-0 ${
              showWishlistOnly ? 'bg-gold text-white' : 'hover:bg-charcoal/5 text-charcoal'
            }`}
          >
            <Heart size={19} fill={showWishlistOnly ? 'currentColor' : 'none'} />
            {wishlistCount > 0 && (
              <span
                className={`absolute top-1 right-1 w-4 h-4 text-[8px] rounded-full flex items-center justify-center font-bold ${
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
            className="relative p-2 hover:bg-charcoal/5 rounded-full transition-colors flex-shrink-0"
          >
            <ShoppingBag size={20} />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-gold text-[8px] text-white rounded-full flex items-center justify-center font-bold">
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
