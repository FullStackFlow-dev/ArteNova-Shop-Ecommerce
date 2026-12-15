import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BlogPost } from '../types';
import { ArrowRight, MessageSquare, X } from 'lucide-react';

interface BlogSectionProps {
  posts: BlogPost[];
}

const BlogSection = ({ posts }: BlogSectionProps) => {
  const [showAll, setShowAll] = useState(false);
  const [activePost, setActivePost] = useState<BlogPost | null>(null);

  const visiblePosts = showAll ? posts : posts.slice(0, 3);

  return (
    <section
      id="blog"
      className="py-24 bg-white dark:bg-[#141414] border-t border-transparent dark:border-white/10 transition-colors duration-200"
    >
      <div className="container mx-auto px-6">
        <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-6 mb-16">
          <div>
            <span className="text-[10px] tracking-[0.5em] uppercase text-gold font-bold mb-4 block">
              Notre Univers
            </span>
            <h2 className="font-serif text-4xl md:text-5xl mb-4">Le Blog ArtéNova</h2>
            <div className="w-20 h-1 bg-gold/50" />
          </div>
          {posts.length > 3 && (
            <button
              onClick={() => setShowAll((prev) => !prev)}
              className="text-[10px] font-bold tracking-[0.2em] uppercase hover:text-gold transition-colors flex items-center gap-2 group border-b border-charcoal/10 dark:border-white/15 pb-1 self-start sm:self-auto"
            >
              {showAll ? 'Réduire les articles' : `Voir tous les articles (${posts.length})`}
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {visiblePosts.map((post, index) => (
            <motion.article
              key={post.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08 }}
              onClick={() => setActivePost(post)}
              className="group cursor-pointer flex flex-col"
            >
              <div className="aspect-[16/10] overflow-hidden mb-6 relative bg-off-white dark:bg-[#1E1E1E]">
                <img
                  src={post.image}
                  alt={post.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-4 left-4 bg-white dark:bg-[#181818] text-charcoal dark:text-off-white px-3 py-1 text-[9px] font-bold tracking-[0.2em] uppercase">
                  {post.category}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[10px] uppercase font-bold tracking-widest text-charcoal/45 dark:text-off-white/55 mb-3">
                <span>{post.date}</span>
                <span className="w-1 h-1 rounded-full bg-gold" />
                <span>Par {post.author}</span>
                {typeof post.commentsCount === 'number' && (
                  <>
                    <span className="w-1 h-1 rounded-full bg-gold" />
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare size={11} />
                      {post.commentsCount}
                    </span>
                  </>
                )}
              </div>

              <h3 className="font-serif text-2xl mb-4 group-hover:text-gold transition-colors leading-tight">
                {post.title}
              </h3>
              <p className="text-charcoal/60 dark:text-off-white/70 text-sm font-light leading-relaxed mb-6 line-clamp-2 flex-grow">
                {post.excerpt}
              </p>
              <span className="text-xs font-bold tracking-widest uppercase border-b border-charcoal/20 dark:border-white/25 pb-1 group-hover:border-gold group-hover:text-gold transition-all self-start">
                Lire la suite
              </span>
            </motion.article>
          ))}
        </div>
      </div>

      {/* Blog Article Reader Modal */}
      <AnimatePresence>
        {activePost && (
          <div key={`blog-modal-${activePost.id}`}>
            <motion.div
              key="blog-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActivePost(null)}
              className="fixed inset-0 bg-charcoal/70 dark:bg-black/80 backdrop-blur-sm z-[250]"
            />
            <motion.div
              key="blog-panel"
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.96 }}
              className="fixed inset-0 m-auto w-[95vw] max-w-3xl h-fit max-h-[88vh] bg-off-white dark:bg-[#161616] text-charcoal dark:text-off-white border border-transparent dark:border-white/10 z-[251] shadow-2xl overflow-y-auto"
            >
              <div className="relative h-64 sm:h-80 overflow-hidden">
                <img
                  src={activePost.image}
                  alt={activePost.title}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <button
                  onClick={() => setActivePost(null)}
                  aria-label="Fermer l'article"
                  className="absolute top-4 right-4 p-2.5 bg-white dark:bg-[#1E1E1E] text-charcoal dark:text-off-white rounded-full shadow-lg hover:bg-gold hover:text-white dark:hover:bg-gold dark:hover:text-charcoal transition-colors"
                >
                  <X size={18} />
                </button>
                <span className="absolute bottom-4 left-6 bg-white dark:bg-[#181818] text-charcoal dark:text-off-white px-3 py-1 text-[10px] font-bold tracking-[0.2em] uppercase">
                  {activePost.category}
                </span>
              </div>

              <div className="p-8 sm:p-12">
                <div className="flex flex-wrap items-center gap-3 text-[10px] uppercase font-bold tracking-widest text-charcoal/45 dark:text-off-white/55 mb-4">
                  <span>{activePost.date}</span>
                  <span className="w-1 h-1 rounded-full bg-gold" />
                  <span>Par {activePost.author}</span>
                  {typeof activePost.commentsCount === 'number' && (
                    <>
                      <span className="w-1 h-1 rounded-full bg-gold" />
                      <span>{activePost.commentsCount} Commentaires</span>
                    </>
                  )}
                </div>

                <h3 className="font-serif text-3xl sm:text-4xl mb-6 leading-tight">
                  {activePost.title}
                </h3>

                <div className="space-y-5 text-charcoal/75 dark:text-off-white/80 font-light leading-relaxed text-base">
                  {(activePost.content ?? [activePost.excerpt]).map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default BlogSection;
