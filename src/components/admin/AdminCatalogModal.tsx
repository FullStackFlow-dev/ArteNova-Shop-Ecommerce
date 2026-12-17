import { useState, useEffect, FormEvent } from 'react';
import { X, Save } from 'lucide-react';
import { Catalog } from '../../types';
import { slugify } from '../../services/storeService';

interface AdminCatalogModalProps {
  isOpen: boolean;
  catalog: Catalog | null;
  onClose: () => void;
  onSave: (catalog: Omit<Catalog, 'createdAt' | 'updatedAt'>, isNew: boolean) => Promise<void>;
}

const AdminCatalogModal = ({ isOpen, catalog, onClose, onSave }: AdminCatalogModalProps) => {
  const isNew = !catalog;
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'active' | 'draft'>('active');
  const [featured, setFeatured] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (catalog) {
      setName(catalog.name);
      setSlug(catalog.slug);
      setDescription(catalog.description ?? '');
      setStatus(catalog.status);
      setFeatured(Boolean(catalog.featured));
    } else {
      setName('');
      setSlug('');
      setDescription('');
      setStatus('active');
      setFeatured(false);
    }
    setError('');
  }, [isOpen, catalog]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Veuillez saisir un nom de catalogue.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave(
        {
          id: catalog?.id ?? `cat-${Date.now()}`,
          name: name.trim(),
          slug: slugify(slug || name),
          description: description.trim(),
          status,
          featured,
        },
        isNew
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[320] flex items-center justify-center bg-neutral-950/70 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 w-full max-w-lg max-h-[92dvh] overflow-hidden flex flex-col shadow-xl text-neutral-900 dark:text-neutral-100">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-900/80">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 pr-2">
            {isNew ? 'Nouveau catalogue' : `Modifier : ${catalog.name}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 rounded-md shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-4 text-sm">
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Nom du catalogue *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (isNew) setSlug(slugify(e.target.value));
              }}
              placeholder="Ex : Collection Tabaski 2026"
              className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Identifiant URL (slug)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              placeholder="collection-tabaski-2026"
              className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-xs font-mono focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Présentation de cette collection..."
              className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Statut
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'active' | 'draft')}
                className="w-full border border-neutral-300 dark:border-neutral-700 rounded-md px-3 py-2 text-sm bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
              >
                <option value="active">Actif</option>
                <option value="draft">Brouillon</option>
              </select>
            </div>
            <label className="flex items-center gap-2.5 sm:pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4 accent-neutral-900 dark:accent-[#D4AF37]"
              />
              <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                Mettre en avant
              </span>
            </label>
          </div>

          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs rounded-md">
              {error}
            </div>
          )}

          <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-700 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-medium text-white dark:text-neutral-950 bg-neutral-900 dark:bg-[#D4AF37] rounded-md hover:bg-neutral-800 dark:hover:bg-[#c49f2c] inline-flex items-center gap-2 disabled:opacity-50"
            >
              <Save size={14} />
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminCatalogModal;
