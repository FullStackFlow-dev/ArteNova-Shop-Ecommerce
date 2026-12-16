export type Category = 'Vêtements' | 'Chaussures' | 'Accessoires' | 'Toutes';
export type ProductCategory = 'Vêtements' | 'Chaussures' | 'Accessoires';
export type ProductStatus = 'active' | 'draft' | 'deleted';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  catalogId?: string;
  sku?: string;
  price: number;
  originalPrice?: number;
  stock?: number;
  lowStockThreshold?: number;
  stockAlert?: 'ok' | 'low' | 'out';
  status?: ProductStatus;
  rating?: number;
  isDeal?: boolean;
  image: string;
  images?: string[];
  description: string;
  sizes?: string[];
  colors?: { name: string; hex: string }[];
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string;
}

export interface CartItem extends Product {
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
}

export interface Catalog {
  id: string;
  name: string;
  slug: string;
  description?: string;
  status: 'active' | 'draft';
  featured?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  address?: string;
  role: 'customer' | 'admin';
  status: 'active' | 'suspended';
  notes?: string;
  ordersCount?: number;
  totalSpent?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminCartItemSnapshot {
  id: string;
  name: string;
  price: number;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
  image?: string;
}

export interface AdminCart {
  id: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  items: AdminCartItemSnapshot[];
  itemCount: number;
  totalAmount: number;
  status: 'active' | 'converted' | 'abandoned';
  createdAt?: string;
  updatedAt?: string;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'paid' | 'pending' | 'refunded';

export interface AdminOrder {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  shippingAddress: string;
  geoZone?: string;
  shippingFee?: number;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  items: AdminCartItemSnapshot[];
  totalAmount: number;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StoreSettings {
  name: string;
  tagline?: string;
  phone: string;
  email: string;
  hours?: string;
  location?: string;
  freeShippingThreshold?: number;
  estimatedMarginPercent?: number;
  updatedAt?: string;
}

export type AnalyticsEventType =
  | 'page_view'
  | 'product_view'
  | 'add_to_cart'
  | 'checkout_start'
  | 'purchase'
  | 'search';

export type TrafficSource =
  | 'Direct'
  | 'Instagram'
  | 'Google SEO'
  | 'IA / GEO'
  | 'WhatsApp'
  | 'Autre';

export type VisitorDevice = 'Desktop' | 'Mobile' | 'Tablette';

export interface AnalyticsEvent {
  id: string;
  sessionId: string;
  type: AnalyticsEventType;
  page?: string;
  productId?: string;
  productName?: string;
  category?: string;
  amount?: number;
  searchQuery?: string;
  source: TrafficSource;
  device: VisitorDevice;
  city: string;
  country: string;
  createdAt?: string;
}

export interface ActiveSession {
  sessionId: string;
  currentPage: string;
  lastProduct?: string;
  source: TrafficSource;
  device: VisitorDevice;
  city: string;
  country: string;
  lastSeenAt?: string;
}

export interface GeoDeliveryZone {
  id: string;
  name: string;
  region: string;
  shippingFee: number;
  deliveryDelay: string;
  active: boolean;
}

export interface GeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoGeoConfig {
  id: string;
  siteTitle: string;
  metaDescription: string;
  keywords?: string;
  canonicalUrl?: string;
  ogImage?: string;
  geoBrandSummary?: string;
  geoFaq?: GeoFaqItem[];
  geoZones: GeoDeliveryZone[];
  updatedAt?: string;
}

export interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  content?: string[];
  image: string;
  date: string;
  author: string;
  category: string;
  commentsCount?: number;
}
