import { motion, AnimatePresence } from 'motion/react';
import { X, Minus, Plus, Trash2, ArrowRight } from 'lucide-react';
import { CartItem } from '../types';
import { formatPrice, getProductImageObjectPosition } from '../utils/shopUtils';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, delta: number, selectedSize?: string, selectedColor?: string) => void;
  onRemoveItem: (id: string, selectedSize?: string, selectedColor?: string) => void;
  onCheckout: () => void;
}

const CartDrawer = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <div key="cart-drawer-root">
          {/* Backdrop */}
          <motion.div
            key="cart-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-charcoal/40 dark:bg-black/70 backdrop-blur-sm z-[100]"
          />

          {/* Drawer */}
          <motion.div
            key="cart-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-[100dvh] w-full max-w-md bg-off-white dark:bg-[#141414] text-charcoal dark:text-off-white shadow-2xl z-[101] flex flex-col border-l border-transparent dark:border-white/10"
          >
            <div className="p-4 sm:p-6 border-b border-charcoal/10 dark:border-white/10 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl font-semibold uppercase tracking-wider">Panier</h2>
                <span className="text-xs font-bold bg-charcoal text-white dark:bg-gold dark:text-charcoal px-2 py-0.5 rounded-full">
                  {totalCount}
                </span>
              </div>
              <button
                onClick={onClose}
                aria-label="Fermer le panier"
                className="p-2 hover:bg-charcoal/5 dark:hover:bg-white/10 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-grow overflow-y-auto px-4 sm:px-6 py-4 scrollbar-hide">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center gap-6 opacity-50 dark:opacity-70">
                  <div className="w-20 h-20 border border-charcoal dark:border-off-white/40 rounded-full flex items-center justify-center mb-4">
                    <Trash2 size={32} strokeWidth={1} />
                  </div>
                  <p className="font-serif text-xl italic text-charcoal dark:text-off-white">
                    Votre panier est vide
                  </p>
                  <button
                    onClick={onClose}
                    className="text-xs font-bold tracking-widest uppercase underline underline-offset-8 decoration-gold"
                  >
                    Continuer vos achats
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-8">
                  {items.map((item, idx) => {
                    const itemKey = `${item.id}-${item.selectedSize ?? 'default'}-${item.selectedColor ?? 'default'}-${idx}`;
                    return (
                      <div key={itemKey} className="flex gap-3.5 sm:gap-4">
                        <div className="w-20 h-28 sm:w-24 sm:h-32 flex-shrink-0 bg-white dark:bg-[#1E1E1E] overflow-hidden">
                          <img
                            src={item.image}
                            alt={item.name}
                            className={`w-full h-full object-cover ${getProductImageObjectPosition(item.category)}`}
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="flex-grow flex flex-col justify-between py-1">
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <h3 className="font-serif text-sm font-semibold">{item.name}</h3>
                              <p className="text-[10px] text-charcoal/40 dark:text-off-white/55 uppercase tracking-widest font-bold">
                                {item.category}
                              </p>
                              {(item.selectedSize || item.selectedColor) && (
                                <p className="text-[10px] text-charcoal/60 dark:text-off-white/65 mt-1">
                                  {item.selectedSize ? `Taille ${item.selectedSize}` : ''}
                                  {item.selectedSize && item.selectedColor ? ' · ' : ''}
                                  {item.selectedColor ?? ''}
                                </p>
                              )}
                            </div>
                            <span className="text-sm font-bold whitespace-nowrap">
                              {formatPrice(item.price * item.quantity)}
                            </span>
                          </div>

                          <div className="flex justify-between items-center mt-4">
                            <div className="flex items-center border border-charcoal/10 dark:border-white/15 rounded-full px-2 py-1">
                              <button
                                onClick={() =>
                                  onUpdateQuantity(
                                    item.id,
                                    -1,
                                    item.selectedSize,
                                    item.selectedColor
                                  )
                                }
                                aria-label="Diminuer la quantité"
                                className="p-1 hover:text-gold transition-colors"
                              >
                                <Minus size={12} />
                              </button>
                              <span className="w-10 text-center text-xs font-bold">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() =>
                                  onUpdateQuantity(
                                    item.id,
                                    1,
                                    item.selectedSize,
                                    item.selectedColor
                                  )
                                }
                                aria-label="Augmenter la quantité"
                                className="p-1 hover:text-gold transition-colors"
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                            <button
                              onClick={() =>
                                onRemoveItem(item.id, item.selectedSize, item.selectedColor)
                              }
                              aria-label="Supprimer l'article"
                              className="text-charcoal/40 dark:text-off-white/50 hover:text-red-500 transition-colors"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {items.length > 0 && (
              <div className="p-4 sm:p-6 bg-white dark:bg-[#1A1A1A] border-t border-charcoal/10 dark:border-white/10 flex flex-col gap-4">
                <div className="flex justify-between items-center text-lg">
                  <span className="font-serif italic text-charcoal/60 dark:text-off-white/65">
                    Sous-total
                  </span>
                  <span className="font-bold text-xl">{formatPrice(subtotal)}</span>
                </div>
                <button
                  onClick={onCheckout}
                  className="w-full bg-charcoal text-white dark:bg-gold dark:text-charcoal py-4 font-bold tracking-[0.2em] uppercase hover:bg-gold dark:hover:bg-off-white transition-all duration-300 flex items-center justify-center gap-3 group"
                >
                  Finaliser la commande
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </button>
                <p className="text-[9px] text-center text-charcoal/50 dark:text-off-white/55 uppercase tracking-wider">
                  Livraison gratuite partout au Sénégal & Dakar
                </p>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default CartDrawer;
