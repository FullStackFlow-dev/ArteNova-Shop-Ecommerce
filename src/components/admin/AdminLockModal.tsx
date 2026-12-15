import { useState, FormEvent } from 'react';
import { Lock, ShieldCheck, AlertCircle, X } from 'lucide-react';

interface AdminLockModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlock: () => void;
}

const EXPECTED_PASSCODE = (import.meta.env.VITE_ADMIN_PASSCODE || 'ARTENOVA-2026').trim();
const MAX_ATTEMPTS = 5;

const AdminLockModal = ({ isOpen, onClose, onUnlock }: AdminLockModalProps) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number>(0);

  if (!isOpen) return null;

  const isTemporarilyBlocked = Date.now() < lockedUntil;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (Date.now() < lockedUntil) {
      const remainingSec = Math.ceil((lockedUntil - Date.now()) / 1000);
      setError(`Trop de tentatives. Patientez ${remainingSec} secondes.`);
      return;
    }

    if (code.trim() === EXPECTED_PASSCODE) {
      setCode('');
      setError('');
      setAttempts(0);
      onUnlock();
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setCode('');

    if (nextAttempts >= MAX_ATTEMPTS) {
      setLockedUntil(Date.now() + 30_000);
      setAttempts(0);
      setError('Accès temporairement bloqué pendant 30 secondes.');
    } else {
      setError(`Code incorrect (${MAX_ATTEMPTS - nextAttempts} essai(s) restant(s)).`);
    }
  };

  return (
    <div className="fixed inset-0 z-[400] bg-neutral-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 max-w-sm w-full p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-neutral-900 dark:bg-neutral-800 text-[#D4AF37] flex items-center justify-center rounded-sm">
              <Lock size={18} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Accès Restreint — Vérification
              </h2>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Saisissez la clé de déverrouillage propriétaire
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setCode('');
              setError('');
              onClose();
            }}
            aria-label="Fermer"
            className="p-1.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 rounded"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-passcode-input"
              className="block text-[11px] font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
            >
              Code d’accès console
            </label>
            <input
              id="admin-passcode-input"
              type="password"
              autoFocus
              autoComplete="off"
              disabled={isTemporarilyBlocked}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="••••••••••••"
              className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2.5 text-sm tracking-widest focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3 py-2 rounded">
              <AlertCircle size={14} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setCode('');
                setError('');
                onClose();
              }}
              className="flex-1 py-2.5 px-3 border border-neutral-300 dark:border-neutral-700 rounded-md text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={!code.trim() || isTemporarilyBlocked}
              className="flex-1 py-2.5 px-3 bg-neutral-900 dark:bg-[#D4AF37] text-white dark:text-neutral-950 rounded-md text-xs font-medium hover:bg-neutral-800 dark:hover:bg-[#c49f2c] disabled:opacity-40 inline-flex items-center justify-center gap-1.5"
            >
              <ShieldCheck size={14} />
              Déverrouiller
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminLockModal;
