import { useState, useEffect, FormEvent } from 'react';
import { X, Save, Trash2, Plus } from 'lucide-react';
import { AdminCartItemSnapshot, AdminOrder, OrderStatus, PaymentStatus, Product } from '../../types';
import { formatPrice } from '../../utils/shopUtils';

interface AdminOrderModalProps {
  isOpen: boolean;
  order: AdminOrder | null;
  products: Product[];
  onClose: () => void;
  onUpdateOrder: (
    orderId: string,
    updates: { status?: OrderStatus; paymentStatus?: PaymentStatus; notes?: string }
  ) => Promise<void>;
  onCreateManualOrder: (params: {
    customerName: string;
    customerEmail?: string;
    customerPhone: string;
    shippingAddress: string;
    paymentMethod: string;
    paymentStatus: PaymentStatus;
    status: OrderStatus;
    items: AdminCartItemSnapshot[];
    notes?: string;
  }) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
}

const AdminOrderModal = ({
  isOpen,
  order,
  products,
  onClose,
  onUpdateOrder,
  onCreateManualOrder,
  onDeleteOrder,
}: AdminOrderModalProps) => {
  const isNew = !order;

  const [status, setStatus] = useState<OrderStatus>('pending');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('paid');
  const [notes, setNotes] = useState('');

  // Manual order creation fields
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+221 77 ');
  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('wave');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [draftItems, setDraftItems] = useState<AdminCartItemSnapshot[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (order) {
      setStatus(order.status);
      setPaymentStatus(order.paymentStatus);
      setNotes(order.notes ?? '');
    } else {
      setStatus('confirmed');
      setPaymentStatus('paid');
      setNotes('');
      setCustomerName('');
      setCustomerEmail('');
      setCustomerPhone('+221 77 ');
      setShippingAddress('');
      setPaymentMethod('wave');
      const activeProducts = products.filter((p) => p.status !== 'deleted');
      setSelectedProductId(activeProducts[0]?.id ?? '');
      setDraftItems(
        activeProducts[0]
          ? [
              {
                id: activeProducts[0].id,
                name: activeProducts[0].name,
                price: activeProducts[0].price,
                quantity: 1,
                image: activeProducts[0].image,
              },
            ]
          : []
      );
    }
    setError('');
  }, [isOpen, order, products]);

  if (!isOpen) return null;

  const activeProducts = products.filter((p) => p.status !== 'deleted');

  const handleAddDraftItem = () => {
    const prod = activeProducts.find((p) => p.id === selectedProductId);
    if (!prod) return;
    setDraftItems((prev) => {
      const existing = prev.find((i) => i.id === prod.id);
      if (existing) {
        return prev.map((i) => (i.id === prod.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          id: prod.id,
          name: prod.name,
          price: prod.price,
          quantity: 1,
          image: prod.image,
        },
      ];
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (order) {
        await onUpdateOrder(order.id, { status, paymentStatus, notes });
      } else {
        if (!customerName.trim() || !customerPhone.trim() || !shippingAddress.trim()) {
          setError('Veuillez renseigner le client, le téléphone et l’adresse.');
          setSaving(false);
          return;
        }
        if (draftItems.length === 0) {
          setError('Ajoutez au moins un produit à la commande.');
          setSaving(false);
          return;
        }
        await onCreateManualOrder({
          customerName,
          customerEmail: customerEmail || undefined,
          customerPhone,
          shippingAddress,
          paymentMethod,
          paymentStatus,
          status,
          items: draftItems,
          notes: notes || undefined,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!order) return;
    setSaving(true);
    try {
      await onDeleteOrder(order.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la suppression.');
    } finally {
      setSaving(false);
    }
  };

  const manualTotal = draftItems.reduce((acc, i) => acc + i.price * i.quantity, 0);

  return (
    <div className="fixed inset-0 z-[320] flex items-center justify-center bg-neutral-950/70 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white dark:bg-[#111827] border border-neutral-200 dark:border-neutral-800 w-full max-w-2xl max-h-[92dvh] overflow-hidden flex flex-col shadow-xl text-neutral-900 dark:text-neutral-100">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-900/80">
          <div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              {isNew ? 'Créer une commande manuelle' : `Commande ${order.orderNumber}`}
            </h2>
            {order && (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {order.customerName} · {order.customerPhone}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 rounded-md shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-5 text-sm">
          {isNew ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Nom du client *
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Moussa Ndiaye"
                    className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Téléphone *
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Email client
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="client@exemple.com"
                    className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Moyen de paiement
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full border border-neutral-300 dark:border-neutral-700 rounded-md px-3 py-2 text-sm bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  >
                    <option value="wave">Wave</option>
                    <option value="orange">Orange Money</option>
                    <option value="wizall">Wizall</option>
                    <option value="djamo">Djamo</option>
                    <option value="visa">Visa / Mastercard</option>
                    <option value="cash">Paiement à la livraison</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Adresse de livraison *
                </label>
                <input
                  type="text"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Almadies, Dakar"
                  className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div className="border border-neutral-200 dark:border-neutral-800 rounded-md p-4 space-y-3 bg-neutral-50 dark:bg-neutral-900/70">
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="flex-grow min-w-0 border border-neutral-300 dark:border-neutral-700 rounded-md px-3 py-2 text-xs bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
                  >
                    {activeProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {formatPrice(p.price)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddDraftItem}
                    className="px-3 py-2 bg-neutral-900 dark:bg-[#D4AF37] text-white dark:text-neutral-950 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1 shrink-0"
                  >
                    <Plus size={14} />
                    Ajouter
                  </button>
                </div>

                {draftItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-xs bg-white dark:bg-[#111827] p-2.5 border border-neutral-200 dark:border-neutral-800 rounded"
                  >
                    <span className="font-medium">{item.name}</span>
                    <div className="flex items-center gap-3 tabular-nums">
                      <span>x{item.quantity}</span>
                      <span className="font-semibold">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftItems((prev) => prev.filter((i) => i.id !== item.id))
                        }
                        className="text-red-600 dark:text-red-400 hover:underline"
                      >
                        Retirer
                      </button>
                    </div>
                  </div>
                ))}

                <div className="flex justify-between items-center pt-2 border-t border-neutral-200 dark:border-neutral-800 font-semibold text-sm tabular-nums">
                  <span>Total commande</span>
                  <span>{formatPrice(manualTotal)}</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-neutral-50 dark:bg-neutral-900/70 border border-neutral-200 dark:border-neutral-800 rounded-md text-xs">
                <div>
                  <div className="text-neutral-500 dark:text-neutral-400 mb-1">Client & Livraison</div>
                  <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                    {order.customerName}
                  </div>
                  <div>{order.customerPhone}</div>
                  {order.customerEmail && <div>{order.customerEmail}</div>}
                  <div className="mt-1 text-neutral-600 dark:text-neutral-300">
                    {order.shippingAddress}
                  </div>
                </div>
                <div>
                  <div className="text-neutral-500 dark:text-neutral-400 mb-1">Paiement</div>
                  <div className="font-semibold uppercase">{order.paymentMethod}</div>
                  <div className="text-base font-bold text-neutral-900 dark:text-neutral-100 mt-1 tabular-nums">
                    {formatPrice(order.totalAmount)}
                  </div>
                </div>
              </div>

              <div className="border border-neutral-200 dark:border-neutral-800 rounded-md divide-y divide-neutral-200 dark:divide-neutral-800">
                {order.items.map((item, idx) => (
                  <div key={`${item.id}-${idx}`} className="p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-neutral-900 dark:text-neutral-100">
                        {item.name}
                      </div>
                      {(item.selectedSize || item.selectedColor) && (
                        <div className="text-neutral-500 dark:text-neutral-400">
                          {item.selectedSize ? `Taille ${item.selectedSize}` : ''}
                          {item.selectedSize && item.selectedColor ? ' · ' : ''}
                          {item.selectedColor ?? ''}
                        </div>
                      )}
                    </div>
                    <div className="tabular-nums text-right">
                      <div>
                        {item.quantity} × {formatPrice(item.price)}
                      </div>
                      <div className="font-semibold">
                        {formatPrice(item.price * item.quantity)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Statut d’expédition
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
                className="w-full border border-neutral-300 dark:border-neutral-700 rounded-md px-3 py-2 text-sm bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                <option value="pending">En attente</option>
                <option value="confirmed">Confirmée</option>
                <option value="processing">En préparation</option>
                <option value="shipped">Expédiée</option>
                <option value="delivered">Livrée</option>
                <option value="cancelled">Annulée</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Statut paiement
              </label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="w-full border border-neutral-300 dark:border-neutral-700 rounded-md px-3 py-2 text-sm bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                <option value="paid">Payée</option>
                <option value="pending">En attente</option>
                <option value="refunded">Remboursée</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Notes internes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Instructions livreur, remarques client..."
              className="w-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 rounded-md px-3 py-2 text-sm"
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs rounded-md">
              {error}
            </div>
          )}

          <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            {order ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md inline-flex items-center justify-center sm:justify-start gap-1.5"
              >
                <Trash2 size={14} />
                Supprimer la commande
              </button>
            ) : (
              <span className="hidden sm:inline" />
            )}

            <div className="flex items-center justify-end gap-3">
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
                {saving ? 'Enregistrement...' : isNew ? 'Créer la commande' : 'Mettre à jour'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminOrderModal;
