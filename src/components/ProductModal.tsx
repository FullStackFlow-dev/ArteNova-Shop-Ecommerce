import { motion, AnimatePresence } from 'motion/react';
import { X, ShoppingBag, Check, Star, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import { Product } from '../types';
import { useState, useEffect } from 'react';
import { formatPrice, getCategoryAspectRatio, getProductImageObjectPosition } from '../utils/shopUtils';
import {
  formatRemainingStockLabel,
  getProductLowStockThreshold,
  getProductStockLevel,
} from '../utils/stockUtils';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (p: Product, size?: string, color?: string) => void;
}

const ProductModal = ({ product, onClose, onAddToCart }: ProductModalProps) => {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes?.[0] ?? '');
      setSelectedColor(product.colors?.[0]?.name ?? '');
      setActiveImageIdx(0);
      setShowSizeGuide(false);
      setAdded(false);
    }
  }, [product]);

  if (!product) return null;

  const galleryImages =
    product.images && product.images.length > 0 ? product.images : [product.image];
  const currentImage = galleryImages[activeImageIdx] ?? product.image;

  const rating = product.rating ?? 5;
  const stockLevel = getProductStockLevel(product, 10);
  const lowThreshold = getProductLowStockThreshold(product);
  const isOutOfStock = stockLevel <= 0;
  const isLowStock = stockLevel > 0 && stockLevel <= lowThreshold;

  const handleAdd = () => {
    if (isOutOfStock) return;
    onAddToCart(product, selectedSize || undefined, selectedColor || undefined);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <AnimatePresence>
      {product && (
        <div
          key={`product-modal-${product.id}`}
          className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-6"
        >
          <motion.div
            key="product-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-charcoal/60 dark:bg-black/75 backdrop-blur-md"
          />
          <motion.div
            key="product-modal-panel"
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 18 }}
            className="relative z-[201] w-full max-w-4xl max-h-[92dvh] bg-off-white dark:bg-[#161616] text-charcoal dark:text-off-white border border-transparent dark:border-white/10 shadow-2xl overflow-hidden flex flex-col md:flex-row"
          >
            <div className="md:w-1/2 bg-white dark:bg-[#1E1E1E] overflow-hidden relative flex flex-col shrink-0">
              <div
                className={`relative ${getCategoryAspectRatio(product.category)} md:aspect-auto md:flex-grow max-h-[40dvh] md:max-h-none overflow-hidden`}
              >
                <img
                  src={currentImage}
                  alt={product.name}
                  className={`w-full h-full object-cover ${getProductImageObjectPosition(product.category)} transition-opacity duration-300`}
                  referrerPolicy="no-referrer"
                />
                {galleryImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImageIdx((prev) =>
                          prev === 0 ? galleryImages.length - 1 : prev - 1
                        )
                      }
                      aria-label="Image précédente"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 dark:bg-[#161616]/85 text-charcoal dark:text-off-white flex items-center justify-center hover:bg-gold hover:text-white transition-colors"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImageIdx((prev) => (prev + 1) % galleryImages.length)
                      }
                      aria-label="Image suivante"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 dark:bg-[#161616]/85 text-charcoal dark:text-off-white flex items-center justify-center hover:bg-gold hover:text-white transition-colors"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </>
                )}
              </div>

              {galleryImages.length > 1 && (
                <div className="flex items-center gap-2 p-2.5 sm:p-3 bg-off-white dark:bg-[#141414] border-t border-charcoal/10 dark:border-white/10 overflow-x-auto scrollbar-hide">
                  {galleryImages.map((imgUrl, idx) => (
                    <button
                      key={`${product.id}-thumb-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      aria-label={`Vue ${idx + 1}`}
                      className={`w-11 h-11 sm:w-12 sm:h-12 shrink-0 overflow-hidden border-2 transition-all ${
                        activeImageIdx === idx
                          ? 'border-charcoal dark:border-gold scale-105'
                          : 'border-transparent opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.name} vue ${idx + 1}`}
                        className={`w-full h-full object-cover ${getProductImageObjectPosition(product.category)}`}
                        referrerPolicy="no-referrer"
                      />
                    </button>
                  ))}
                </div>
              )}

              <button
                onClick={onClose}
                aria-label="Fermer"
                className="absolute top-3 right-3 md:hidden p-2 bg-white/95 dark:bg-[#1E1E1E]/95 text-charcoal dark:text-off-white rounded-full shadow"
              >
                <X size={18} />
              </button>
            </div>

            <div className="md:w-1/2 p-5 sm:p-8 lg:p-10 flex flex-col relative overflow-y-auto">
              <button
                onClick={onClose}
                aria-label="Fermer"
                className="absolute top-6 right-6 hidden md:block p-2 hover:bg-charcoal/5 dark:hover:bg-white/10 rounded-full transition-colors"
                id="close-modal"
              >
                <X size={20} />
              </button>

              <div className="flex-grow">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-[10px] tracking-[0.3em] font-bold text-gold uppercase">
                    {product.category}
                  </span>
                  <div className="flex items-center gap-0.5 text-gold">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={12}
                        fill={i < rating ? 'currentColor' : 'none'}
                        className={i < rating ? 'text-gold' : 'text-charcoal/20 dark:text-white/20'}
                      />
                    ))}
                  </div>
                </div>

                <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl mb-3 sm:mb-4 pr-8">{product.name}</h2>

                <div className="flex items-baseline gap-3 mb-4">
                  <span className="text-2xl font-bold">{formatPrice(product.price)}</span>
                  {product.originalPrice && (
                    <span className="text-sm text-charcoal/40 dark:text-off-white/45 line-through">
                      {formatPrice(product.originalPrice)}
                    </span>
                  )}
                </div>

                {isOutOfStock ? (
                  <div className="mb-5 px-3.5 py-2.5 border border-red-300 dark:border-red-800/80 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle size={15} className="shrink-0" />
                    <span>Rupture de stock — Article momentanément indisponible</span>
                  </div>
                ) : isLowStock ? (
                  <div className="mb-5 px-3.5 py-2.5 border border-amber-400/60 dark:border-amber-600/60 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs flex items-center justify-between gap-2">
                    <span className="font-semibold flex items-center gap-2">
                      <AlertTriangle size={15} className="shrink-0 text-amber-600 dark:text-amber-400" />
                      {formatRemainingStockLabel(stockLevel)}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider font-bold opacity-80">
                      Stock limité
                    </span>
                  </div>
                ) : (
                  <div className="mb-5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    En stock ({stockLevel} exemplaires disponibles)
                  </div>
                )}

                <p className="text-charcoal/70 dark:text-off-white/75 leading-relaxed mb-8 font-light italic">
                  "{product.description}"
                </p>

                {/* Size Selection */}
                {product.sizes && (
                  <div className="mb-8">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-xs font-bold uppercase tracking-widest">Taille</span>
                      <button
                        type="button"
                        onClick={() => setShowSizeGuide((prev) => !prev)}
                        className="text-[10px] uppercase underline opacity-60 dark:opacity-75 hover:text-gold hover:opacity-100 transition-colors"
                      >
                        {showSizeGuide ? 'Masquer le guide' : 'Guide des tailles'}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {product.sizes.map((size, idx) => (
                        <button
                          key={`${size}-${idx}`}
                          onClick={() => setSelectedSize(size)}
                          className={`w-12 h-12 flex items-center justify-center border text-xs font-bold transition-all ${
                            selectedSize === size
                              ? 'border-charcoal bg-charcoal text-white dark:border-gold dark:bg-gold dark:text-charcoal'
                              : 'border-charcoal/10 dark:border-white/15 hover:border-charcoal/40 dark:hover:border-gold'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                    {showSizeGuide && (
                      <div className="mt-4 p-4 bg-white dark:bg-[#1E1E1E] border border-charcoal/10 dark:border-white/10 text-xs text-charcoal/70 dark:text-off-white/75 space-y-1">
                        <p className="font-bold uppercase tracking-wider text-[10px] text-charcoal dark:text-off-white">
                          Correspondances standards (FR / EU)
                        </p>
                        <p>Vêtements : XS (34-36) · S (36-38) · M (38-40) · L (42-44) · XL (46)</p>
                        <p>Chaussures : Coupe standard européenne. Prenez votre pointure habituelle.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Color Selection */}
                {product.colors && (
                  <div className="mb-10">
                    <span className="text-xs font-bold uppercase tracking-widest block mb-3">
                      Couleur : <span className="text-gold">{selectedColor}</span>
                    </span>
                    <div className="flex gap-4">
                      {product.colors.map((color, idx) => (
                        <button
                          key={`${color.name}-${idx}`}
                          onClick={() => {
                            setSelectedColor(color.name);
                            if (idx < galleryImages.length) {
                              setActiveImageIdx(idx);
                            }
                          }}
                          className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all ${
                            selectedColor === color.name
                              ? 'border-charcoal dark:border-gold scale-110'
                              : 'border-transparent'
                          }`}
                          title={color.name}
                        >
                          <div
                            className="w-6 h-6 rounded-full border border-charcoal/10 dark:border-white/20"
                            style={{ backgroundColor: color.hex }}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={handleAdd}
                disabled={isOutOfStock}
                className={`w-full py-5 font-bold tracking-[0.2em] uppercase transition-all duration-500 flex items-center justify-center gap-3 ${
                  isOutOfStock
                    ? 'bg-charcoal/20 dark:bg-white/10 text-charcoal/45 dark:text-off-white/45 cursor-not-allowed'
                    : added
                    ? 'bg-green-600 text-white active:scale-95'
                    : 'bg-charcoal text-white dark:bg-off-white dark:text-charcoal hover:bg-gold hover:text-white dark:hover:bg-gold dark:hover:text-charcoal active:scale-95'
                }`}
              >
                {isOutOfStock ? (
                  <>Rupture de stock</>
                ) : added ? (
                  <>
                    <Check size={18} />
                    Ajouté au panier
                  </>
                ) : (
                  <>
                    <ShoppingBag size={18} />
                    Ajouter au panier
                  </>
                )}
              </button>

              <div className="mt-6 flex flex-col gap-2 items-center text-[9px] uppercase tracking-widest opacity-50 dark:opacity-65">
                <p>Livraison gratuite partout au Sénégal & Dakar</p>
                <p>Retours gratuits sous 30 jours · Satisfait ou remboursé</p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ProductModal;
