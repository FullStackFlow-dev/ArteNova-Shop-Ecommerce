import { useState, useEffect, FormEvent } from 'react';
import { X, Save, Image as ImageIcon } from 'lucide-react';
import { Catalog, Product, ProductCategory, ProductStatus } from '../../types';

interface AdminProductModalProps {
  isOpen: boolean;
  product: Product | null;
  catalogs: Catalog[];
  onClose: () => void;
  onSave: (product: Omit<Product, 'createdAt' | 'updatedAt'>, isNew: boolean) => Promise<void>;
}

const DEFAULT_IMAGES: Record<ProductCategory, string> = {
  Vêtements:
    'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=1000&auto=format&fit=crop',
  Chaussures:
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=1000&auto=format&fit=crop',
  Accessoires:
    'https://images.unsplash.com/photo-1594223274512-ad4803739b7c?q=80&w=1000&auto=format&fit=crop',
};

const AdminProductModal = ({
  isOpen,
  product,
  catalogs,
  onClose,
  onSave,
}: AdminProductModalProps) => {
  const isNew = !product;

  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Vêtements');
  const [catalogId, setCatalogId] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('50000');
  const [originalPrice, setOriginalPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [status, setStatus] = useState<ProductStatus>('active');
  const [isDeal, setIsDeal] = useState(false);
  const [rating, setRating] = useState('5');
  const [image, setImage] = useState('');
  const [description, setDescription] = useState('');
  const [sizesInput, setSizesInput] = useState('');
  const [colorsInput, setColorsInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (product) {
      setName(product.name);
      setCategory(product.category);
      setCatalogId(product.catalogId ?? '');
      setSku(product.sku ?? '');
      setPrice(String(product.price));
      setOriginalPrice(product.originalPrice ? String(product.originalPrice) : '');
      setStock(String(product.stock ?? 10));
      setStatus(product.status ?? 'active');
      setIsDeal(Boolean(product.isDeal));
      setRating(String(product.rating ?? 5));
      setImage(product.image);
      setDescription(product.description);
      setSizesInput(product.sizes ? product.sizes.join(', ') : '');
      setColorsInput(
        product.colors ? product.colors.map((c) => `${c.name}:${c.hex}`).join(', ') : ''
      );
    } else {
      setName('');
      setCategory('Vêtements');
      setCatalogId(catalogs[0]?.id ?? '');
      setSku(`AN-${Date.now().toString().slice(-5)}`);
      setPrice('65000');
      setOriginalPrice('');
      setStock('15');
      setStatus('active');
      setIsDeal(false);
      setRating('5');
      setImage(DEFAULT_IMAGES['Vêtements']);
      setDescription('');
      setSizesInput('S, M, L, XL');
      setColorsInput('Noir:#1A1A1A, Or:#D4AF37');
    }
    setError('');
  }, [isOpen, product, catalogs]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim() || !image.trim()) {
      setError('Veuillez renseigner le nom, la description et une URL d’image.');
      return;
    }

    const parsedSizes = sizesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 15);

    const parsedColors = colorsInput
      .split(',')
      .map((entry) => {
        const [colorName, hex] = entry.split(':').map((s) => s.trim());
        if (!colorName) return null;
        return {
          name: colorName,
          hex: hex && /^#[0-9A-Fa-f]{3,6}$/.test(hex) ? hex : '#1A1A1A',
        };
      })
      .filter((c): c is { name: string; hex: string } => c !== null)
      .slice(0, 15);

    setSaving(true);
    setError('');
    try {
      await onSave(
        {
          id: product?.id ?? `prod-${Date.now()}`,
          name: name.trim(),
          category,
          catalogId: catalogId || undefined,
          sku: sku.trim() || undefined,
          price: Math.max(0, Number(price) || 0),
          originalPrice: originalPrice ? Math.max(0, Number(originalPrice)) : undefined,
          stock: Math.max(0, Math.floor(Number(stock) || 0)),
          status,
          isDeal,
          rating: Math.min(5, Math.max(0, Number(rating) || 5)),
          image: image.trim(),
          description: description.trim(),
          sizes: parsedSizes.length > 0 ? parsedSizes : undefined,
          colors: parsedColors.length > 0 ? parsedColors : undefined,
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
    <div className="fixed inset-0 z-[320] flex items-center justify-center bg-neutral-950/70 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 w-full max-w-3xl max-h-[92vh] overflow-hidden flex flex-col shadow-xl text-neutral-900 dark:text-neutral-100">
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-900/80">
          <div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              {isNew ? 'Ajouter un produit' : `Modifier : ${product.name}`}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Fiche produit complète synchronisée avec la boutique ArtéNova
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 rounded-md transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 text-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Main Column */}
            <div className="md:col-span-2 space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Titre du produit *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex : Veste Dakar en Lin"
                  className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Description *
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Matières, coupe, savoir-faire..."
                  className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Prix (FCFA) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Prix barré (FCFA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    placeholder="Optionnel"
                    className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Quantité en stock *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Tailles / Pointures (séparées par virgule)
                  </label>
                  <input
                    type="text"
                    value={sizesInput}
                    onChange={(e) => setSizesInput(e.target.value)}
                    placeholder="S, M, L ou 39, 40, 41"
                    className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Couleurs (Nom:#Hex)
                  </label>
                  <input
                    type="text"
                    value={colorsInput}
                    onChange={(e) => setColorsInput(e.target.value)}
                    placeholder="Noir:#1A1A1A, Or:#D4AF37"
                    className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                  />
                </div>
              </div>
            </div>

            {/* Sidebar Column */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Statut de publication
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProductStatus)}
                  className="w-full border border-neutral-300 dark:border-neutral-700 rounded-md px-3 py-2 text-sm bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                >
                  <option value="active">Actif (visible en boutique)</option>
                  <option value="draft">Brouillon (masqué)</option>
                  <option value="deleted">Supprimé (corbeille)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Catégorie
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    const nextCat = e.target.value as ProductCategory;
                    setCategory(nextCat);
                    if (isNew && Object.values(DEFAULT_IMAGES).includes(image)) {
                      setImage(DEFAULT_IMAGES[nextCat]);
                    }
                  }}
                  className="w-full border border-neutral-300 dark:border-neutral-700 rounded-md px-3 py-2 text-sm bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                >
                  <option value="Vêtements">Vêtements</option>
                  <option value="Chaussures">Chaussures</option>
                  <option value="Accessoires">Accessoires</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Catalogue / Collection
                </label>
                <select
                  value={catalogId}
                  onChange={(e) => setCatalogId(e.target.value)}
                  className="w-full border border-neutral-300 dark:border-neutral-700 rounded-md px-3 py-2 text-sm bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                >
                  <option value="">Aucun catalogue</option>
                  {catalogs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    SKU
                  </label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-xs font-mono focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Note (1-5)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDeal}
                  onChange={(e) => setIsDeal(e.target.checked)}
                  className="w-4 h-4 accent-neutral-900 dark:accent-[#D4AF37]"
                />
                <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  Afficher dans « Offres de la semaine »
                </span>
              </label>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  URL de l’image *
                </label>
                <input
                  type="url"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-xs focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37] mb-2"
                />
                <div className="aspect-[4/3] bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-md overflow-hidden flex items-center justify-center">
                  {image ? (
                    <img
                      src={image}
                      alt={name || 'Aperçu'}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <ImageIcon size={24} className="text-neutral-400" />
                  )}
                </div>
              </div>
            </div>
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
              className="px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-700 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-medium text-white dark:text-neutral-950 bg-neutral-900 dark:bg-[#D4AF37] rounded-md hover:bg-neutral-800 dark:hover:bg-[#c49f2c] transition-colors inline-flex items-center gap-2 disabled:opacity-50"
            >
              <Save size={14} />
              {saving ? 'Enregistrement...' : isNew ? 'Créer le produit' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminProductModal;
