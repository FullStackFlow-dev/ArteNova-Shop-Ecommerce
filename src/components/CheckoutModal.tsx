import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  CreditCard,
  Smartphone,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  LogIn,
  Lock,
  AlertCircle,
  Info,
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

const LUXURY_CONFETTI = [
  { x: -118, y: -74, r: -38, delay: 0.08, size: 'w-2 h-3', color: 'bg-[#D4AF37]' },
  { x: -94, y: -110, r: 24, delay: 0.12, size: 'w-2.5 h-1.5', color: 'bg-[#F3E2A9]' },
  { x: -58, y: -128, r: -16, delay: 0.06, size: 'w-1.5 h-2.5', color: 'bg-[#B08A1E]' },
  { x: -12, y: -134, r: 42, delay: 0.14, size: 'w-2 h-2 rotate-45', color: 'bg-[#D4AF37]' },
  { x: 46, y: -126, r: -28, delay: 0.09, size: 'w-2.5 h-1.5', color: 'bg-[#F3E2A9]' },
  { x: 92, y: -108, r: 34, delay: 0.15, size: 'w-2 h-3', color: 'bg-[#D4AF37]' },
  { x: 122, y: -68, r: -45, delay: 0.11, size: 'w-1.5 h-2.5', color: 'bg-[#B08A1E]' },
  { x: 132, y: -18, r: 22, delay: 0.13, size: 'w-2 h-2 rounded-full', color: 'bg-[#F3E2A9]' },
  { x: -130, y: -22, r: 18, delay: 0.1, size: 'w-2 h-2 rounded-full', color: 'bg-[#D4AF37]' },
  { x: -112, y: 38, r: -52, delay: 0.16, size: 'w-2.5 h-1.5', color: 'bg-[#B08A1E]' },
  { x: 115, y: 34, r: 48, delay: 0.14, size: 'w-2 h-3', color: 'bg-[#D4AF37]' },
  { x: -78, y: 78, r: 28, delay: 0.18, size: 'w-1.5 h-2.5', color: 'bg-[#F3E2A9]' },
  { x: 82, y: 74, r: -30, delay: 0.17, size: 'w-2 h-2 rotate-45', color: 'bg-[#D4AF37]' },
  { x: -34, y: 96, r: -14, delay: 0.15, size: 'w-2 h-1.5', color: 'bg-[#B08A1E]' },
  { x: 36, y: 94, r: 32, delay: 0.19, size: 'w-2 h-1.5', color: 'bg-[#F3E2A9]' },
  { x: 0, y: -104, r: 15, delay: 0.05, size: 'w-1.5 h-1.5 rounded-full', color: 'bg-charcoal/40 dark:bg-off-white/60' },
];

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

  // Dynamic per-method payment form state
  const [mobilePhone, setMobilePhone] = useState('');
  const [mobileAccountName, setMobileAccountName] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [ecobankMode, setEcobankMode] = useState<'account' | 'xpress'>('account');
  const [ecobankRef, setEcobankRef] = useState('');
  const [ecobankHolder, setEcobankHolder] = useState('');
  const [corisRef, setCorisRef] = useState('');
  const [corisHolder, setCorisHolder] = useState('');

  const extractSenegalLocalDigits = (raw: string): string => {
    const digits = raw.replace(/\D/g, '');
    if (digits.startsWith('221') && digits.length > 3) {
      return digits.slice(3, 12);
    }
    if (digits === '221') return '';
    return digits.slice(0, 9);
  };

  const formatSenegalPhone = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    const local = extractSenegalLocalDigits(raw);
    if (!local) return trimmed.startsWith('+') ? '+221 ' : '';
    const p1 = local.slice(0, 2);
    const p2 = local.slice(2, 5);
    const p3 = local.slice(5, 7);
    const p4 = local.slice(7, 9);
    return ['+221', p1, p2, p3, p4].filter(Boolean).join(' ');
  };

  const isValidSenegalPhone = (raw: string): boolean => {
    const local = extractSenegalLocalDigits(raw);
    return /^(70|75|76|77|78)\d{7}$/.test(local);
  };

  const formatCardNumber = (raw: string): string => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const detectCardBrand = (raw: string): 'visa' | 'mastercard' | null => {
    const digits = raw.replace(/\D/g, '');
    if (digits.startsWith('4')) return 'visa';
    if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) return 'mastercard';
    return null;
  };

  const formatCardExpiry = (raw: string): string => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}`;
  };

  const isValidExpiry = (raw: string): boolean => {
    const match = /^(\d{2})\/(\d{2})$/.exec(raw.trim());
    if (!match) return false;
    const month = Number(match[1]);
    const year = 2000 + Number(match[2]);
    if (month < 1 || month > 12) return false;
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    return year > curYear || (year === curYear && month >= curMonth);
  };

  useEffect(() => {
    if (isOpen) {
      setStep('info');
      setPaymentMethod('');
      setError('');
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setEcobankRef('');
      setCorisRef('');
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
    {
      id: 'wave',
      name: 'Wave',
      logoSrc: '/payments/wave.png',
      logoAlt: 'Wave',
      logoImgClass: 'max-h-full max-w-full',
      activeClasses:
        'border-[#1DC4FF] bg-[#1DC4FF]/10 dark:bg-[#1DC4FF]/15 ring-1 ring-[#1DC4FF]/40',
      inactiveClasses:
        'border-charcoal/10 dark:border-white/10 bg-white dark:bg-[#1E1E1E] hover:border-[#1DC4FF] hover:bg-[#1DC4FF]/5 dark:hover:bg-[#1DC4FF]/10',
      indicatorColor: 'bg-[#1DC4FF]',
    },
    {
      id: 'orange',
      name: 'Orange Money',
      logoSrc: '/payments/orange-money.png',
      logoAlt: 'Orange Money',
      logoImgClass: 'max-h-full max-w-full',
      activeClasses:
        'border-[#FF7900] bg-[#FF7900]/10 dark:bg-[#FF7900]/15 ring-1 ring-[#FF7900]/40',
      inactiveClasses:
        'border-charcoal/10 dark:border-white/10 bg-white dark:bg-[#1E1E1E] hover:border-[#FF7900] hover:bg-[#FF7900]/5 dark:hover:bg-[#FF7900]/10',
      indicatorColor: 'bg-[#FF7900]',
    },
    {
      id: 'wizall',
      name: 'Wizall',
      logoSrc: '/payments/wizall.png',
      logoAlt: 'Wizall Money',
      logoImgClass: 'max-h-full max-w-full',
      activeClasses:
        'border-[#009639] bg-[#009639]/10 dark:bg-[#009639]/15 ring-1 ring-[#009639]/40',
      inactiveClasses:
        'border-charcoal/10 dark:border-white/10 bg-white dark:bg-[#1E1E1E] hover:border-[#009639] hover:bg-[#009639]/5 dark:hover:bg-[#009639]/10',
      indicatorColor: 'bg-[#009639]',
    },
    {
      id: 'djamo',
      name: 'Djamo',
      logoSrc: '/payments/djamo.png',
      logoAlt: 'Djamo',
      logoImgClass: 'max-h-full max-w-full',
      activeClasses:
        'border-[#6C47FF] bg-[#141124]/5 dark:bg-[#141124] ring-1 ring-[#6C47FF]/50',
      inactiveClasses:
        'border-charcoal/10 dark:border-white/10 bg-white dark:bg-[#1E1E1E] hover:border-[#6C47FF] hover:bg-[#6C47FF]/5 dark:hover:bg-[#141124]/80',
      indicatorColor: 'bg-[#6C47FF]',
    },
    {
      id: 'mytouchpoint',
      name: 'MyTouchPoint',
      logoSrc: '/payments/mytouchpoint.png',
      logoAlt: 'MyTouchPoint',
      logoImgClass: 'max-h-full max-w-full scale-[1.28]',
      activeClasses:
        'border-[#A61C3C] bg-[#1E2B58]/8 dark:bg-[#1E2B58]/35 ring-1 ring-[#A61C3C]/45',
      inactiveClasses:
        'border-charcoal/10 dark:border-white/10 bg-white dark:bg-[#1E1E1E] hover:border-[#A61C3C] hover:bg-[#1E2B58]/5 dark:hover:bg-[#1E2B58]/20',
      indicatorColor: 'bg-[#A61C3C]',
    },
    {
      id: 'ting',
      name: 'Ting!',
      logoSrc: '/payments/ting.png',
      logoAlt: 'Ting!',
      logoImgClass: 'max-h-full max-w-full scale-[1.15]',
      activeClasses:
        'border-[#00A39D] bg-[#00A39D]/10 dark:bg-[#00A39D]/15 ring-1 ring-[#FF8C00]/45',
      inactiveClasses:
        'border-charcoal/10 dark:border-white/10 bg-white dark:bg-[#1E1E1E] hover:border-[#00A39D] hover:bg-[#00A39D]/5 dark:hover:bg-[#00A39D]/10',
      indicatorColor: 'bg-[#00A39D]',
    },
  ];

  const bankMethods = [
    {
      id: 'visa',
      name: 'Visa / Mastercard',
      logos: [
        { src: '/payments/visa.png', alt: 'Visa', imgClass: 'h-3.5 w-auto' },
        { src: '/payments/mastercard.png', alt: 'Mastercard', imgClass: 'h-5 w-auto' },
      ],
      activeClasses:
        'border-[#1434CB] bg-[#1434CB]/8 dark:bg-[#1434CB]/18 ring-1 ring-[#EB001B]/35',
      inactiveClasses:
        'border-charcoal/10 dark:border-white/10 bg-white dark:bg-[#1E1E1E] hover:border-[#1434CB] hover:bg-[#1434CB]/5 dark:hover:bg-[#1434CB]/12',
      indicatorColor: 'bg-[#1434CB]',
    },
    {
      id: 'ecobank',
      name: 'Ecobank Pay',
      logos: [{ src: '/payments/ecobank.png', alt: 'Ecobank', imgClass: 'h-6 w-auto' }],
      activeClasses:
        'border-[#005A8C] bg-[#005A8C]/10 dark:bg-[#005A8C]/20 ring-1 ring-[#005A8C]/45',
      inactiveClasses:
        'border-charcoal/10 dark:border-white/10 bg-white dark:bg-[#1E1E1E] hover:border-[#005A8C] hover:bg-[#005A8C]/5 dark:hover:bg-[#005A8C]/12',
      indicatorColor: 'bg-[#005A8C]',
    },
    {
      id: 'coris',
      name: 'Coris Bank',
      logos: [{ src: '/payments/coris-bank.png', alt: 'Coris Bank', imgClass: 'h-6 w-auto' }],
      activeClasses:
        'border-[#E30613] bg-[#003366]/8 dark:bg-[#003366]/25 ring-1 ring-[#E30613]/40',
      inactiveClasses:
        'border-charcoal/10 dark:border-white/10 bg-white dark:bg-[#1E1E1E] hover:border-[#E30613] hover:bg-[#003366]/5 dark:hover:bg-[#003366]/15',
      indicatorColor: 'bg-[#E30613]',
    },
  ];

  const handleSelectPaymentMethod = (methodId: string) => {
    if (methodId !== paymentMethod) {
      setPaymentMethod(methodId);
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setError('');
    }
  };

  const paymentValidation = useMemo(() => {
    if (!paymentMethod) {
      return { isValid: false, errorMessage: 'Veuillez sélectionner un moyen de paiement.' };
    }

    if (['wave', 'orange', 'mytouchpoint', 'ting'].includes(paymentMethod)) {
      if (!isValidSenegalPhone(mobilePhone)) {
        return {
          isValid: false,
          errorMessage:
            'Saisissez un numéro sénégalais valide à 9 chiffres commençant par 70, 75, 76, 77 ou 78.',
        };
      }
      if (mobileAccountName.trim().length < 2) {
        return {
          isValid: false,
          errorMessage: 'Veuillez indiquer le nom complet du titulaire du compte.',
        };
      }
      return { isValid: true, errorMessage: '' };
    }

    if (['visa', 'wizall', 'djamo'].includes(paymentMethod)) {
      if (cardHolder.trim().length < 2) {
        return {
          isValid: false,
          errorMessage:
            paymentMethod === 'visa'
              ? 'Veuillez saisir le nom figurant sur la carte.'
              : 'Veuillez saisir le nom du titulaire de la carte ou du compte.',
        };
      }
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length !== 16) {
        return {
          isValid: false,
          errorMessage:
            paymentMethod === 'visa'
              ? 'Le numéro de carte doit contenir exactement 16 chiffres.'
              : 'Le numéro de carte ou de compte doit contenir 16 chiffres.',
        };
      }
      if (!isValidExpiry(cardExpiry)) {
        return {
          isValid: false,
          errorMessage: "La date d'expiration (MM/AA) est invalide ou expirée.",
        };
      }
      if (!/^\d{3}$/.test(cardCvv.trim())) {
        return {
          isValid: false,
          errorMessage: 'Le code de sécurité (CVV/CVC) doit contenir 3 chiffres.',
        };
      }
      return { isValid: true, errorMessage: '' };
    }

    if (paymentMethod === 'ecobank') {
      if (ecobankMode === 'xpress') {
        if (!isValidSenegalPhone(ecobankRef)) {
          return {
            isValid: false,
            errorMessage:
              'Saisissez un numéro Ecobank Mobile / Xpress valide (+221 70/75/76/77/78).',
          };
        }
      } else if (ecobankRef.replace(/\s/g, '').length < 8) {
        return {
          isValid: false,
          errorMessage: 'Saisissez un numéro de compte ou IBAN Ecobank valide (8 caractères min.).',
        };
      }
      if (ecobankHolder.trim().length < 2) {
        return {
          isValid: false,
          errorMessage: 'Veuillez indiquer le nom du titulaire du compte Ecobank.',
        };
      }
      return { isValid: true, errorMessage: '' };
    }

    if (paymentMethod === 'coris') {
      const trimmedRef = corisRef.trim();
      const digitsOnly = trimmedRef.replace(/\D/g, '');
      const looksLikePhone =
        trimmedRef.startsWith('+') ||
        digitsOnly.startsWith('221') ||
        (digitsOnly.length <= 9 && /^(70|75|76|77|78)/.test(digitsOnly));
      if (looksLikePhone) {
        if (!isValidSenegalPhone(trimmedRef)) {
          return {
            isValid: false,
            errorMessage: 'Numéro Coris Money (+221) invalide : 9 chiffres (70, 75, 76, 77 ou 78).',
          };
        }
      } else if (trimmedRef.replace(/\s/g, '').length < 8) {
        return {
          isValid: false,
          errorMessage:
            'Saisissez un numéro de compte Coris Bank (8 caractères min.) ou un numéro Coris Money (+221).',
        };
      }
      if (corisHolder.trim().length < 2) {
        return {
          isValid: false,
          errorMessage: 'Veuillez indiquer le nom complet du titulaire.',
        };
      }
      return { isValid: true, errorMessage: '' };
    }

    return { isValid: false, errorMessage: 'Moyen de paiement non reconnu.' };
  }, [
    paymentMethod,
    mobilePhone,
    mobileAccountName,
    cardHolder,
    cardNumber,
    cardExpiry,
    cardCvv,
    ecobankMode,
    ecobankRef,
    ecobankHolder,
    corisRef,
    corisHolder,
  ]);

  const handleContinueToPayment = () => {
    if (!customerName.trim() || !phone.trim() || !address.trim()) {
      setError('Veuillez renseigner votre nom, téléphone et adresse de livraison.');
      return;
    }
    const cleanName = customerName.trim();
    const formattedPhone = formatSenegalPhone(phone);
    if (!mobilePhone && formattedPhone) setMobilePhone(formattedPhone);
    if (!mobileAccountName) setMobileAccountName(cleanName);
    if (!cardHolder) setCardHolder(cleanName.toUpperCase());
    if (!ecobankHolder) setEcobankHolder(cleanName);
    if (!corisHolder) setCorisHolder(cleanName);
    setError('');
    setStep('payment');
  };

  const handleConfirmPayment = async () => {
    if (!paymentValidation.isValid) {
      setError(paymentValidation.errorMessage);
      return;
    }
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
          className="fixed inset-0 bg-charcoal/80 dark:bg-black/80 backdrop-blur-md z-[300] flex items-center justify-center p-2.5 sm:p-4"
        >
          <motion.div
            key="checkout-panel"
            initial={{ scale: 0.94, opacity: 0, y: 18 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            className="bg-off-white dark:bg-[#161616] text-charcoal dark:text-off-white border border-transparent dark:border-white/10 w-full max-w-2xl lg:max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
          >
          <div className="p-4 sm:p-6 border-b border-charcoal/10 dark:border-white/10 flex justify-between items-center bg-white dark:bg-[#1C1C1C]">
            <h2 className="font-serif text-xl sm:text-2xl uppercase tracking-tighter">Paiement Sécurisé</h2>
            <button
              onClick={onClose}
              aria-label="Fermer"
              className="p-2 hover:bg-charcoal/5 dark:hover:bg-white/10 rounded-full"
            >
              <X size={20} />
            </button>
          </div>

          <div className="p-4 sm:p-7 overflow-y-auto">
            <AnimatePresence mode="wait">
            {step === 'info' && (
              <motion.div
                key="checkout-step-info"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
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
              </motion.div>
            )}

            {step === 'payment' && (
              <motion.div
                key="checkout-step-payment"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.24 }}
                className="space-y-8"
              >
                <button
                  onClick={() => setStep('info')}
                  className="text-[10px] font-bold uppercase tracking-widest text-charcoal/50 dark:text-off-white/60 hover:text-charcoal dark:hover:text-off-white flex items-center gap-2"
                >
                  <ArrowLeft size={14} />
                  Modifier mes informations
                </button>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                    <Smartphone size={16} className="text-gold" />
                    Paiement Mobile Local
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {localMethods.map((m) => {
                      const isSelected = paymentMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleSelectPaymentMethod(m.id)}
                          aria-pressed={isSelected}
                          className={`p-3.5 border-2 transition-all flex items-center justify-between gap-3 rounded-md text-left cursor-pointer ${
                            isSelected ? m.activeClasses : m.inactiveClasses
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-16 h-9 rounded-md bg-white border border-charcoal/10 dark:border-white/20 flex items-center justify-center p-1 overflow-hidden shadow-2xs shrink-0">
                              <img
                                src={m.logoSrc}
                                alt={m.logoAlt}
                                decoding="async"
                                className={`${m.logoImgClass} object-contain select-none pointer-events-none`}
                              />
                            </div>
                            <span className="text-xs font-bold uppercase tracking-tight text-charcoal dark:text-off-white truncate">
                              {m.name}
                            </span>
                          </div>
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 transition-transform ${
                              isSelected
                                ? `${m.indicatorColor} scale-100`
                                : 'bg-charcoal/15 dark:bg-white/15 scale-75'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                    <CreditCard size={16} className="text-gold" />
                    Cartes & Banques
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {bankMethods.map((m) => {
                      const isSelected = paymentMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleSelectPaymentMethod(m.id)}
                          aria-pressed={isSelected}
                          className={`p-3.5 border-2 transition-all flex flex-col items-center justify-center gap-2.5 rounded-md cursor-pointer relative ${
                            isSelected ? m.activeClasses : m.inactiveClasses
                          }`}
                        >
                          <span
                            className={`absolute top-2.5 right-2.5 w-2 h-2 rounded-full transition-transform ${
                              isSelected
                                ? `${m.indicatorColor} scale-100`
                                : 'bg-charcoal/15 dark:bg-white/15 scale-75'
                            }`}
                          />
                          <div className="h-9 px-2.5 min-w-[76px] rounded-md bg-white border border-charcoal/10 dark:border-white/20 inline-flex items-center justify-center gap-2 shadow-2xs shrink-0">
                            {m.logos.map((logo, idx) => (
                              <span key={logo.alt} className="inline-flex items-center gap-2">
                                {idx > 0 && <span className="w-px h-4 bg-charcoal/15" />}
                                <img
                                  src={logo.src}
                                  alt={logo.alt}
                                  decoding="async"
                                  className={`${logo.imgClass} object-contain select-none pointer-events-none`}
                                />
                              </span>
                            ))}
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-tight text-charcoal dark:text-off-white text-center">
                            {m.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dynamic Per-Method Payment Form */}
                <AnimatePresence mode="wait">
                  {paymentMethod && (
                    <motion.div
                      key={paymentMethod}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className={`p-5 border-2 rounded-md space-y-4 ${
                        paymentMethod === 'wave'
                          ? 'border-[#1DC4FF] bg-[#1DC4FF]/[0.06] dark:bg-[#1DC4FF]/[0.08]'
                          : paymentMethod === 'orange'
                            ? 'border-[#FF7900] bg-[#FF7900]/[0.06] dark:bg-[#FF7900]/[0.08]'
                            : paymentMethod === 'wizall'
                              ? 'border-[#009639] bg-[#009639]/[0.06] dark:bg-[#009639]/[0.08]'
                              : paymentMethod === 'djamo'
                                ? 'border-[#6C47FF] bg-[#141124]/[0.05] dark:bg-[#141124]/90'
                                : paymentMethod === 'mytouchpoint'
                                  ? 'border-[#A61C3C] bg-[#1E2B58]/[0.06] dark:bg-[#1E2B58]/35'
                                  : paymentMethod === 'ting'
                                    ? 'border-[#00A39D] bg-[#00A39D]/[0.06] dark:bg-[#00A39D]/[0.10]'
                                    : paymentMethod === 'visa'
                                      ? 'border-[#1434CB] bg-[#1434CB]/[0.05] dark:bg-[#1434CB]/[0.10]'
                                      : paymentMethod === 'ecobank'
                                        ? 'border-[#005A8C] bg-[#005A8C]/[0.06] dark:bg-[#005A8C]/[0.12]'
                                        : 'border-[#E30613] bg-[#003366]/[0.05] dark:bg-[#003366]/[0.16]'
                      }`}
                    >
                      {/* Mobile Money Form (Wave, Orange Money, MyTouchPoint, Ting!) */}
                      {['wave', 'orange', 'mytouchpoint', 'ting'].includes(paymentMethod) && (() => {
                        const selectedLocal = localMethods.find((m) => m.id === paymentMethod)!;
                        const phoneEntered = extractSenegalLocalDigits(mobilePhone).length > 0;
                        const phoneValid = isValidSenegalPhone(mobilePhone);
                        return (
                          <>
                            <div className="flex items-center justify-between gap-3 pb-3 border-b border-charcoal/10 dark:border-white/10">
                              <div className="flex items-center gap-3">
                                <div className="w-14 h-8 rounded bg-white border border-charcoal/10 dark:border-white/20 flex items-center justify-center p-1 overflow-hidden shadow-2xs shrink-0">
                                  <img
                                    src={selectedLocal.logoSrc}
                                    alt={selectedLocal.logoAlt}
                                    className={`${selectedLocal.logoImgClass} object-contain`}
                                  />
                                </div>
                                <div>
                                  <div className="text-xs font-bold uppercase tracking-wider text-charcoal dark:text-off-white">
                                    Paiement via {selectedLocal.name}
                                  </div>
                                  <div className="text-[10px] text-charcoal/55 dark:text-off-white/60">
                                    {paymentMethod === 'mytouchpoint'
                                      ? 'Réseau TouchPoint by InTouch · Sénégal (+221)'
                                      : paymentMethod === 'ting'
                                        ? 'Super-App Ting! (InTouch / PI-SPI) · Sénégal (+221)'
                                        : 'Validation mobile instantanée · Sénégal (+221)'}
                                  </div>
                                </div>
                              </div>
                              <Lock size={14} className="text-charcoal/40 dark:text-off-white/45 shrink-0" />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                              <div className="space-y-1.5">
                                <label
                                  htmlFor="mobile-pay-phone"
                                  className="block text-[10px] font-bold uppercase tracking-widest text-charcoal/70 dark:text-off-white/75"
                                >
                                  Numéro de téléphone *
                                </label>
                                <input
                                  id="mobile-pay-phone"
                                  type="tel"
                                  inputMode="tel"
                                  value={mobilePhone}
                                  onChange={(e) => setMobilePhone(formatSenegalPhone(e.target.value))}
                                  placeholder="+221 77 123 45 67"
                                  className={`w-full bg-white dark:bg-[#161616] border rounded px-3 py-2.5 text-sm text-charcoal dark:text-off-white focus:outline-none transition-colors ${
                                    phoneEntered && !phoneValid
                                      ? 'border-red-500 focus:border-red-500'
                                      : 'border-charcoal/15 dark:border-white/15 focus:border-gold'
                                  }`}
                                />
                                {phoneEntered && !phoneValid && (
                                  <p className="text-[10px] text-red-600 dark:text-red-400">
                                    9 chiffres requis commençant par 70, 75, 76, 77 ou 78.
                                  </p>
                                )}
                              </div>

                              <div className="space-y-1.5">
                                <label
                                  htmlFor="mobile-pay-holder"
                                  className="block text-[10px] font-bold uppercase tracking-widest text-charcoal/70 dark:text-off-white/75"
                                >
                                  Nom complet du titulaire *
                                </label>
                                <input
                                  id="mobile-pay-holder"
                                  type="text"
                                  value={mobileAccountName}
                                  onChange={(e) => setMobileAccountName(e.target.value)}
                                  placeholder="Aminata Diallo"
                                  className="w-full bg-white dark:bg-[#161616] border border-charcoal/15 dark:border-white/15 rounded px-3 py-2.5 text-sm text-charcoal dark:text-off-white focus:outline-none focus:border-gold"
                                />
                              </div>
                            </div>

                            <div className="flex items-start gap-2 p-2.5 rounded bg-white/70 dark:bg-black/30 border border-charcoal/10 dark:border-white/10 text-[11px] text-charcoal/75 dark:text-off-white/80">
                              <Info size={14} className="text-gold shrink-0 mt-0.5" />
                              <span>
                                {paymentMethod === 'mytouchpoint'
                                  ? 'Validez votre paiement via votre compte MyTouchPoint ou auprès d’un point agréé TouchPoint avec votre numéro.'
                                  : paymentMethod === 'ting'
                                    ? 'Une demande de paiement instantané vous sera envoyée dans votre application Ting! pour validation.'
                                    : 'Vous recevrez une notification push ou un code USSD sur ce numéro pour valider le paiement.'}
                              </span>
                            </div>
                          </>
                        );
                      })()}

                      {/* Card / Account Form (Visa / Mastercard, Wizall, Djamo) */}
                      {['visa', 'wizall', 'djamo'].includes(paymentMethod) && (() => {
                        const detectedBrand =
                          paymentMethod === 'visa' ? detectCardBrand(cardNumber) : null;
                        const digitsCount = cardNumber.replace(/\D/g, '').length;
                        const isWizall = paymentMethod === 'wizall';
                        const isDjamo = paymentMethod === 'djamo';
                        const focusBorderClass = isWizall
                          ? 'focus:border-[#009639]'
                          : isDjamo
                            ? 'focus:border-[#6C47FF]'
                            : 'focus:border-[#1434CB]';
                        return (
                          <>
                            <div className="flex items-center justify-between gap-3 pb-3 border-b border-charcoal/10 dark:border-white/10">
                              <div className="flex items-center gap-3">
                                {isWizall || isDjamo ? (
                                  <div className="w-14 h-8 rounded bg-white border border-charcoal/10 dark:border-white/20 flex items-center justify-center p-1 shadow-2xs shrink-0">
                                    <img
                                      src={isWizall ? '/payments/wizall.png' : '/payments/djamo.png'}
                                      alt={isWizall ? 'Wizall Money' : 'Djamo'}
                                      className="max-h-full max-w-full object-contain"
                                    />
                                  </div>
                                ) : (
                                  <div className="h-8 px-2.5 rounded bg-white border border-charcoal/10 dark:border-white/20 inline-flex items-center gap-2 shadow-2xs shrink-0">
                                    <img src="/payments/visa.png" alt="Visa" className="h-3.5 w-auto object-contain" />
                                    <span className="w-px h-3.5 bg-charcoal/15" />
                                    <img
                                      src="/payments/mastercard.png"
                                      alt="Mastercard"
                                      className="h-4 w-auto object-contain"
                                    />
                                  </div>
                                )}
                                <div>
                                  <div className="text-xs font-bold uppercase tracking-wider text-charcoal dark:text-off-white">
                                    {isWizall
                                      ? 'Carte / Compte Wizall Money'
                                      : isDjamo
                                        ? 'Carte / Compte Djamo'
                                        : 'Carte Bancaire Sécurisée'}
                                  </div>
                                  <div className="text-[10px] text-charcoal/55 dark:text-off-white/60">
                                    {isWizall || isDjamo
                                      ? 'Saisie sécurisée des coordonnées de carte'
                                      : 'Transaction chiffrée 3D Secure'}
                                  </div>
                                </div>
                              </div>
                              <Lock size={14} className="text-charcoal/40 dark:text-off-white/45 shrink-0" />
                            </div>

                            <div className="space-y-3.5">
                              <div className="space-y-1.5">
                                <label
                                  htmlFor="card-holder"
                                  className="block text-[10px] font-bold uppercase tracking-widest text-charcoal/70 dark:text-off-white/75"
                                >
                                  {isWizall || isDjamo
                                    ? 'Nom du titulaire (carte / compte) *'
                                    : 'Nom figurant sur la carte *'}
                                </label>
                                <input
                                  id="card-holder"
                                  type="text"
                                  autoComplete="cc-name"
                                  value={cardHolder}
                                  onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                                  placeholder="AMINATA DIALLO"
                                  className={`w-full bg-white dark:bg-[#161616] border border-charcoal/15 dark:border-white/15 rounded px-3 py-2.5 text-sm uppercase tracking-wide text-charcoal dark:text-off-white focus:outline-none ${focusBorderClass}`}
                                />
                              </div>

                              <div className="space-y-1.5">
                                <label
                                  htmlFor="card-number"
                                  className="block text-[10px] font-bold uppercase tracking-widest text-charcoal/70 dark:text-off-white/75"
                                >
                                  {isWizall || isDjamo
                                    ? 'Numéro de carte / compte *'
                                    : 'Numéro de carte *'}
                                </label>
                                <div className="relative">
                                  <input
                                    id="card-number"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="cc-number"
                                    value={cardNumber}
                                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                                    placeholder={
                                      isDjamo
                                        ? '5399 •••• •••• ••••'
                                        : isWizall
                                          ? '4000 •••• •••• ••••'
                                          : '4242 4242 4242 4242'
                                    }
                                    className={`w-full bg-white dark:bg-[#161616] border rounded pl-3 pr-16 py-2.5 text-sm tabular-nums tracking-wider text-charcoal dark:text-off-white focus:outline-none ${
                                      digitsCount > 0 && digitsCount < 16
                                        ? `border-amber-500/70 ${focusBorderClass}`
                                        : `border-charcoal/15 dark:border-white/15 ${focusBorderClass}`
                                    }`}
                                  />
                                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center">
                                    {isWizall || isDjamo ? (
                                      <div className="h-6 px-1.5 rounded bg-white border border-charcoal/10 flex items-center justify-center shadow-2xs">
                                        <img
                                          src={isWizall ? '/payments/wizall.png' : '/payments/djamo.png'}
                                          alt={isWizall ? 'Wizall' : 'Djamo'}
                                          className="h-4 w-4 object-contain"
                                        />
                                      </div>
                                    ) : detectedBrand ? (
                                      <div className="h-6 px-1.5 rounded bg-white border border-charcoal/10 flex items-center justify-center shadow-2xs">
                                        <img
                                          src={
                                            detectedBrand === 'visa'
                                              ? '/payments/visa.png'
                                              : '/payments/mastercard.png'
                                          }
                                          alt={detectedBrand === 'visa' ? 'Visa' : 'Mastercard'}
                                          className={
                                            detectedBrand === 'visa'
                                              ? 'h-3 w-auto object-contain'
                                              : 'h-4 w-auto object-contain'
                                          }
                                        />
                                      </div>
                                    ) : (
                                      <CreditCard
                                        size={16}
                                        className="text-charcoal/35 dark:text-off-white/40"
                                      />
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div className="space-y-1.5">
                                  <label
                                    htmlFor="card-expiry"
                                    className="block text-[10px] font-bold uppercase tracking-widest text-charcoal/70 dark:text-off-white/75"
                                  >
                                    Date d&apos;expiration (MM/AA) *
                                  </label>
                                  <input
                                    id="card-expiry"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="cc-exp"
                                    maxLength={5}
                                    value={cardExpiry}
                                    onChange={(e) => setCardExpiry(formatCardExpiry(e.target.value))}
                                    placeholder="08/28"
                                    className={`w-full bg-white dark:bg-[#161616] border border-charcoal/15 dark:border-white/15 rounded px-3 py-2.5 text-sm tabular-nums text-charcoal dark:text-off-white focus:outline-none ${focusBorderClass}`}
                                  />
                                </div>
                                <div className="space-y-1.5">
                                  <label
                                    htmlFor="card-cvv"
                                    className="block text-[10px] font-bold uppercase tracking-widest text-charcoal/70 dark:text-off-white/75"
                                  >
                                    Code de sécurité (CVV/CVC) *
                                  </label>
                                  <input
                                    id="card-cvv"
                                    type="password"
                                    inputMode="numeric"
                                    autoComplete="cc-csc"
                                    maxLength={3}
                                    value={cardCvv}
                                    onChange={(e) =>
                                      setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 3))
                                    }
                                    placeholder="•••"
                                    className={`w-full bg-white dark:bg-[#161616] border border-charcoal/15 dark:border-white/15 rounded px-3 py-2.5 text-sm tabular-nums tracking-widest text-charcoal dark:text-off-white focus:outline-none ${focusBorderClass}`}
                                  />
                                </div>
                              </div>
                            </div>
                          </>
                        );
                      })()}

                      {/* Ecobank Pay Form */}
                      {paymentMethod === 'ecobank' && (
                        <>
                          <div className="flex items-center justify-between gap-3 pb-3 border-b border-charcoal/10 dark:border-white/10">
                            <div className="flex items-center gap-3">
                              <div className="h-8 px-2.5 rounded bg-white border border-charcoal/10 dark:border-white/20 flex items-center justify-center shadow-2xs shrink-0">
                                <img
                                  src="/payments/ecobank.png"
                                  alt="Ecobank"
                                  className="h-5 w-auto object-contain"
                                />
                              </div>
                              <div>
                                <div className="text-xs font-bold uppercase tracking-wider text-charcoal dark:text-off-white">
                                  Ecobank Pay
                                </div>
                                <div className="text-[10px] text-charcoal/55 dark:text-off-white/60">
                                  Compte Ecobank ou Ecobank Mobile / Xpress
                                </div>
                              </div>
                            </div>
                            <Lock size={14} className="text-charcoal/40 dark:text-off-white/45 shrink-0" />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1 rounded bg-charcoal/5 dark:bg-black/35 border border-charcoal/10 dark:border-white/10">
                            <button
                              type="button"
                              onClick={() => {
                                setEcobankMode('account');
                                setEcobankRef('');
                              }}
                              className={`py-2 px-2.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all ${
                                ecobankMode === 'account'
                                  ? 'bg-[#005A8C] text-white shadow-xs'
                                  : 'text-charcoal/65 dark:text-off-white/70 hover:text-charcoal dark:hover:text-white'
                              }`}
                            >
                              Compte bancaire Ecobank
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEcobankMode('xpress');
                                setEcobankRef(formatSenegalPhone(phone));
                              }}
                              className={`py-2 px-2.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all ${
                                ecobankMode === 'xpress'
                                  ? 'bg-[#005A8C] text-white shadow-xs'
                                  : 'text-charcoal/65 dark:text-off-white/70 hover:text-charcoal dark:hover:text-white'
                              }`}
                            >
                              Ecobank Mobile / Xpress
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div className="space-y-1.5">
                              <label
                                htmlFor="ecobank-ref"
                                className="block text-[10px] font-bold uppercase tracking-widest text-charcoal/70 dark:text-off-white/75"
                              >
                                {ecobankMode === 'xpress'
                                  ? 'Téléphone associé (+221) *'
                                  : 'Numéro de compte / IBAN *'}
                              </label>
                              <input
                                id="ecobank-ref"
                                type={ecobankMode === 'xpress' ? 'tel' : 'text'}
                                value={ecobankRef}
                                onChange={(e) =>
                                  setEcobankRef(
                                    ecobankMode === 'xpress'
                                      ? formatSenegalPhone(e.target.value)
                                      : e.target.value.toUpperCase()
                                  )
                                }
                                placeholder={
                                  ecobankMode === 'xpress'
                                    ? '+221 77 123 45 67'
                                    : 'SN08 0001 0000 1234 5678'
                                }
                                className="w-full bg-white dark:bg-[#161616] border border-charcoal/15 dark:border-white/15 rounded px-3 py-2.5 text-sm text-charcoal dark:text-off-white focus:outline-none focus:border-[#005A8C]"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label
                                htmlFor="ecobank-holder"
                                className="block text-[10px] font-bold uppercase tracking-widest text-charcoal/70 dark:text-off-white/75"
                              >
                                Nom du titulaire du compte *
                              </label>
                              <input
                                id="ecobank-holder"
                                type="text"
                                value={ecobankHolder}
                                onChange={(e) => setEcobankHolder(e.target.value)}
                                placeholder="Aminata Diallo"
                                className="w-full bg-white dark:bg-[#161616] border border-charcoal/15 dark:border-white/15 rounded px-3 py-2.5 text-sm text-charcoal dark:text-off-white focus:outline-none focus:border-[#005A8C]"
                              />
                            </div>
                          </div>
                        </>
                      )}

                      {/* Coris Bank Form */}
                      {paymentMethod === 'coris' && (
                        <>
                          <div className="flex items-center justify-between gap-3 pb-3 border-b border-charcoal/10 dark:border-white/10">
                            <div className="flex items-center gap-3">
                              <div className="h-8 px-2.5 rounded bg-white border border-charcoal/10 dark:border-white/20 flex items-center justify-center shadow-2xs shrink-0">
                                <img
                                  src="/payments/coris-bank.png"
                                  alt="Coris Bank"
                                  className="h-5 w-auto object-contain"
                                />
                              </div>
                              <div>
                                <div className="text-xs font-bold uppercase tracking-wider text-charcoal dark:text-off-white">
                                  Coris Bank / Coris Money
                                </div>
                                <div className="text-[10px] text-charcoal/55 dark:text-off-white/60">
                                  Compte bancaire Coris ou portefeuille Coris Money
                                </div>
                              </div>
                            </div>
                            <Lock size={14} className="text-charcoal/40 dark:text-off-white/45 shrink-0" />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div className="space-y-1.5">
                              <label
                                htmlFor="coris-ref"
                                className="block text-[10px] font-bold uppercase tracking-widest text-charcoal/70 dark:text-off-white/75"
                              >
                                N° compte Coris Bank ou Coris Money (+221) *
                              </label>
                              <input
                                id="coris-ref"
                                type="text"
                                value={corisRef}
                                onChange={(e) => setCorisRef(e.target.value)}
                                placeholder="+221 77 123 45 67 ou N° compte"
                                className="w-full bg-white dark:bg-[#161616] border border-charcoal/15 dark:border-white/15 rounded px-3 py-2.5 text-sm text-charcoal dark:text-off-white focus:outline-none focus:border-[#E30613]"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label
                                htmlFor="coris-holder"
                                className="block text-[10px] font-bold uppercase tracking-widest text-charcoal/70 dark:text-off-white/75"
                              >
                                Nom complet du titulaire *
                              </label>
                              <input
                                id="coris-holder"
                                type="text"
                                value={corisHolder}
                                onChange={(e) => setCorisHolder(e.target.value)}
                                placeholder="Aminata Diallo"
                                className="w-full bg-white dark:bg-[#161616] border border-charcoal/15 dark:border-white/15 rounded px-3 py-2.5 text-sm text-charcoal dark:text-off-white focus:outline-none focus:border-[#E30613]"
                              />
                            </div>
                          </div>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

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
                  <div className="flex justify-between items-center gap-3">
                    <span className="font-serif italic text-charcoal/60 dark:text-off-white/65">
                      Total à payer
                    </span>
                    <span className="text-2xl sm:text-3xl font-bold tabular-nums">{formatPrice(finalTotal)}</span>
                  </div>

                  {paymentMethod && !paymentValidation.isValid && (
                    <div className="flex items-center gap-2 px-3 py-2 rounded bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                      <AlertCircle size={14} className="shrink-0" />
                      <span>{paymentValidation.errorMessage}</span>
                    </div>
                  )}

                  <button
                    disabled={!paymentMethod || !paymentValidation.isValid || submitting}
                    onClick={handleConfirmPayment}
                    className="w-full bg-charcoal text-white dark:bg-gold dark:text-charcoal py-4 sm:py-5 font-bold tracking-[0.2em] sm:tracking-[0.3em] uppercase hover:bg-gold dark:hover:bg-off-white transition-all disabled:opacity-25 disabled:cursor-not-allowed flex items-center justify-center gap-3 text-xs sm:text-sm"
                  >
                    {submitting ? 'Validation en cours...' : 'Confirmer le paiement'}
                    <ShieldCheck size={20} />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 'success' && (
              <motion.div
                key="checkout-step-success"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="relative text-center py-8 overflow-hidden"
              >
                {/* Animated Gold Seal + Discreet Luxury Confetti */}
                <div className="relative w-28 h-28 mx-auto mb-8 flex items-center justify-center">
                  {LUXURY_CONFETTI.map((p, idx) => (
                    <motion.span
                      key={idx}
                      initial={{ opacity: 0, x: 0, y: 0, scale: 0.4, rotate: 0 }}
                      animate={{
                        opacity: [0, 1, 1, 0],
                        x: [0, p.x * 0.65, p.x],
                        y: [0, p.y * 0.85, p.y + 18],
                        scale: [0.4, 1.1, 0.75],
                        rotate: [0, p.r, p.r * 1.6],
                      }}
                      transition={{
                        duration: 1.35,
                        delay: p.delay,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      aria-hidden="true"
                      className={`absolute pointer-events-none rounded-[1px] ${p.size} ${p.color}`}
                    />
                  ))}

                  {/* Expanding Luxury Gold Ripples */}
                  <motion.span
                    initial={{ scale: 0.65, opacity: 0.75 }}
                    animate={{ scale: 1.75, opacity: 0 }}
                    transition={{ duration: 1.15, delay: 0.12, ease: 'easeOut' }}
                    aria-hidden="true"
                    className="absolute inset-2 rounded-full border border-[#D4AF37]/60 pointer-events-none"
                  />
                  <motion.span
                    initial={{ scale: 0.65, opacity: 0.5 }}
                    animate={{ scale: 2.05, opacity: 0 }}
                    transition={{ duration: 1.45, delay: 0.25, ease: 'easeOut' }}
                    aria-hidden="true"
                    className="absolute inset-2 rounded-full border border-[#D4AF37]/35 pointer-events-none"
                  />

                  {/* Gold Metallic Seal */}
                  <motion.div
                    initial={{ scale: 0.3, rotate: -18, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.05 }}
                    className="relative w-22 h-22 rounded-full bg-gradient-to-br from-[#F2D980] via-[#D4AF37] to-[#9E7816] shadow-[0_14px_34px_-8px_rgba(212,175,55,0.65)] ring-4 ring-[#D4AF37]/20 flex items-center justify-center"
                  >
                    <svg
                      viewBox="0 0 64 64"
                      className="w-11 h-11 text-white drop-shadow-xs"
                      fill="none"
                      aria-hidden="true"
                    >
                      <motion.path
                        d="M18 33.5 L28 43.5 L47 22.5"
                        stroke="currentColor"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{
                          pathLength: { duration: 0.55, delay: 0.24, ease: [0.22, 1, 0.36, 1] },
                          opacity: { duration: 0.15, delay: 0.22 },
                        }}
                      />
                    </svg>
                  </motion.div>
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.38 }}
                >
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/12 border border-[#D4AF37]/30 text-[#B08A1E] dark:text-[#E7C664] text-[10px] font-bold uppercase tracking-[0.25em] mb-4">
                    <ShieldCheck size={13} />
                    Paiement confirmé
                  </div>
                  <span className="text-[10px] tracking-[0.3em] uppercase text-gold font-bold block mb-2">
                    Référence {orderRef}
                  </span>
                  <h2 className="font-serif text-4xl mb-4 tracking-tight">
                    Merci pour votre commande !
                  </h2>
                  <p className="text-charcoal/65 dark:text-off-white/75 font-light mb-6 max-w-sm mx-auto">
                    Votre commande d’un montant de{' '}
                    <span className="font-semibold text-charcoal dark:text-off-white tabular-nums">
                      {formatPrice(finalTotal)}
                    </span>{' '}
                    a été enregistrée pour {customerName}. Vous recevrez un SMS de confirmation au{' '}
                    {phone}.
                  </p>
                  <button
                    onClick={onClose}
                    className="bg-charcoal text-white dark:bg-gold dark:text-charcoal px-10 py-4 text-xs font-bold tracking-widest uppercase hover:bg-gold dark:hover:bg-off-white transition-all flex items-center gap-3 mx-auto"
                  >
                    Continuer mes achats
                    <ArrowRight size={16} />
                  </button>
                </motion.div>
              </motion.div>
            )}
            </AnimatePresence>
          </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CheckoutModal;
