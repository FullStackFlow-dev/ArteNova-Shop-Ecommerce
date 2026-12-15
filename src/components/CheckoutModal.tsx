import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  CheckCircle2,
  CreditCard,
  Smartphone,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  LogIn,
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { User } from 'firebase/auth';
import { CartItem, GeoDeliveryZone } from '../types';
import { formatPrice } from '../utils/shopUtils';
import {
  DEFAULT_SEO_GEO_CONFIG,
  createOrderInFirestore,
  signInWithGoogleAndSyncProfile,
  syncCartToFirestore,
} from '../services/storeService';
import { trackAnalyticsEvent } from '../services/analyticsService';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  total: number;
  items: CartItem[];
  user: User | null;
  geoZones?: GeoDeliveryZone[];
  freeShippingThreshold?: number;
  onOrderComplete: (orderRef: string) => void;
}

const CheckoutModal = ({
  isOpen,
  onClose,
  total,
  items,
  user,
  geoZones,
  freeShippingThreshold = 0,
  onOrderComplete,
}: CheckoutModalProps) => {
  const activeZones = useMemo(() => {
    const source = geoZones && geoZones.length > 0 ? geoZones : DEFAULT_SEO_GEO_CONFIG.geoZones;
    const filtered = source.filter((z) => z.active);
    return filtered.length > 0 ? filtered : DEFAULT_SEO_GEO_CONFIG.geoZones;
  }, [geoZones]);

  const [step, setStep] = useState<'info' | 'payment' | 'success'>('info');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [selectedZoneId, setSelectedZoneId] = useState(activeZones[0]?.id ?? '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderRef, setOrderRef] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStep('info');
      setPaymentMethod('');
      setError('');
      if (!selectedZoneId && activeZones[0]) {
        setSelectedZoneId(activeZones[0].id);
      }
      if (user?.displayName && !customerName) {
        setCustomerName(user.displayName);
      }
    }
  }, [isOpen, user, activeZones, selectedZoneId, customerName]);

  const selectedZone = useMemo(
    () => activeZones.find((z) => z.id === selectedZoneId) ?? activeZones[0],
    [activeZones, selectedZoneId]
  );

  const shippingFee = useMemo(() => {
    if (!selectedZone) return 0;
    if (freeShippingThreshold > 0 && total >= freeShippingThreshold) return 0;
    return selectedZone.shippingFee;
  }, [selectedZone, freeShippingThreshold, total]);

  const finalTotal = total + shippingFee;

  const localMethods = [
    { id: 'wave', name: 'Wave', color: 'bg-[#1DB9EC]' },
    { id: 'orange', name: 'Orange Money', color: 'bg-[#FF7900]' },
    { id: 'wizall', name: 'Wizall', color: 'bg-emerald-600' },
    { id: 'djamo', name: 'Djamo', color: 'bg-indigo-600' },
  ];

  const bankMethods = [
    { id: 'visa', name: 'Visa / Mastercard' },
    { id: 'ecobank', name: 'Ecobank Pay' },
    { id: 'coris', name: 'Coris Bank' },
  ];

  const handleContinueToPayment = () => {
    if (!customerName.trim() || !phone.trim() || !address.trim()) {
      setError('Veuillez renseigner votre nom, téléphone et adresse de livraison.');
      return;
    }
    setError('');
    setStep('payment');
  };

  const handleConfirmPayment = async () => {
    setSubmitting(true);
    setError('');
    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await signInWithGoogleAndSyncProfile();
      }

      const ref = `AN-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      await createOrderInFirestore({
        orderNumber: ref,
        user: activeUser,
        customerName,
        customerPhone: phone,
        shippingAddress: address,
        geoZone: selectedZone?.name,
        shippingFee,
        paymentMethod,
        items,
        totalAmount: finalTotal,
      });

      await syncCartToFirestore(activeUser, [], 'converted');

      trackAnalyticsEvent({
        type: 'purchase',
        page: 'Confirmation Paiement',
        amount: finalTotal,
        productName: items[0]?.name,
        productId: items[0]?.id,
      });

      setOrderRef(ref);
      setStep('success');
      onOrderComplete(ref);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de finaliser la commande. Veuillez réessayer.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="checkout-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-charcoal/80 dark:bg-black/80 backdrop-blur-md z-[300] flex items-center justify-center p-4"
        >
          <motion.div
            key="checkout-panel"
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            className="bg-off-white dark:bg-[#161616] text-charcoal dark:text-off-white border border-transparent dark:border-white/10 w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
          >
          <div className="p-6 border-b border-charcoal/10 dark:border-white/10 flex justify-between items-center bg-white dark:bg-[#1C1C1C]">
            <h2 className="font-serif text-2xl uppercase tracking-tighter">Paiement Sécurisé</h2>
            <button
              onClick={onClose}
              aria-label="Fermer"
              className="p-2 hover:bg-charcoal/5 dark:hover:bg-white/10 rounded-full"
            >
              <X size={20} />
            </button>
          </div>

          <div className="p-8 overflow-y-auto">
            {step === 'info' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest opacity-60 dark:opacity-75">
                      Prénom & Nom
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full bg-white dark:bg-[#1E1E1E] border border-charcoal/10 dark:border-white/15 text-charcoal dark:text-off-white p-3 text-sm focus:outline-none focus:border-gold"
                      placeholder="Aminata Diallo"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest opacity-60 dark:opacity-75">
                      Téléphone (Sénégal)
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-white dark:bg-[#1E1E1E] border border-charcoal/10 dark:border-white/15 text-charcoal dark:text-off-white p-3 text-sm focus:outline-none focus:border-gold"
                      placeholder="+221 77 000 00 00"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest opacity-60 dark:opacity-75">
                    Zone Géographique de Livraison (GEO)
                  </label>
                  <select
                    value={selectedZone?.id ?? ''}
                    onChange={(e) => setSelectedZoneId(e.target.value)}
                    className="w-full bg-white dark:bg-[#1E1E1E] border border-charcoal/10 dark:border-white/15 text-charcoal dark:text-off-white p-3 text-sm focus:outline-none focus:border-gold"
                  >
                    {activeZones.map((zone, idx) => (
                      <option key={`${zone.id}-${idx}`} value={zone.id}>
                        {zone.name} — {zone.deliveryDelay} ({formatPrice(zone.shippingFee)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest opacity-60 dark:opacity-75">
                    Adresse de Livraison (Dakar / Région)
                  </label>
                  <textarea
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full bg-white dark:bg-[#1E1E1E] border border-charcoal/10 dark:border-white/15 text-charcoal dark:text-off-white p-3 text-sm focus:outline-none focus:border-gold"
                    rows={3}
                    placeholder="Quartier, Rue, Porte..."
                  />
                </div>
                {error && <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>}
                <button
                  onClick={handleContinueToPayment}
                  className="w-full bg-charcoal text-white dark:bg-gold dark:text-charcoal py-4 font-bold tracking-widest uppercase hover:bg-gold dark:hover:bg-off-white transition-all"
                >
                  Continuer vers le paiement
                </button>
              </div>
            )}

            {step === 'payment' && (
              <div className="space-y-8">
                <button
                  onClick={() => setStep('info')}
                  className="text-[10px] font-bold uppercase tracking-widest text-charcoal/50 dark:text-off-white/60 hover:text-charcoal dark:hover:text-off-white flex items-center gap-2"
                >
                  <ArrowLeft size={14} />
                  Modifier mes informations
                </button>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                    <Smartphone size={16} className="text-gold" />
                    Paiement Mobile Local
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {localMethods.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setPaymentMethod(m.id)}
                        className={`p-4 border-2 transition-all flex items-center gap-3 rounded-sm ${
                          paymentMethod === m.id
                            ? 'border-gold bg-gold/5 dark:bg-gold/15'
                            : 'border-charcoal/5 dark:border-white/10 hover:border-charcoal/20 dark:hover:border-white/25 bg-white dark:bg-[#1E1E1E]'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-full ${m.color} flex-shrink-0`} />
                        <span className="text-xs font-bold uppercase tracking-tighter">
                          {m.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                    <CreditCard size={16} className="text-gold" />
                    Cartes & Banques
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {bankMethods.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setPaymentMethod(m.id)}
                        className={`p-3 border-2 text-[10px] font-bold uppercase tracking-tighter transition-all rounded-sm ${
                          paymentMethod === m.id
                            ? 'border-gold bg-gold/5 dark:bg-gold/15'
                            : 'border-charcoal/5 dark:border-white/10 hover:border-charcoal/20 dark:hover:border-white/25 bg-white dark:bg-[#1E1E1E]'
                        }`}
                      >
                        {m.name}
                      </button>
                    ))}
                  </div>
                </div>

                {!user && (
                  <div className="p-3 bg-white dark:bg-[#1E1E1E] border border-charcoal/10 dark:border-white/10 text-xs text-charcoal/70 dark:text-off-white/75 flex items-center gap-2">
                    <LogIn size={15} className="text-gold shrink-0" />
                    <span>
                      Une connexion Google rapide vous sera proposée pour enregistrer et suivre
                      votre commande.
                    </span>
                  </div>
                )}

                {error && <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>}

                <div className="pt-6 border-t border-charcoal/10 dark:border-white/10 space-y-4">
                  <div className="space-y-1.5 text-xs text-charcoal/70 dark:text-off-white/75">
                    <div className="flex justify-between">
                      <span>Sous-total articles</span>
                      <span className="tabular-nums font-medium">{formatPrice(total)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Livraison ({selectedZone?.name ?? 'Standard'})</span>
                      <span className="tabular-nums font-medium">
                        {shippingFee === 0 ? 'Offerte' : formatPrice(shippingFee)}
                      </span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-serif italic text-charcoal/60 dark:text-off-white/65">
                      Total à payer
                    </span>
                    <span className="text-3xl font-bold tabular-nums">{formatPrice(finalTotal)}</span>
                  </div>
                  <button
                    disabled={!paymentMethod || submitting}
                    onClick={handleConfirmPayment}
                    className="w-full bg-charcoal text-white dark:bg-gold dark:text-charcoal py-5 font-bold tracking-[0.3em] uppercase hover:bg-gold dark:hover:bg-off-white transition-all disabled:opacity-20 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                  >
                    {submitting ? 'Validation en cours...' : 'Confirmer le paiement'}
                    <ShieldCheck size={20} />
                  </button>
                </div>
              </div>
            )}

            {step === 'success' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-10"
              >
                <div className="w-20 h-20 bg-green-100 dark:bg-emerald-950/60 text-green-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-8">
                  <CheckCircle2 size={40} />
                </div>
                <span className="text-[10px] tracking-[0.3em] uppercase text-gold font-bold block mb-2">
                  Référence {orderRef}
                </span>
                <h2 className="font-serif text-4xl mb-4 tracking-tight">
                  Merci pour votre commande !
                </h2>
                <p className="text-charcoal/60 dark:text-off-white/70 font-light mb-10 max-w-sm mx-auto">
                  Votre commande a été enregistrée pour {customerName}. Vous recevrez un SMS de
                  confirmation au {phone}.
                </p>
                <button
                  onClick={onClose}
                  className="bg-charcoal text-white dark:bg-gold dark:text-charcoal px-10 py-4 text-xs font-bold tracking-widest uppercase hover:bg-gold dark:hover:bg-off-white transition-all flex items-center gap-3 mx-auto"
                >
                  Continuer mes achats
                  <ArrowRight size={16} />
                </button>
              </motion.div>
            )}
          </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CheckoutModal;
