import { useState, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Phone, Mail, MapPin, Clock, Send } from 'lucide-react';
import { STORE_INFO } from '../constants';
import { validateEmail } from '../utils/shopUtils';

export type InfoModalType =
  | 'shipping'
  | 'sizes'
  | 'contact'
  | 'faq'
  | 'store'
  | 'tracking'
  | 'legal'
  | null;

interface InfoModalProps {
  type: InfoModalType;
  onClose: () => void;
  onNotify: (message: string) => void;
}

const InfoModal = ({ type, onClose, onNotify }: InfoModalProps) => {
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [trackingStatus, setTrackingStatus] = useState<string | null>(null);

  const titles: Record<Exclude<InfoModalType, null>, string> = {
    shipping: 'Livraison & Retours',
    sizes: 'Guide des Tailles',
    contact: 'Contactez ArtéNova Shop',
    faq: 'Foire Aux Questions',
    store: 'Boutique Dakar',
    tracking: 'Suivi de Commande',
    legal: 'Mentions Légales',
  };

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validateEmail(contactEmail) || !contactMessage.trim()) {
      onNotify('Veuillez saisir un email valide et un message.');
      return;
    }
    onNotify('Votre message a bien été envoyé à notre équipe de Dakar.');
    setContactEmail('');
    setContactMessage('');
    onClose();
  };

  const handleTrackingSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim()) return;
    setTrackingStatus(
      `Commande ${orderNumber.toUpperCase()} : En cours de préparation à notre atelier de Dakar (livraison estimée sous 24-48h).`
    );
  };

  return (
    <AnimatePresence>
      {type && (
        <div
          key={`info-modal-${type}`}
          className="fixed inset-0 z-[260] flex items-center justify-center p-3 sm:p-6"
        >
          <motion.div
            key="info-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-charcoal/70 dark:bg-black/80 backdrop-blur-sm"
          />
          <motion.div
            key="info-modal-content"
            initial={{ opacity: 0, scale: 0.95, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 18 }}
            className="relative z-[261] w-full max-w-xl max-h-[88dvh] bg-off-white dark:bg-[#161616] text-charcoal dark:text-off-white border border-transparent dark:border-white/10 shadow-2xl overflow-y-auto"
          >
        <div className="p-4 sm:p-6 bg-white dark:bg-[#1C1C1C] border-b border-charcoal/10 dark:border-white/10 flex justify-between items-center sticky top-0">
          <h3 className="font-serif text-xl sm:text-2xl pr-2">{titles[type]}</h3>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 hover:bg-charcoal/5 dark:hover:bg-white/10 rounded-full transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 sm:p-8 text-sm text-charcoal/75 dark:text-off-white/80 font-light leading-relaxed space-y-4">
          {type === 'shipping' && (
            <>
              <p>
                <strong className="text-charcoal dark:text-off-white font-semibold">Livraison gratuite</strong> partout à
                Dakar (24h) et dans toutes les régions du Sénégal (48h à 72h).
              </p>
              <p>
                <strong className="text-charcoal dark:text-off-white font-semibold">Retours sous 30 jours :</strong>{' '}
                Chaque article non porté dans son emballage d’origine peut être échangé ou remboursé
                intégralement sous 30 jours.
              </p>
            </>
          )}

          {type === 'sizes' && (
            <div className="space-y-3">
              <p>
                <strong className="text-charcoal dark:text-off-white font-semibold">Vêtements :</strong> XS (34-36) · S
                (36-38) · M (38-40) · L (42-44) · XL (46).
              </p>
              <p>
                <strong className="text-charcoal dark:text-off-white font-semibold">Chaussures :</strong> Pointures
                européennes du 36 au 45. En cas de doute entre deux pointures, choisissez la plus
                grande.
              </p>
            </div>
          )}

          {type === 'contact' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-[#1E1E1E] p-4 border border-charcoal/10 dark:border-white/10 space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <Phone size={14} className="text-gold" />
                  <span>{STORE_INFO.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail size={14} className="text-gold" />
                  <span>{STORE_INFO.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock size={14} className="text-gold" />
                  <span>{STORE_INFO.hours}</span>
                </div>
              </div>
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Votre adresse email"
                  className="w-full bg-white dark:bg-[#1E1E1E] border border-charcoal/10 dark:border-white/15 text-charcoal dark:text-off-white p-3 text-sm focus:outline-none focus:border-gold"
                />
                <textarea
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  rows={4}
                  placeholder="Comment pouvons-nous vous aider ?"
                  className="w-full bg-white dark:bg-[#1E1E1E] border border-charcoal/10 dark:border-white/15 text-charcoal dark:text-off-white p-3 text-sm focus:outline-none focus:border-gold"
                />
                <button
                  type="submit"
                  className="w-full bg-charcoal text-white dark:bg-gold dark:text-charcoal py-3.5 text-xs font-bold tracking-[0.2em] uppercase hover:bg-gold dark:hover:bg-off-white transition-colors flex items-center justify-center gap-2"
                >
                  <Send size={14} />
                  Envoyer le message
                </button>
              </form>
            </div>
          )}

          {type === 'faq' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-charcoal dark:text-off-white mb-1">
                  Quels moyens de paiement acceptez-vous ?
                </h4>
                <p>Wave, Orange Money, Wizall, Djamo, Visa, Mastercard, Ecobank Pay et Coris Bank.</p>
              </div>
              <div>
                <h4 className="font-semibold text-charcoal dark:text-off-white mb-1">
                  Livrez-vous hors de Dakar ?
                </h4>
                <p>Oui, nous livrons dans toutes les régions du Sénégal (Saint-Louis, Thiès, Ziguinchor, Touba, Mbour...).</p>
              </div>
              <div>
                <h4 className="font-semibold text-charcoal dark:text-off-white mb-1">
                  Comment fonctionne la garantie ?
                </h4>
                <p>Tous nos articles bénéficient de la garantie Satisfait ou Remboursé sous 30 jours.</p>
              </div>
            </div>
          )}

          {type === 'store' && (
            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <MapPin size={16} className="text-gold mt-0.5 flex-shrink-0" />
                <p>
                  <strong className="text-charcoal dark:text-off-white font-semibold">Showroom ArtéNova :</strong>{' '}
                  Plateau / Almadies, Dakar, Sénégal.
                </p>
              </div>
              <p>Ouvert du Lundi au Samedi de 9h00 à 00h00.</p>
              <p>Téléphone : {STORE_INFO.phone}</p>
            </div>
          )}

          {type === 'tracking' && (
            <form onSubmit={handleTrackingSubmit} className="space-y-4">
              <p>Entrez votre référence de commande (ex : AN-2026-4812) pour suivre son statut.</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="AN-2026-XXXX"
                  className="flex-grow bg-white dark:bg-[#1E1E1E] border border-charcoal/10 dark:border-white/15 text-charcoal dark:text-off-white p-3 text-sm focus:outline-none focus:border-gold"
                />
                <button
                  type="submit"
                  className="bg-charcoal text-white dark:bg-gold dark:text-charcoal px-6 py-3 sm:py-0 text-xs font-bold uppercase tracking-widest hover:bg-gold dark:hover:bg-off-white transition-colors shrink-0"
                >
                  Vérifier
                </button>
              </div>
              {trackingStatus && (
                <div className="p-4 bg-white dark:bg-[#1E1E1E] border border-gold/40 text-charcoal dark:text-off-white text-xs">
                  {trackingStatus}
                </div>
              )}
            </form>
          )}

          {type === 'legal' && (
            <div className="space-y-3">
              <p>
                <strong className="text-charcoal dark:text-off-white font-semibold">Éditeur :</strong> ArtéNova Shop —
                Dakar, Sénégal.
              </p>
              <p>Contact : {STORE_INFO.email} · {STORE_INFO.phone}</p>
              <p>Licence MIT — Projet open-source ArtéNova Shop.</p>
            </div>
          )}
          </div>
        </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default InfoModal;
