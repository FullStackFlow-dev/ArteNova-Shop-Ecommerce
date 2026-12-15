import { motion } from 'motion/react';
import { Truck, RotateCcw, ShieldCheck } from 'lucide-react';

const SERVICES = [
  {
    icon: Truck,
    title: 'Livraison Gratuite',
    description:
      'Profitez de la livraison offerte partout au Sénégal et à Dakar avec soin, suivi et rapidité.',
    tag: 'Dakar & Régions',
  },
  {
    icon: RotateCcw,
    title: 'Retours sous 30 jours',
    description:
      'Vous n’êtes pas satisfait ? Retournez vos articles dans les 30 jours suivant la réception pour un échange ou un remboursement complet.',
    tag: 'Sans frais cachés',
  },
  {
    icon: ShieldCheck,
    title: 'Garantie Satisfait ou Remboursé',
    description:
      'Nous garantissons l’authenticité et la qualité de chaque pièce. Paiement sécurisé Wave, Orange Money, Djamo, Wizall et cartes bancaires.',
    tag: 'Qualité Certifiée',
  },
];

const ServicesSection = () => {
  return (
    <section
      id="services"
      className="py-24 bg-off-white dark:bg-[#0F0F0F] transition-colors duration-200"
    >
      <div className="container mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-[10px] tracking-[0.5em] uppercase text-gold font-bold mb-4 block">
            Engagements ArtéNova
          </span>
          <h2 className="font-serif text-4xl md:text-5xl mb-4">Nos Services</h2>
          <div className="w-20 h-1 bg-gold/50 mx-auto" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {SERVICES.map((service, index) => {
            const Icon = service.icon;
            return (
              <motion.div
                key={service.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-white dark:bg-[#181818] border border-charcoal/10 dark:border-white/10 p-10 flex flex-col items-start hover:border-gold/60 transition-colors duration-300"
              >
                <div className="w-14 h-14 border border-charcoal/15 dark:border-white/15 flex items-center justify-center mb-8 text-gold bg-off-white dark:bg-[#111111]">
                  <Icon size={24} strokeWidth={1.5} />
                </div>
                <span className="text-[9px] font-bold uppercase tracking-[0.25em] text-charcoal/40 dark:text-off-white/55 mb-2">
                  {service.tag}
                </span>
                <h3 className="font-serif text-2xl mb-4 text-charcoal dark:text-off-white">
                  {service.title}
                </h3>
                <p className="text-sm text-charcoal/65 dark:text-off-white/70 font-light leading-relaxed">
                  {service.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ServicesSection;
