import { motion } from 'motion/react';
import { Plus, Eye, Heart, Star } from 'lucide-react';
import { Product } from '../types';
import {
  formatPrice,
  getCategoryAspectRatio,
  getProductImageObjectPosition,
} from '../utils/shopUtils';
import {
  formatRemainingStockLabel,
  getProductLowStockThreshold,
  getProductStockLevel,
} from '../utils/stockUtils';

interface ProductCardProps {
  product: Product;
  aspectClass?: string;
  isWishlisted?: boolean;
  onAddToCart: (p: Product) => void;
  onViewDetails: (p: Product) => void;
  onToggleWishlist: (id: string) => void;
}

const ProductCard = ({
  product,
  aspectClass,
  isWishlisted,
  onAddToCart,
  onViewDetails,
  onToggleWishlist,
}: ProductCardProps) => {
  const rating = product.rating ?? 5;
  const stockLevel = getProductStockLevel(product, 10);
  const lowThreshold = getProductLowStockThreshold(product);
  const isOutOfStock = stockLevel <= 0;
  const isLowStock = stockLevel > 0 && stockLevel <= lowThreshold;
  const resolvedAspect = aspectClass ?? getCategoryAspectRatio(product.category, true);
  const imagePositionClass = getProductImageObjectPosition(product.category);
  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : null;
  const galleryImages =
    product.images && product.images.length > 0 ? product.images : [product.image];
  const secondaryImage = galleryImages.length > 1 ? galleryImages[1] : null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.4 }}
      className="group relative flex flex-col gap-3 sm:gap-4 h-full"
    >
      <div
        onClick={() => onViewDetails(product)}
        className={`relative ${resolvedAspect} overflow-hidden bg-off-white dark:bg-[#1B1B1B] cursor-pointer`}
      >
        <img
          src={product.image}
          alt={product.name}
          className={`w-full h-full object-cover ${imagePositionClass} transition-all duration-700 ${
            secondaryImage ? 'group-hover:opacity-0' : 'group-hover:scale-105'
          } ${isOutOfStock ? 'opacity-60 grayscale' : ''}`}
          referrerPolicy="no-referrer"
        />

        {secondaryImage && (
          <img
            src={secondaryImage}
            alt={`${product.name} — vue alternative`}
            className={`absolute inset-0 w-full h-full object-cover ${imagePositionClass} opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700 ${
              isOutOfStock ? 'grayscale' : ''
            }`}
            referrerPolicy="no-referrer"
          />
        )}

        {isOutOfStock ? (
          <span className="absolute top-4 left-4 z-10 bg-red-600 text-white px-2.5 py-1 text-[9px] font-bold tracking-[0.2em] uppercase">
            Rupture
          </span>
        ) : (
          discountPercent && (
            <span className="absolute top-4 left-4 z-10 bg-charcoal text-gold dark:bg-gold dark:text-charcoal px-2.5 py-1 text-[9px] font-bold tracking-[0.2em] uppercase">
              -{discountPercent}%
            </span>
          )
        )}

        {galleryImages.length > 1 && (
          <span className="absolute bottom-3 left-3 z-10 bg-charcoal/80 text-off-white px-2 py-0.5 text-[9px] font-bold tracking-[0.18em] uppercase tabular-nums">
            {galleryImages.length} vues
          </span>
        )}

        {/* Wishlist Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={`Ajouter ${product.name} aux favoris`}
          className={`absolute top-4 right-4 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
            isWishlisted
              ? 'bg-gold text-white'
              : 'bg-white/85 dark:bg-charcoal/80 text-charcoal dark:text-off-white hover:bg-white dark:hover:bg-charcoal'
          }`}
        >
          <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>

        {/* Overlay Actions */}
        <div className="absolute inset-0 bg-charcoal/20 dark:bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2 md:gap-4">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails(product);
            }}
            aria-label={`Détails de ${product.name}`}
            className="w-10 h-10 md:w-12 md:h-12 bg-white dark:bg-[#1E1E1E] text-charcoal dark:text-off-white rounded-full flex items-center justify-center hover:bg-gold hover:text-white dark:hover:bg-gold dark:hover:text-charcoal transition-all duration-300 transform translate-y-4 group-hover:translate-y-0"
          >
            <Eye size={16} className="md:w-[18px] md:h-[18px]" />
          </button>
          {!isOutOfStock && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onAddToCart(product);
              }}
              aria-label={`Ajouter ${product.name} au panier`}
              className="w-10 h-10 md:w-12 md:h-12 bg-white dark:bg-[#1E1E1E] text-charcoal dark:text-off-white rounded-full flex items-center justify-center hover:bg-gold hover:text-white dark:hover:bg-gold dark:hover:text-charcoal transition-all duration-300 transform translate-y-4 group-hover:translate-y-0 delay-75"
            >
              <Plus size={16} className="md:w-[18px] md:h-[18px]" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-sans text-[10px] tracking-widest text-charcoal/40 dark:text-off-white/55 uppercase font-bold">
            {product.category}
          </span>
          <div className="flex items-center gap-0.5 text-gold" aria-label={`Note ${rating} sur 5`}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                size={11}
                fill={i < rating ? 'currentColor' : 'none'}
                className={i < rating ? 'text-gold' : 'text-charcoal/20 dark:text-white/20'}
              />
            ))}
          </div>
        </div>

        <h3
          onClick={() => onViewDetails(product)}
          className="font-serif text-lg font-medium text-charcoal dark:text-off-white group-hover:text-gold transition-colors truncate cursor-pointer"
        >
          {product.name}
        </h3>

        <div className="flex items-baseline gap-2 mt-1">
          <span className="font-bold text-charcoal dark:text-off-white text-sm">
            {formatPrice(product.price)}
          </span>
          {product.originalPrice && (
            <span className="text-xs text-charcoal/35 dark:text-off-white/45 line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>

        {isLowStock && (
          <p className="mt-1.5 border-l-2 border-amber-500 pl-2 text-[10px] font-semibold tracking-wider text-amber-700 dark:text-amber-400">
            {formatRemainingStockLabel(stockLevel)}
          </p>
        )}
      </div>
    </motion.div>
  );
};

export default ProductCard;
