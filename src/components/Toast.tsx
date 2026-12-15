import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

const Toast = ({ message }: ToastProps) => {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key="toast-banner"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 40 }}
          className="fixed bottom-6 right-6 z-[400] bg-charcoal dark:bg-[#1E1E1E] text-off-white border border-gold/40 px-5 py-3.5 shadow-2xl flex items-center gap-3 max-w-sm"
        >
          <CheckCircle2 size={18} className="text-gold flex-shrink-0" />
          <span className="text-xs font-medium tracking-wide">{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Toast;
