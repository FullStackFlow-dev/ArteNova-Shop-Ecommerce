import { motion } from 'motion/react';
import { Plus, Eye, Heart, Star } from 'lucide-react';
import { Product } from '../types';
import { formatPrice } from '../utils/shopUtils';

interface ProductCardProps {
  product: Product;
  isWishlisted?: boolean;
  onAddToCart: (p: Product) => void;
  onViewDetails: (p: Product) => void;
  onToggleWishlist: (id: string) => void;
}

const ProductCard = ({
  product,
  isWishlisted,
  onAddToCart,
  onViewDetails,
  onToggleWishlist,
}: ProductCardProps) => {
  const rating = product.rating ?? 5;
  const isOutOfStock = typeof product.stock === 'number' && product.stock <= 0;
  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.4 }}
      className="group relative flex flex-col gap-4"
    >
      <div
        onClick={() => onViewDetails(product)}
        className="relative aspect-[3/4] overflow-hidden bg-off-white cursor-pointer"
      >
        <img
          src={product.image}
          alt={product.name}
          className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${
            isOutOfStock ? 'opacity-60 grayscale' : ''
          }`}
          referrerPolicy="no-referrer"
        />

        {isOutOfStock ? (
          <span className="absolute top-4 left-4 z-10 bg-red-600 text-white px-2.5 py-1 text-[9px] font-bold tracking-[0.2em] uppercase">
            Rupture
          </span>
        ) : (
          discountPercent && (
            <span className="absolute top-4 left-4 z-10 bg-charcoal text-gold px-2.5 py-1 text-[9px] font-bold tracking-[0.2em] uppercase">
              -{discountPercent}%
            </span>
          )
        )}

        {/* Wishlist Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={`Ajouter ${product.name} aux favoris`}
          className={`absolute top-4 right-4 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
            isWishlisted ? 'bg-gold text-white' : 'bg-white/85 text-charcoal hover:bg-white'
          }`}
        >
          <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>

        {/* Overlay Actions */}
        <div className="absolute inset-0 bg-charcoal/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2 md:gap-4">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails(product);
            }}
            aria-label={`Détails de ${product.name}`}
            className="w-10 h-10 md:w-12 md:h-12 bg-white rounded-full flex items-center justify-center hover:bg-gold hover:text-white transition-all duration-300 transform translate-y-4 group-hover:translate-y-0"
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
              className="w-10 h-10 md:w-12 md:h-12 bg-white rounded-full flex items-center justify-center hover:bg-gold hover:text-white transition-all duration-300 transform translate-y-4 group-hover:translate-y-0 delay-75"
            >
              <Plus size={16} className="md:w-[18px] md:h-[18px]" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-sans text-[10px] tracking-widest text-charcoal/40 uppercase font-bold">
            {product.category}
          </span>
          <div className="flex items-center gap-0.5 text-gold" aria-label={`Note ${rating} sur 5`}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                size={11}
                fill={i < rating ? 'currentColor' : 'none'}
                className={i < rating ? 'text-gold' : 'text-charcoal/20'}
              />
            ))}
          </div>
        </div>

        <h3
          onClick={() => onViewDetails(product)}
          className="font-serif text-lg font-medium group-hover:text-gold transition-colors truncate cursor-pointer"
        >
          {product.name}
        </h3>

        <div className="flex items-baseline gap-2 mt-1">
          <span className="font-bold text-charcoal text-sm">{formatPrice(product.price)}</span>
          {product.originalPrice && (
            <span className="text-xs text-charcoal/35 line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;
