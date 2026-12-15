import { useMemo, useState } from 'react';
import {
  Activity,
  Download,
  Globe,
  Monitor,
  Smartphone,
  Tablet,
  TrendingUp,
  ShoppingBag,
  Users,
  Eye,
  CreditCard,
  BarChart3,
} from 'lucide-react';
import {
  ActiveSession,
  AdminCart,
  AdminOrder,
  AnalyticsEvent,
  Product,
  StoreSettings,
  UserProfile,
} from '../../types';
import { formatPrice } from '../../utils/shopUtils';

interface AdminAnalyticsViewProps {
  events: AnalyticsEvent[];
  activeSessions: ActiveSession[];
  orders: AdminOrder[];
  products: Product[];
  carts: AdminCart[];
  users: UserProfile[];
  storeSettings: StoreSettings;
}

type PeriodFilter = 'today' | '7d' | '30d';

const EVENT_LABELS: Record<AnalyticsEvent['type'], string> = {
  page_view: 'Visite page',
  product_view: 'Vue produit',
  add_to_cart: 'Ajout panier',
  checkout_start: 'Début paiement',
  purchase: 'Achat finalisé',
  search: 'Recherche',
};

const AdminAnalyticsView = ({
  events,
  activeSessions,
  orders,
  products,
  carts,
  users,
  storeSettings,
}: AdminAnalyticsViewProps) => {
  const [period, setPeriod] = useState<PeriodFilter>('7d');

  const cutoffTime = useMemo(() => {
    const now = Date.now();
    if (period === 'today') {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      return startOfDay.getTime();
    }
    if (period === '7d') return now - 7 * 24 * 60 * 60 * 1000;
    return now - 30 * 24 * 60 * 60 * 1000;
  }, [period]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (!ev.createdAt) return true;
      const t = new Date(ev.createdAt).getTime();
      return !Number.isNaN(t) && t >= cutoffTime;
    });
  }, [events, cutoffTime]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.status === 'cancelled') return false;
      if (!o.createdAt) return true;
      const t = new Date(o.createdAt).getTime();
      return !Number.isNaN(t) && t >= cutoffTime;
    });
  }, [orders, cutoffTime]);

  // Live sessions within last 5 minutes
  const liveSessions = useMemo(() => {
    const fiveMinAgo = Date.now() - 5 * 60 * 1000;
    return activeSessions.filter((s) => {
      if (!s.lastSeenAt) return false;
      const t = new Date(s.lastSeenAt).getTime();
      return !Number.isNaN(t) && t >= fiveMinAgo;
    });
  }, [activeSessions]);

  // CEO Financial & Conversion KPIs
  const marginPercent = storeSettings.estimatedMarginPercent ?? 38;
  const totalRevenue = useMemo(
    () => filteredOrders.reduce((acc, o) => acc + o.totalAmount, 0),
    [filteredOrders]
  );
  const netProfitEstimate = Math.round((totalRevenue * marginPercent) / 100);
  const averageOrderValue =
    filteredOrders.length > 0 ? Math.round(totalRevenue / filteredOrders.length) : 0;

  const uniqueSessionsCount = useMemo(() => {
    const ids = new Set(filteredEvents.map((e) => e.sessionId));
    return ids.size;
  }, [filteredEvents]);

  const pageViewsCount = useMemo(
    () => filteredEvents.filter((e) => e.type === 'page_view').length,
    [filteredEvents]
  );
  const productViewsCount = useMemo(
    () => filteredEvents.filter((e) => e.type === 'product_view').length,
    [filteredEvents]
  );
  const addToCartCount = useMemo(
    () => filteredEvents.filter((e) => e.type === 'add_to_cart').length,
    [filteredEvents]
  );
  const checkoutStartCount = useMemo(
    () => filteredEvents.filter((e) => e.type === 'checkout_start').length,
    [filteredEvents]
  );
  const purchaseEventsCount = useMemo(
    () => filteredEvents.filter((e) => e.type === 'purchase').length,
    [filteredEvents]
  );

  const effectivePurchases = Math.max(purchaseEventsCount, filteredOrders.length);
  const conversionRate =
    uniqueSessionsCount > 0
      ? ((effectivePurchases / uniqueSessionsCount) * 100).toFixed(1)
      : '0.0';

  const inventoryCapital = useMemo(
    () =>
      products
        .filter((p) => p.status !== 'deleted')
        .reduce((acc, p) => acc + p.price * (p.stock ?? 0), 0),
    [products]
  );

  const abandonedCartsCount = useMemo(
    () => carts.filter((c) => c.status === 'abandoned' || (c.status === 'active' && c.itemCount > 0)).length,
    [carts]
  );
  const cartAbandonmentRate =
    carts.length > 0 ? ((abandonedCartsCount / carts.length) * 100).toFixed(1) : '0.0';

  const customerLtvEstimate = useMemo(() => {
    const allValidOrders = orders.filter((o) => o.status !== 'cancelled');
    const allRev = allValidOrders.reduce((acc, o) => acc + o.totalAmount, 0);
    const divisor = Math.max(1, users.length);
    return Math.round(allRev / divisor);
  }, [orders, users.length]);

  // Daily chart buckets (last 7 or 14 days depending on period)
  const chartSeries = useMemo(() => {
    const daysCount = period === 'today' ? 1 : period === '7d' ? 7 : 14;
    const buckets: { label: string; key: string; revenue: number; visits: number }[] = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
      buckets.push({ label, key, revenue: 0, visits: 0 });
    }

    const bucketMap = new Map(buckets.map((b) => [b.key, b]));
    filteredOrders.forEach((o) => {
      if (!o.createdAt) return;
      const key = o.createdAt.slice(0, 10);
      const bucket = bucketMap.get(key);
      if (bucket) bucket.revenue += o.totalAmount;
    });
    filteredEvents.forEach((ev) => {
      if (!ev.createdAt || ev.type !== 'page_view') return;
      const key = ev.createdAt.slice(0, 10);
      const bucket = bucketMap.get(key);
      if (bucket) bucket.visits += 1;
    });

    return buckets;
  }, [filteredOrders, filteredEvents, period]);

  // Source breakdown
  const sourceBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    filteredEvents.forEach((ev) => {
      counts.set(ev.source, (counts.get(ev.source) ?? 0) + 1);
    });
    const total = Math.max(1, filteredEvents.length);
    return Array.from(counts.entries())
      .map(([source, count]) => ({
        source,
        count,
        pct: Math.round((count / total) * 100),
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredEvents]);

  // Device breakdown
  const deviceBreakdown = useMemo(() => {
    const counts: Record<'Mobile' | 'Desktop' | 'Tablette', number> = {
      Mobile: 0,
      Desktop: 0,
      Tablette: 0,
    };
    filteredEvents.forEach((ev) => {
      counts[ev.device] = (counts[ev.device] ?? 0) + 1;
    });
    const total = Math.max(1, filteredEvents.length);
    return (['Mobile', 'Desktop', 'Tablette'] as const).map((device) => ({
      device,
      count: counts[device],
      pct: Math.round((counts[device] / total) * 100),
    }));
  }, [filteredEvents]);

  // City / Geo breakdown
  const cityBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    filteredEvents.forEach((ev) => {
      const label = `${ev.city} (${ev.country})`;
      counts.set(label, (counts.get(label) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [filteredEvents]);

  // Top products by views + cart + revenue
  const topProducts = useMemo(() => {
    const stats = new Map<
      string,
      { name: string; views: number; adds: number; purchases: number; revenue: number }
    >();
    filteredEvents.forEach((ev) => {
      if (!ev.productName) return;
      const key = ev.productId || ev.productName;
      const current = stats.get(key) || {
        name: ev.productName,
        views: 0,
        adds: 0,
        purchases: 0,
        revenue: 0,
      };
      if (ev.type === 'product_view') current.views += 1;
      if (ev.type === 'add_to_cart') current.adds += 1;
      if (ev.type === 'purchase') {
        current.purchases += 1;
        current.revenue += ev.amount ?? 0;
      }
      stats.set(key, current);
    });
    filteredOrders.forEach((o) => {
      o.items.forEach((item) => {
        const current = stats.get(item.id) || {
          name: item.name,
          views: 0,
          adds: 0,
          purchases: 0,
          revenue: 0,
        };
        current.purchases += item.quantity;
        current.revenue += item.price * item.quantity;
        stats.set(item.id, current);
      });
    });
    return Array.from(stats.values())
      .sort((a, b) => b.revenue - a.revenue || b.views - a.views)
      .slice(0, 6);
  }, [filteredEvents, filteredOrders]);

  const handleExportCsv = () => {
    const rows = [
      ['Date', 'Type', 'Page', 'Produit', 'Source', 'Appareil', 'Ville', 'Pays', 'Montant FCFA'],
      ...filteredEvents.map((ev) => [
        ev.createdAt || '',
        ev.type,
        ev.page || '',
        ev.productName || '',
        ev.source,
        ev.device,
        ev.city,
        ev.country,
        String(ev.amount ?? 0),
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `artenova-analytique-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // SVG Chart scaling
  const maxRevenue = Math.max(1000, ...chartSeries.map((b) => b.revenue));
  const maxVisits = Math.max(5, ...chartSeries.map((b) => b.visits));

  const funnelSteps = [
    { label: 'Visites boutique', count: pageViewsCount, icon: Eye },
    { label: 'Vues produits', count: productViewsCount, icon: BarChart3 },
    { label: 'Ajouts au panier', count: addToCartCount, icon: ShoppingBag },
    { label: 'Début paiement', count: checkoutStartCount, icon: CreditCard },
    { label: 'Commandes confirmées', count: effectivePurchases, icon: TrendingUp },
  ];
  const funnelMax = Math.max(1, ...funnelSteps.map((s) => s.count));

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Analytique Boutique, Trafic en Direct & Cockpit CEO
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Suivi temps réel des sessions, tunnel de conversion, rentabilité nette et provenance des visites.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-neutral-100 dark:bg-neutral-800 p-1 rounded-md">
            {(
              [
                { id: 'today', label: 'Aujourd’hui' },
                { id: '7d', label: '7 jours' },
                { id: '30d', label: '30 jours' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setPeriod(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                  period === opt.id
                    ? 'bg-white dark:bg-[#111827] text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 text-xs font-medium rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5"
          >
            <Download size={14} />
            Exporter CSV
          </button>
        </div>
      </div>

      {/* CEO Cockpit KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-1">
            <span>Visiteurs actifs en direct</span>
            <Activity size={14} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
            {liveSessions.length}
          </div>
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 tabular-nums">
            {uniqueSessionsCount} sessions sur la période
          </div>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-1">
            <span>CA & Bénéfice net estimé</span>
            <TrendingUp size={14} className="text-neutral-700 dark:text-neutral-300" />
          </div>
          <div className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
            {formatPrice(totalRevenue)}
          </div>
          <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-1 tabular-nums">
            Marge estimée ({marginPercent}%) : {formatPrice(netProfitEstimate)}
          </div>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-1">
            <span>Panier moyen (AOV) & Conversion</span>
            <ShoppingBag size={14} className="text-neutral-700 dark:text-neutral-300" />
          </div>
          <div className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
            {formatPrice(averageOrderValue)}
          </div>
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 tabular-nums">
            Conversion : {conversionRate}% · Abandon : {cartAbandonmentRate}%
          </div>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-1">
            <span>Capital stock & LTV client</span>
            <Users size={14} className="text-neutral-700 dark:text-neutral-300" />
          </div>
          <div className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
            {formatPrice(inventoryCapital)}
          </div>
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 tabular-nums">
            LTV moyenne client : {formatPrice(customerLtvEstimate)}
          </div>
        </div>
      </div>

      {/* Charts & Live Traffic Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue & Visits SVG Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Tendance des ventes et visites
              </h3>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Barres : chiffre d’affaires journalier (FCFA) · Courbe : visites boutique
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-neutral-600 dark:text-neutral-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-neutral-900 dark:bg-neutral-200 inline-block" /> Revenus
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-[#D4AF37] inline-block" /> Visites
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 640 220" className="w-full h-52 min-w-[420px]">
              {/* Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = 180 - ratio * 150;
                return (
                  <line
                    key={ratio}
                    x1={36}
                    y1={y}
                    x2={620}
                    y2={y}
                    stroke="currentColor"
                    className="text-neutral-200 dark:text-neutral-800"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Revenue Bars */}
              {chartSeries.map((b, i) => {
                const slotW = (620 - 46) / Math.max(1, chartSeries.length);
                const barW = Math.min(34, slotW * 0.55);
                const x = 46 + i * slotW + (slotW - barW) / 2;
                const barH = (b.revenue / maxRevenue) * 145;
                const y = 180 - barH;
                return (
                  <g key={b.key}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={Math.max(2, barH)}
                      className="fill-neutral-900 dark:fill-neutral-200"
                      rx={2}
                    />
                    <text
                      x={x + barW / 2}
                      y={202}
                      textAnchor="middle"
                      fontSize="10"
                      className="fill-neutral-500 dark:fill-neutral-400"
                    >
                      {b.label}
                    </text>
                  </g>
                );
              })}

              {/* Visits Polyline */}
              {chartSeries.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#D4AF37"
                  strokeWidth="2.5"
                  points={chartSeries
                    .map((b, i) => {
                      const slotW = (620 - 46) / Math.max(1, chartSeries.length);
                      const cx = 46 + i * slotW + slotW / 2;
                      const cy = 180 - (b.visits / maxVisits) * 140;
                      return `${cx},${cy}`;
                    })
                    .join(' ')}
                />
              )}

              {chartSeries.map((b, i) => {
                const slotW = (620 - 46) / Math.max(1, chartSeries.length);
                const cx = 46 + i * slotW + slotW / 2;
                const cy = 180 - (b.visits / maxVisits) * 140;
                return <circle key={`${b.key}-dot`} cx={cx} cy={cy} r={3.5} fill="#D4AF37" />;
              })}
            </svg>
          </div>
        </div>

        {/* Live Visitors Panel */}
        <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 flex flex-col">
          <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Trafic en direct
            </h3>
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 tabular-nums">
              {liveSessions.length} actif(s) (5 min)
            </span>
          </div>

          <div className="divide-y divide-neutral-200 dark:divide-neutral-800 max-h-64 overflow-y-auto flex-grow">
            {liveSessions.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                Aucun visiteur actif sur les 5 dernières minutes. Ouvrez la boutique dans un autre onglet pour observer les sessions en direct.
              </div>
            ) : (
              liveSessions.map((sess) => (
                <div key={sess.sessionId} className="p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-neutral-900 dark:text-neutral-100 truncate">
                      {sess.currentPage}
                    </div>
                    {sess.lastProduct && (
                      <div className="text-[11px] text-neutral-600 dark:text-neutral-300 truncate">
                        Produit : {sess.lastProduct}
                      </div>
                    )}
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {sess.city} ({sess.country}) · {sess.source}
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-neutral-600 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded shrink-0">
                    {sess.device}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Funnel + Sources / Devices / Geo */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Conversion Funnel */}
        <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Tunnel de conversion
          </h3>
          <div className="space-y-3">
            {funnelSteps.map((step) => {
              const Icon = step.icon;
              const widthPct = Math.max(4, Math.round((step.count / funnelMax) * 100));
              return (
                <div key={step.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 text-neutral-700 dark:text-neutral-300 font-medium">
                      <Icon size={13} className="text-neutral-500 dark:text-neutral-400" />
                      {step.label}
                    </span>
                    <span className="tabular-nums font-semibold text-neutral-900 dark:text-neutral-100">
                      {step.count}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-neutral-900 dark:bg-[#D4AF37] transition-all"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Acquisition Sources & Devices */}
        <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
              Sources d’acquisition
            </h3>
            {sourceBreakdown.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Aucune donnée sur cette période.
              </p>
            ) : (
              <div className="space-y-2.5">
                {sourceBreakdown.map((item) => (
                  <div key={item.source} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                        {item.source}
                      </span>
                      <span className="tabular-nums text-neutral-600 dark:text-neutral-400">
                        {item.count} ({item.pct}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#D4AF37]"
                        style={{ width: `${Math.max(4, item.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
              Appareils
            </h4>
            <div className="grid grid-cols-3 gap-2">
              {deviceBreakdown.map((d) => {
                const Icon =
                  d.device === 'Mobile'
                    ? Smartphone
                    : d.device === 'Tablette'
                    ? Tablet
                    : Monitor;
                return (
                  <div
                    key={d.device}
                    className="border border-neutral-200 dark:border-neutral-800 p-2.5 text-center space-y-1"
                  >
                    <Icon size={14} className="mx-auto text-neutral-600 dark:text-neutral-400" />
                    <div className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
                      {d.device}
                    </div>
                    <div className="text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                      {d.pct}%
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Geographic Origin */}
        <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Provenance géographique
            </h3>
            <Globe size={15} className="text-neutral-500 dark:text-neutral-400" />
          </div>
          {cityBreakdown.length === 0 ? (
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              En attente d’événements géographiques.
            </p>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {cityBreakdown.map((c) => (
                <div key={c.city} className="py-2.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-neutral-800 dark:text-neutral-200">
                    {c.city}
                  </span>
                  <span className="tabular-nums font-semibold text-neutral-900 dark:text-neutral-100">
                    {c.count} actions
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Top Products & Live Event Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800">
          <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Top produits performants
            </h3>
          </div>
          {topProducts.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
              Pas encore d’interactions produits enregistrées sur la période.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 dark:bg-neutral-900/80 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Produit</th>
                    <th className="py-2.5 px-4 font-medium text-right">Vues</th>
                    <th className="py-2.5 px-4 font-medium text-right">Paniers</th>
                    <th className="py-2.5 px-4 font-medium text-right">Ventes</th>
                    <th className="py-2.5 px-4 font-medium text-right">Revenus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {topProducts.map((p, idx) => (
                    <tr key={`${p.name}-${idx}`} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                      <td className="py-2.5 px-4 font-medium text-neutral-900 dark:text-neutral-100 truncate max-w-[180px]">
                        {p.name}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{p.views}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{p.adds}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{p.purchases}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums font-semibold">
                        {formatPrice(p.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800">
          <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Flux d’activité en direct
            </h3>
          </div>
          {filteredEvents.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
              Aucune activité enregistrée pour le moment.
            </div>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-neutral-800 max-h-72 overflow-y-auto">
              {filteredEvents.slice(0, 20).map((ev) => (
                <div key={ev.id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                      {EVENT_LABELS[ev.type]}
                      {ev.productName ? ` · ${ev.productName}` : ''}
                      {ev.searchQuery ? ` · "${ev.searchQuery}"` : ''}
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {ev.city} ({ev.country}) · {ev.source} · {ev.device}
                    </div>
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums shrink-0">
                    {ev.createdAt
                      ? new Date(ev.createdAt).toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Maintenant'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminAnalyticsView;
