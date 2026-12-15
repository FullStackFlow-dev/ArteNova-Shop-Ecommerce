import { motion, AnimatePresence } from 'motion/react';
import { X, ShoppingBag, Check, Star } from 'lucide-react';
import { Product } from '../types';
import { useState, useEffect } from 'react';
import { formatPrice } from '../utils/shopUtils';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (p: Product, size?: string, color?: string) => void;
}

const ProductModal = ({ product, onClose, onAddToCart }: ProductModalProps) => {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes?.[0] ?? '');
      setSelectedColor(product.colors?.[0]?.name ?? '');
      setShowSizeGuide(false);
      setAdded(false);
    }
  }, [product]);

  if (!product) return null;

  const rating = product.rating ?? 5;

  const handleAdd = () => {
    onAddToCart(product, selectedSize || undefined, selectedColor || undefined);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <AnimatePresence>
      {product && (
        <div key={`product-modal-${product.id}`}>
          <motion.div
            key="product-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-charcoal/60 dark:bg-black/75 backdrop-blur-md z-[200]"
          />
          <motion.div
            key="product-modal-panel"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed inset-0 m-auto w-[95vw] max-w-4xl h-fit max-h-[90vh] bg-off-white dark:bg-[#161616] text-charcoal dark:text-off-white border border-transparent dark:border-white/10 shadow-2xl z-[201] overflow-hidden flex flex-col md:flex-row"
          >
            <div className="md:w-1/2 h-64 md:h-auto bg-white dark:bg-[#1E1E1E] overflow-hidden relative">
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <button
                onClick={onClose}
                aria-label="Fermer"
                className="absolute top-4 left-4 md:hidden p-2 bg-white dark:bg-[#1E1E1E] text-charcoal dark:text-off-white rounded-full"
              >
                <X size={18} />
              </button>
            </div>

            <div className="md:w-1/2 p-8 md:p-12 flex flex-col relative max-h-[60vh] md:max-h-[90vh] overflow-y-auto">
              <button
                onClick={onClose}
                aria-label="Fermer"
                className="absolute top-8 right-8 hidden md:block p-2 hover:bg-charcoal/5 dark:hover:bg-white/10 rounded-full transition-colors"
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

                <h2 className="font-serif text-3xl md:text-4xl mb-4">{product.name}</h2>

                <div className="flex items-baseline gap-3 mb-6">
                  <span className="text-2xl font-bold">{formatPrice(product.price)}</span>
                  {product.originalPrice && (
                    <span className="text-sm text-charcoal/40 dark:text-off-white/45 line-through">
                      {formatPrice(product.originalPrice)}
                    </span>
                  )}
                </div>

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
                          onClick={() => setSelectedColor(color.name)}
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
                className={`w-full py-5 font-bold tracking-[0.2em] uppercase transition-all duration-500 flex items-center justify-center gap-3 active:scale-95 ${
                  added
                    ? 'bg-green-600 text-white'
                    : 'bg-charcoal text-white dark:bg-off-white dark:text-charcoal hover:bg-gold hover:text-white dark:hover:bg-gold dark:hover:text-charcoal'
                }`}
              >
                {added ? (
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
