export function formatPrice(amount: number): string {
  return amount.toLocaleString('fr-FR') + ' FCFA';
}

export function applyDiscount(price: number, discountRate: number): number {
  return Math.round(price - price * discountRate);
}

export function calcTotal(price: number, taxRate = 0): number {
  return Math.round(price + price * taxRate);
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function validateEmail(email: string): boolean {
  return /\S+@\S+\.\S+/.test(email.trim());
}

export function getCategoryAspectRatio(
  category?: string,
  uniformPortrait = false
): string {
  if (uniformPortrait) return 'aspect-[4/5]';
  if (category === 'Chaussures') return 'aspect-[4/3]';
  if (category === 'Accessoires') return 'aspect-square';
  return 'aspect-[4/5]';
}

export function getProductImageObjectPosition(category?: string): string {
  return category === 'Vêtements' ? 'object-top' : 'object-center';
}
