import { Product } from '../types';

export const DEFAULT_LOW_STOCK_THRESHOLD = 5;

export type StockAlertLevel = 'ok' | 'low' | 'out';

export function getProductLowStockThreshold(
  product?: Pick<Product, 'lowStockThreshold'> | null
): number {
  const raw = product?.lowStockThreshold;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
    return Math.floor(raw);
  }
  return DEFAULT_LOW_STOCK_THRESHOLD;
}

export function getProductStockLevel(
  product?: Pick<Product, 'stock'> | null,
  fallbackStock = 10
): number {
  const raw = product?.stock;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(0, Math.floor(raw));
  }
  return fallbackStock;
}

export function computeStockAlert(
  stock: number,
  threshold = DEFAULT_LOW_STOCK_THRESHOLD
): StockAlertLevel {
  const safeStock = Math.max(0, Math.floor(stock));
  const safeThreshold = Math.max(0, Math.floor(threshold));
  if (safeStock <= 0) return 'out';
  if (safeStock <= safeThreshold) return 'low';
  return 'ok';
}

export function isProductAtOrBelowThreshold(
  product: Pick<Product, 'stock' | 'lowStockThreshold' | 'status'>
): boolean {
  if (product.status === 'deleted') return false;
  const stock = getProductStockLevel(product);
  const threshold = getProductLowStockThreshold(product);
  return stock <= threshold;
}

export function formatRemainingStockLabel(stock: number): string {
  const safeStock = Math.max(0, Math.floor(stock));
  if (safeStock <= 0) return 'Rupture de stock';
  if (safeStock === 1) return 'Plus que 1 exemplaire restant';
  return `Plus que ${safeStock} exemplaires restants`;
}
