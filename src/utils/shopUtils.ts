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
