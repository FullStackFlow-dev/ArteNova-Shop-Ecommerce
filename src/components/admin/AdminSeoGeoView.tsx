import { useEffect, useMemo, useState, FormEvent } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Globe,
  Plus,
  Trash2,
  Sparkles,
  Search,
  MapPin,
  Save,
} from 'lucide-react';
import { AdminOrder, GeoDeliveryZone, GeoFaqItem, SeoGeoConfig } from '../../types';
import { formatPrice } from '../../utils/shopUtils';
import { DEFAULT_SEO_GEO_CONFIG } from '../../services/storeService';

interface AdminSeoGeoViewProps {
  config: SeoGeoConfig;
  orders: AdminOrder[];
  onSaveConfig: (config: Omit<SeoGeoConfig, 'updatedAt'>) => Promise<void>;
}

const AdminSeoGeoView = ({ config, orders, onSaveConfig }: AdminSeoGeoViewProps) => {
  const [form, setForm] = useState<SeoGeoConfig>(config);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(config);
  }, [config]);

  const titleLen = form.siteTitle.trim().length;
  const descLen = form.metaDescription.trim().length;

  const readinessChecks = useMemo(() => {
    const checks = [
      {
        label: 'Titre SEO optimal (30–65 caractères)',
        passed: titleLen >= 30 && titleLen <= 65,
      },
      {
        label: 'Meta description optimale (110–160 caractères)',
        passed: descLen >= 110 && descLen <= 160,
      },
      {
        label: 'URL canonique & image OpenGraph définies',
        passed: Boolean(form.canonicalUrl?.trim()) && Boolean(form.ogImage?.trim()),
      },
      {
        label: 'Résumé de marque GEO (IA / moteurs génératifs) ≥ 80 car.',
        passed: (form.geoBrandSummary?.trim().length ?? 0) >= 80,
      },
      {
        label: 'FAQ structurée JSON-LD (≥ 3 questions/réponses)',
        passed:
          (form.geoFaq ?? []).filter((f) => f.question.trim() && f.answer.trim()).length >= 3,
      },
      {
        label: 'Zones de livraison GEO actives (≥ 3 zones)',
        passed: form.geoZones.filter((z) => z.active).length >= 3,
      },
    ];
    const score = Math.round(
      (checks.filter((c) => c.passed).length / checks.length) * 100
    );
    return { checks, score };
  }, [titleLen, descLen, form]);

  const zoneOrdersStats = useMemo(() => {
    const map = new Map<string, { orders: number; revenue: number }>();
    orders
      .filter((o) => o.status !== 'cancelled')
      .forEach((o) => {
        const key = o.geoZone || 'Non spécifiée';
        const cur = map.get(key) || { orders: 0, revenue: 0 };
        cur.orders += 1;
        cur.revenue += o.totalAmount;
        map.set(key, cur);
      });
    return map;
  }, [orders]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveConfig({
        id: form.id || 'default',
        siteTitle: form.siteTitle,
        metaDescription: form.metaDescription,
        keywords: form.keywords,
        canonicalUrl: form.canonicalUrl,
        ogImage: form.ogImage,
        geoBrandSummary: form.geoBrandSummary,
        geoFaq: form.geoFaq,
        geoZones: form.geoZones,
      });
    } finally {
      setSaving(false);
    }
  };

  const addFaqItem = () => {
    const nextFaq: GeoFaqItem[] = [
      ...(form.geoFaq ?? []),
      { question: '', answer: '' },
    ];
    setForm((prev) => ({ ...prev, geoFaq: nextFaq.slice(0, 10) }));
  };

  const updateFaq = (index: number, field: keyof GeoFaqItem, value: string) => {
    const next = [...(form.geoFaq ?? [])];
    next[index] = { ...next[index], [field]: value };
    setForm((prev) => ({ ...prev, geoFaq: next }));
  };

  const removeFaq = (index: number) => {
    setForm((prev) => ({
      ...prev,
      geoFaq: (prev.geoFaq ?? []).filter((_, i) => i !== index),
    }));
  };

  const addZone = () => {
    const nextZone: GeoDeliveryZone = {
      id: `zone-${Date.now().toString(36)}`,
      name: 'Nouvelle zone',
      region: 'Sénégal',
      shippingFee: 2500,
      deliveryDelay: '24h – 48h',
      active: true,
    };
    setForm((prev) => ({
      ...prev,
      geoZones: [...prev.geoZones, nextZone].slice(0, 15),
    }));
  };

  const updateZone = (
    index: number,
    patch: Partial<GeoDeliveryZone>
  ) => {
    const next = [...form.geoZones];
    next[index] = { ...next[index], ...patch };
    setForm((prev) => ({ ...prev, geoZones: next }));
  };

  const removeZone = (index: number) => {
    setForm((prev) => ({
      ...prev,
      geoZones: prev.geoZones.filter((_, i) => i !== index),
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header & Score */}
      <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Studio SEO, GEO (IA Génératives) & Zones Géographiques
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Pilotez le référencement Google, les données structurées Schema.org / FAQ pour les moteurs IA (ChatGPT, Gemini, Perplexity) et vos tarifs de livraison géolocalisés.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-xs">
            <span className="text-neutral-500 dark:text-neutral-400 mr-2">Score SEO / GEO :</span>
            <span className="font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
              {readinessChecks.score}%
            </span>
          </div>
          <button
            type="button"
            onClick={() => setForm(DEFAULT_SEO_GEO_CONFIG)}
            className="px-3 py-2 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 rounded-md text-xs font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800"
          >
            Modèle Dakar par défaut
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-neutral-900 dark:bg-[#D4AF37] text-white dark:text-neutral-950 rounded-md text-xs font-medium hover:bg-neutral-800 dark:hover:bg-[#c49f2c] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save size={14} />
            {saving ? 'Enregistrement...' : 'Enregistrer SEO & GEO'}
          </button>
        </div>
      </div>

      {/* SEO & SERP Preview + Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            <Search size={15} className="text-neutral-700 dark:text-neutral-300" />
            Balises SEO & OpenGraph
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label className="font-medium text-neutral-700 dark:text-neutral-300">
                  Titre du site (balise title)
                </label>
                <span className="tabular-nums text-neutral-500 dark:text-neutral-400">
                  {titleLen} / 120 car.
                </span>
              </div>
              <input
                type="text"
                required
                value={form.siteTitle}
                onChange={(e) => setForm((p) => ({ ...p, siteTitle: e.target.value }))}
                className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label className="font-medium text-neutral-700 dark:text-neutral-300">
                  Meta description
                </label>
                <span className="tabular-nums text-neutral-500 dark:text-neutral-400">
                  {descLen} / 320 car.
                </span>
              </div>
              <textarea
                rows={3}
                required
                value={form.metaDescription}
                onChange={(e) => setForm((p) => ({ ...p, metaDescription: e.target.value }))}
                className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Mots-clés SEO
                </label>
                <input
                  type="text"
                  value={form.keywords ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, keywords: e.target.value }))}
                  className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  URL canonique
                </label>
                <input
                  type="url"
                  value={form.canonicalUrl ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, canonicalUrl: e.target.value }))}
                  className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Image OpenGraph / Partage social (URL)
              </label>
              <input
                type="url"
                value={form.ogImage ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, ogImage: e.target.value }))}
                className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Live Google SERP Preview */}
          <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-2">
              Aperçu Google SERP en direct
            </div>
            <div className="border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 p-4 space-y-1">
              <div className="text-[11px] text-emerald-700 dark:text-emerald-400 truncate">
                {form.canonicalUrl || 'https://artenovashop.sn'}
              </div>
              <div className="text-base font-medium text-blue-700 dark:text-blue-400 leading-snug">
                {form.siteTitle || 'ArtéNova Shop'}
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
                {form.metaDescription}
              </p>
            </div>
          </div>
        </div>

        {/* Checklist */}
        <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            <Globe size={15} className="text-neutral-700 dark:text-neutral-300" />
            Audit SEO & Citabilité GEO
          </div>
          <div className="space-y-3">
            {readinessChecks.checks.map((c) => (
              <div key={c.label} className="flex items-start gap-2.5 text-xs">
                {c.passed ? (
                  <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle size={15} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                )}
                <span className={c.passed ? 'text-neutral-800 dark:text-neutral-200' : 'text-neutral-500 dark:text-neutral-400'}>
                  {c.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* GEO Generative Engine Optimization */}
      <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Sparkles size={15} className="text-[#D4AF37]" />
              GEO — Generative Engine Optimization (Schema.org & FAQ IA)
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Injecté automatiquement en JSON-LD (`Store`, `FAQPage`, `ItemList`) pour maximiser la citation d’ArtéNova Shop par les assistants IA.
            </p>
          </div>
          <button
            type="button"
            onClick={addFaqItem}
            className="px-3 py-1.5 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 rounded-md text-xs font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus size={13} />
            Ajouter une question FAQ
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Résumé factuel de marque (entité Schema.org Store)
          </label>
          <textarea
            rows={2}
            value={form.geoBrandSummary ?? ''}
            onChange={(e) => setForm((p) => ({ ...p, geoBrandSummary: e.target.value }))}
            className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-xs"
          />
        </div>

        <div className="space-y-3">
          {(form.geoFaq ?? []).map((item, idx) => (
            <div
              key={idx}
              className="border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/70 p-3.5 space-y-2 relative"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                  Question #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeFaq(idx)}
                  className="text-neutral-400 hover:text-red-600 dark:hover:text-red-400 p-1"
                  aria-label="Supprimer cette FAQ"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <input
                type="text"
                value={item.question}
                onChange={(e) => updateFaq(idx, 'question', e.target.value)}
                placeholder="Ex : Quels sont les délais de livraison à Dakar ?"
                className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 rounded px-3 py-1.5 text-xs font-medium"
              />
              <textarea
                rows={2}
                value={item.answer}
                onChange={(e) => updateFaq(idx, 'answer', e.target.value)}
                placeholder="Réponse claire et factuelle pour les clients et moteurs IA..."
                className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 rounded px-3 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      </div>

      {/* GEO Delivery Zones */}
      <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800">
        <div className="p-5 border-b border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <MapPin size={15} className="text-neutral-700 dark:text-neutral-300" />
              Zones géographiques de livraison & performance par zone
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Utilisées directement dans le tunnel de commande client pour calculer les frais d’expédition.
            </p>
          </div>
          <button
            type="button"
            onClick={addZone}
            className="px-3 py-1.5 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 rounded-md text-xs font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus size={13} />
            Ajouter une zone
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 dark:bg-neutral-900/80 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
              <tr>
                <th className="py-3 px-4 font-medium">Zone</th>
                <th className="py-3 px-4 font-medium">Région</th>
                <th className="py-3 px-4 font-medium">Frais (FCFA)</th>
                <th className="py-3 px-4 font-medium">Délai estimé</th>
                <th className="py-3 px-4 font-medium text-right">Commandes / CA</th>
                <th className="py-3 px-4 font-medium text-center">Active</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {form.geoZones.map((zone, idx) => {
                const stats = zoneOrdersStats.get(zone.name) || { orders: 0, revenue: 0 };
                return (
                  <tr key={`${zone.id}-${idx}`} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                    <td className="py-2.5 px-4">
                      <input
                        type="text"
                        value={zone.name}
                        onChange={(e) => updateZone(idx, { name: e.target.value })}
                        className="w-full min-w-[170px] border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded px-2.5 py-1 text-xs"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="text"
                        value={zone.region}
                        onChange={(e) => updateZone(idx, { region: e.target.value })}
                        className="w-full min-w-[130px] border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded px-2.5 py-1 text-xs"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        min={0}
                        value={zone.shippingFee}
                        onChange={(e) =>
                          updateZone(idx, { shippingFee: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="w-24 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded px-2.5 py-1 text-xs tabular-nums"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="text"
                        value={zone.deliveryDelay}
                        onChange={(e) => updateZone(idx, { deliveryDelay: e.target.value })}
                        className="w-28 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded px-2.5 py-1 text-xs"
                      />
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-neutral-600 dark:text-neutral-300">
                      {stats.orders} cmd · {formatPrice(stats.revenue)}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={zone.active}
                        onChange={(e) => updateZone(idx, { active: e.target.checked })}
                        className="w-4 h-4 accent-neutral-900 dark:accent-[#D4AF37]"
                      />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => removeZone(idx)}
                        className="p-1.5 text-neutral-400 hover:text-red-600 dark:hover:text-red-400 rounded"
                        title="Supprimer la zone"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </form>
  );
};

export default AdminSeoGeoView;
