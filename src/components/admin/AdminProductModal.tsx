import { useState, useEffect, useRef, ChangeEvent, FormEvent } from 'react';
import { X, Save, Image as ImageIcon, Upload, Trash2, AlertTriangle } from 'lucide-react';
import { Catalog, Product, ProductCategory, ProductStatus } from '../../types';
import { getCategoryAspectRatio, getProductImageObjectPosition } from '../../utils/shopUtils';
import {
  computeStockAlert,
  DEFAULT_LOW_STOCK_THRESHOLD,
  formatRemainingStockLabel,
  getProductLowStockThreshold,
} from '../../utils/stockUtils';

interface AdminProductModalProps {
  isOpen: boolean;
  product: Product | null;
  catalogs: Catalog[];
  onClose: () => void;
  onSave: (product: Omit<Product, 'createdAt' | 'updatedAt'>, isNew: boolean) => Promise<void>;
}

const DEFAULT_IMAGES: Record<ProductCategory, string> = {
  Vêtements: '/assets/aistudio/0027eb8c448f303cfafecfea7a424f5d_b05cd86e.jpg',
  Chaussures: '/assets/aistudio/0b0a6040377843c61ef66bd4b217cb20_30952381.jpg',
  Accessoires: '/assets/aistudio/1e36e7f32ffaaf7ad928e7134d1524fa_bf528b0a.jpg',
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
  const [lowStockThreshold, setLowStockThreshold] = useState(String(DEFAULT_LOW_STOCK_THRESHOLD));
  const [status, setStatus] = useState<ProductStatus>('active');
  const [isDeal, setIsDeal] = useState(false);
  const [rating, setRating] = useState('5');
  const [image, setImage] = useState('');
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [description, setDescription] = useState('');
  const [sizesInput, setSizesInput] = useState('');
  const [colorsInput, setColorsInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const readFileAsCompressedDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error(`Impossible de lire le fichier ${file.name}.`));
      reader.onload = () => {
        const rawDataUrl = String(reader.result || '');
        if (file.type === 'image/svg+xml' || file.size <= 120_000) {
          resolve(rawDataUrl);
          return;
        }
        const img = new window.Image();
        img.onload = () => {
          const maxDim = 1000;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const webpUrl = canvas.toDataURL('image/webp', 0.84);
          resolve(webpUrl.startsWith('data:image/webp') ? webpUrl : canvas.toDataURL('image/jpeg', 0.85));
        };
        img.onerror = () => resolve(rawDataUrl);
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });

  const handleImageFilesChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const imageFiles = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      setError('Veuillez sélectionner un fichier image valide (PNG, JPG, WebP, etc.).');
      e.target.value = '';
      return;
    }

    setUploadingImage(true);
    setError('');
    try {
      const encoded = await Promise.all(imageFiles.map(readFileAsCompressedDataUrl));
      setUploadedImages((prev) => {
        const merged = [...prev, ...encoded.filter((url) => !prev.includes(url))];
        return merged.slice(0, 8);
      });
      if (encoded[0]) {
        setImage(encoded[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement de l’image.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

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
      setLowStockThreshold(String(getProductLowStockThreshold(product)));
      setStatus(product.status ?? 'active');
      setIsDeal(Boolean(product.isDeal));
      setRating(String(product.rating ?? 5));
      setImage(product.image);
      setUploadedImages(
        product.images && product.images.length > 0
          ? product.images
          : product.image
          ? [product.image]
          : []
      );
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
      setLowStockThreshold(String(DEFAULT_LOW_STOCK_THRESHOLD));
      setStatus('active');
      setIsDeal(false);
      setRating('5');
      setImage(DEFAULT_IMAGES['Vêtements']);
      setUploadedImages([]);
      setDescription('');
      setSizesInput('S, M, L, XL');
      setColorsInput('Noir:#1A1A1A, Or:#D4AF37');
    }
    setUploadingImage(false);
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
      const mergedGallery = Array.from(
        new Set([image.trim(), ...uploadedImages].filter(Boolean))
      ).slice(0, 12);

      const safeStock = Math.max(0, Math.floor(Number(stock) || 0));
      const safeThreshold = Math.max(
        0,
        Math.floor(
          lowStockThreshold.trim() === ''
            ? DEFAULT_LOW_STOCK_THRESHOLD
            : Number(lowStockThreshold) || 0
        )
      );

      await onSave(
        {
          id: product?.id ?? `prod-${Date.now()}`,
          name: name.trim(),
          category,
          catalogId: catalogId || undefined,
          sku: sku.trim() || undefined,
          price: Math.max(0, Number(price) || 0),
          originalPrice: originalPrice ? Math.max(0, Number(originalPrice)) : undefined,
          stock: safeStock,
          lowStockThreshold: safeThreshold,
          stockAlert: computeStockAlert(safeStock, safeThreshold),
          status,
          isDeal,
          rating: Math.min(5, Math.max(0, Number(rating) || 5)),
          image: image.trim(),
          images: mergedGallery,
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
    <div className="fixed inset-0 z-[320] flex items-center justify-center bg-neutral-950/70 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 w-full max-w-3xl max-h-[92dvh] overflow-hidden flex flex-col shadow-xl text-neutral-900 dark:text-neutral-100">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-900/80">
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
            className="p-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 rounded-md transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-6 text-sm">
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

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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
                    Stock actuel *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                    Seuil d’alerte
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              {(() => {
                const numericStock = Math.max(0, Math.floor(Number(stock) || 0));
                const numericThreshold = Math.max(
                  0,
                  Math.floor(
                    lowStockThreshold.trim() === ''
                      ? DEFAULT_LOW_STOCK_THRESHOLD
                      : Number(lowStockThreshold) || 0
                  )
                );
                const alert = computeStockAlert(numericStock, numericThreshold);
                if (alert === 'out') {
                  return (
                    <div className="px-3 py-2 rounded-md border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                      <AlertTriangle size={14} className="shrink-0" />
                      <span>Rupture de stock — L’article apparaîtra en rupture dans la boutique.</span>
                    </div>
                  );
                }
                if (alert === 'low') {
                  return (
                    <div className="px-3 py-2 rounded-md border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
                      <AlertTriangle size={14} className="shrink-0" />
                      <span>
                        Seuil minimum (≤ {numericThreshold}) déclenché : affichage boutique «{' '}
                        {formatRemainingStockLabel(numericStock)} » et signalement dans Catalogues.
                      </span>
                    </div>
                  );
                }
                return null;
              })()}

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
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="product-image-url"
                    className="text-xs font-medium text-neutral-700 dark:text-neutral-300 whitespace-nowrap"
                  >
                    Image *
                  </label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-neutral-900 dark:text-[#D4AF37] hover:underline disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Upload size={12} />
                    {uploadingImage ? 'Importation...' : 'Télécharger une image'}
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageFilesChange}
                  className="hidden"
                  aria-label="Télécharger une ou plusieurs images"
                />

                <input
                  id="product-image-url"
                  type="text"
                  value={image.startsWith('data:image/') ? '' : image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder={
                    image.startsWith('data:image/')
                      ? 'Image locale importée (ou collez une URL)'
                      : 'https://... ou cliquez « Télécharger une image »'
                  }
                  className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-xs focus:outline-none focus:border-neutral-900 dark:focus:border-[#D4AF37] mb-2"
                />

                <div
                  className={`${getCategoryAspectRatio(category)} max-h-64 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-md overflow-hidden flex items-center justify-center relative group`}
                >
                  {image ? (
                    <img
                      src={image}
                      alt={name || 'Aperçu'}
                      className={`w-full h-full object-cover ${getProductImageObjectPosition(category)}`}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex flex-col items-center gap-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-[#D4AF37] transition-colors"
                    >
                      <ImageIcon size={24} />
                      <span className="text-[11px]">Aperçu indisponible</span>
                    </button>
                  )}
                </div>

                {uploadedImages.length > 0 && (
                  <div className="mt-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
                      <span>
                        {uploadedImages.length} image{uploadedImages.length > 1 ? 's' : ''} importée
                        {uploadedImages.length > 1 ? 's' : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[11px] font-medium text-neutral-800 dark:text-[#D4AF37] hover:underline"
                      >
                        + Ajouter
                      </button>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {uploadedImages.map((imgUrl, idx) => {
                        const isPrimary = image === imgUrl;
                        return (
                          <div
                            key={`${idx}-${imgUrl.slice(0, 32)}`}
                            className={`relative aspect-square rounded overflow-hidden border-2 cursor-pointer ${
                              isPrimary
                                ? 'border-neutral-900 dark:border-[#D4AF37]'
                                : 'border-neutral-200 dark:border-neutral-700 opacity-75 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={imgUrl}
                              alt={`Aperçu ${idx + 1}`}
                              onClick={() => setImage(imgUrl)}
                              className={`w-full h-full object-cover ${getProductImageObjectPosition(category)}`}
                            />
                            <button
                              type="button"
                              aria-label="Retirer cette image"
                              onClick={() => {
                                setUploadedImages((prev) => {
                                  const next = prev.filter((_, i) => i !== idx);
                                  if (isPrimary) {
                                    setImage(next[0] ?? DEFAULT_IMAGES[category]);
                                  }
                                  return next;
                                });
                              }}
                              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                            >
                              <Trash2 size={9} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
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
