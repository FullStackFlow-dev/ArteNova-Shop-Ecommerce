import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Clock, Plus, Eye } from 'lucide-react';
import { Product } from '../types';
import {
  formatPrice,
  getProductImageObjectPosition,
} from '../utils/shopUtils';
import {
  formatRemainingStockLabel,
  getProductLowStockThreshold,
  getProductStockLevel,
} from '../utils/stockUtils';

interface DealsSectionProps {
  deals: Product[];
  onAddToCart: (product: Product) => void;
  onViewDetails: (product: Product) => void;
}

interface TimeLeft {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

function calculateTimeLeft(): TimeLeft {
  const now = new Date();
  const endOfWeek = new Date(now);
  const daysUntilSunday = (7 - now.getDay()) % 7 || 7;
  endOfWeek.setDate(now.getDate() + daysUntilSunday);
  endOfWeek.setHours(23, 59, 59, 999);

  const diff = Math.max(0, endOfWeek.getTime() - now.getTime());
  const pad = (n: number) => n.toString().padStart(2, '0');

  return {
    days: pad(Math.floor(diff / (1000 * 60 * 60 * 24))),
    hours: pad(Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))),
    minutes: pad(Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))),
    seconds: pad(Math.floor((diff % (1000 * 60)) / 1000)),
  };
}

const DealsSection = ({ deals, onAddToCart, onViewDetails }: DealsSectionProps) => {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => calculateTimeLeft());

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (deals.length === 0) return null;

  const countdownUnits = [
    { label: 'Jours', value: timeLeft.days },
    { label: 'Heures', value: timeLeft.hours },
    { label: 'Minutes', value: timeLeft.minutes },
    { label: 'Secondes', value: timeLeft.seconds },
  ];

  return (
    <section
      id="deals"
      className="py-16 sm:py-20 lg:py-24 bg-charcoal dark:bg-[#151515] dark:border-y dark:border-white/10 text-off-white relative overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 lg:gap-10 mb-12 lg:mb-16 pb-8 lg:pb-10 border-b border-white/10">
          <div>
            <span className="text-[10px] tracking-[0.5em] uppercase text-gold font-bold mb-4 flex items-center gap-2">
              <Clock size={14} />
              Édition Éphémère
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl mb-3">
              Offres de la Semaine
            </h2>
            <p className="text-off-white/60 font-light max-w-lg text-sm leading-relaxed">
              Profitez d’une remise exceptionnelle de -20% sur une sélection de pièces signatures
              jusqu’à dimanche minuit.
            </p>
          </div>

          <div
            className="grid grid-cols-4 gap-2 sm:gap-3.5 w-full sm:w-auto"
            aria-label="Compte à rebours des offres"
          >
            {countdownUnits.map((unit) => (
              <div
                key={unit.label}
                className="bg-white/5 border border-white/10 px-2 py-3 sm:px-5 sm:py-4 text-center min-w-0 sm:min-w-[80px]"
              >
                <div className="font-serif text-2xl sm:text-4xl font-semibold text-gold tabular-nums">
                  {unit.value}
                </div>
                <div className="text-[8px] sm:text-[9px] uppercase tracking-[0.15em] sm:tracking-[0.2em] text-off-white/50 mt-1 font-bold truncate">
                  {unit.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 xl:gap-8">
          {deals.map((product, index) => {
            const discountPercent = product.originalPrice
              ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
              : 20;

            const stockLevel = getProductStockLevel(product, 10);
            const lowThreshold = getProductLowStockThreshold(product);
            const isOutOfStock = stockLevel <= 0;
            const isLowStock = stockLevel > 0 && stockLevel <= lowThreshold;
            const imagePositionClass = getProductImageObjectPosition(product.category);

            return (
              <motion.div
                key={`${product.id}-${index}`}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08 }}
                className="group bg-white/5 border border-white/10 flex flex-col overflow-hidden"
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-charcoal">
                  <img
                    src={product.image}
                    alt={product.name}
                    className={`w-full h-full object-cover ${imagePositionClass} transition-transform duration-700 group-hover:scale-105 ${
                      isOutOfStock ? 'opacity-50 grayscale' : ''
                    }`}
                    referrerPolicy="no-referrer"
                  />
                  <span
                    className={`absolute top-4 left-4 px-3 py-1 text-[10px] font-bold tracking-[0.2em] uppercase ${
                      isOutOfStock ? 'bg-red-600 text-white' : 'bg-gold text-charcoal'
                    }`}
                  >
                    {isOutOfStock ? 'Rupture' : `-${discountPercent}%`}
                  </span>
                  <div className="absolute inset-0 bg-charcoal/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3">
                    <button
                      onClick={() => onViewDetails(product)}
                      aria-label={`Voir ${product.name}`}
                      className="w-11 h-11 bg-white text-charcoal rounded-full flex items-center justify-center hover:bg-gold hover:text-white transition-colors"
                    >
                      <Eye size={17} />
                    </button>
                    {!isOutOfStock && (
                      <button
                        onClick={() => onAddToCart(product)}
                        aria-label={`Ajouter ${product.name} au panier`}
                        className="w-11 h-11 bg-white text-charcoal rounded-full flex items-center justify-center hover:bg-gold hover:text-white transition-colors"
                      >
                        <Plus size={17} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-5 flex flex-col flex-grow justify-between gap-3">
                  <div>
                    <span className="text-[9px] uppercase tracking-[0.25em] text-gold font-bold">
                      {product.category}
                    </span>
                    <h3 className="font-serif text-xl text-off-white mt-1 truncate">
                      {product.name}
                    </h3>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-baseline gap-3">
                      <span className="font-bold text-base text-gold">
                        {formatPrice(product.price)}
                      </span>
                      {product.originalPrice && (
                        <span className="text-xs text-off-white/40 line-through">
                          {formatPrice(product.originalPrice)}
                        </span>
                      )}
                    </div>
                    {isLowStock && (
                      <p className="text-[10px] font-semibold tracking-wider text-amber-300 border-l-2 border-amber-400 pl-2">
                        {formatRemainingStockLabel(stockLevel)}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default DealsSection;
