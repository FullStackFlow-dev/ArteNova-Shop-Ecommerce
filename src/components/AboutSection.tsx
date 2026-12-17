import { motion } from 'motion/react';
import { ArrowRight, Sparkles } from 'lucide-react';

interface AboutSectionProps {
  onExploreProducts: () => void;
}

const AboutSection = ({ onExploreProducts }: AboutSectionProps) => {
  return (
    <section
      id="about"
      className="py-16 sm:py-20 lg:py-24 bg-white dark:bg-[#141414] border-y border-charcoal/10 dark:border-white/10 transition-colors duration-200"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 xl:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="lg:col-span-5 relative"
          >
            <div className="aspect-[4/5] max-w-md mx-auto lg:max-w-none overflow-hidden bg-off-white dark:bg-[#1E1E1E] relative">
              <img
                src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?q=80&w=1200&auto=format&fit=crop"
                alt="Atelier et savoir-faire ArtéNova Shop"
                className="w-full h-full object-cover object-top"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal/40 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 bg-white/95 dark:bg-[#161616]/95 backdrop-blur-sm p-4 sm:p-5 border border-charcoal/10 dark:border-white/15">
                <span className="text-[9px] tracking-[0.3em] uppercase text-gold font-bold block mb-1">
                  Dakar, Sénégal
                </span>
                <p className="font-serif text-base sm:text-lg italic text-charcoal dark:text-off-white">
                  « Valoriser la culture africaine et l’excellence du fait-main. »
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="lg:col-span-7"
          >
            <span className="text-[10px] tracking-[0.5em] uppercase text-gold font-bold mb-4 flex items-center gap-2">
              <Sparkles size={13} />
              Notre Histoire
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl mb-5 sm:mb-6 leading-tight">
              À propos d’ArtéNova Shop
            </h2>
            <p className="font-serif text-lg sm:text-xl italic text-charcoal/80 dark:text-off-white/85 mb-6">
              Une boutique dédiée aux créations de mode uniques et de qualité supérieure.
            </p>
            <div className="space-y-4 sm:space-y-5 text-charcoal/70 dark:text-off-white/75 font-light leading-relaxed mb-8 sm:mb-10 max-w-2xl text-sm sm:text-base">
              <p>
                ArtéNova Shop est votre destination privilégiée pour découvrir des créations de mode
                uniques et de haute qualité. Fondée sur la passion du style et du savoir-faire
                authentique, notre boutique propose une sélection soigneusement choisie d’articles
                créés par des artisans talentueux.
              </p>
              <p>
                Chaque pièce que nous proposons raconte une histoire et reflète l’engagement de nos
                créateurs envers l’excellence. Nous croyons en la valeur du fait-main, à l’importance
                de soutenir les créateurs locaux et au rayonnement contemporain de la culture
                africaine.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-6 py-5 sm:py-6 border-y border-charcoal/10 dark:border-white/10 mb-8 sm:mb-10 max-w-xl">
              <div>
                <div className="font-serif text-xl sm:text-3xl font-semibold text-charcoal dark:text-off-white tabular-nums">
                  100%
                </div>
                <div className="text-[9px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest text-charcoal/50 dark:text-off-white/55 font-bold mt-1">
                  Sélection Exigeante
                </div>
              </div>
              <div>
                <div className="font-serif text-xl sm:text-3xl font-semibold text-charcoal dark:text-off-white tabular-nums">
                  30 Jours
                </div>
                <div className="text-[9px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest text-charcoal/50 dark:text-off-white/55 font-bold mt-1">
                  Retours Gratuits
                </div>
              </div>
              <div>
                <div className="font-serif text-xl sm:text-3xl font-semibold text-charcoal dark:text-off-white tabular-nums">
                  24/48h
                </div>
                <div className="text-[9px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest text-charcoal/50 dark:text-off-white/55 font-bold mt-1">
                  Expédition Dakar
                </div>
              </div>
            </div>

            <button
              onClick={onExploreProducts}
              className="bg-charcoal text-off-white dark:bg-off-white dark:text-charcoal px-8 sm:px-10 py-4 text-xs font-bold tracking-[0.2em] uppercase hover:bg-gold hover:text-white dark:hover:bg-gold dark:hover:text-charcoal transition-all duration-300 inline-flex items-center gap-3 group"
            >
              Découvrir nos créations
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
