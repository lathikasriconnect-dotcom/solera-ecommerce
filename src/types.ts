export type UserRole = 'customer' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  active: boolean;
}

export interface Collection {
  id: string;
  name: string;
  slug: string;
  description: string;
  subtitle: string;
  image_url: string;
  featured: boolean;
  active: boolean;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  variant_name: string;
  size: string;
  sku: string;
  price: number;
  stock_quantity: number;
  active: boolean;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string;
  display_order: number;
  focal_point?: string;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string;
  short_description: string;
  price: number;
  compare_at_price: number | null;
  fragrance_family: string;
  top_notes: string;
  middle_notes: string;
  base_notes: string;
  wax_type: string;
  wick_type: string;
  burn_time: string;
  intensity: 'Subtle' | 'Balanced' | 'Strong';
  moods: string[];
  occasion: string[];
  featured: boolean;
  bestseller: boolean;
  active: boolean;
  seo_title: string;
  seo_description: string;
  created_at: string;
  updated_at: string;
  collection_ids?: string[];
  variants: ProductVariant[];
  images: ProductImage[];
  average_rating?: number;
  review_count?: number;
}

export interface Address {
  id: string;
  user_id: string;
  recipient_name: string;
  phone: string;
  address_line: string;
  city: string;
  state: string;
  postal_code: string;
  is_default: boolean;
}

export interface CartItem {
  id: string;
  product_id: string;
  variant_id: string;
  quantity: number;
  product?: Product;
  variant?: ProductVariant;
  line_total?: number;
}

export interface CartSummary {
  items: CartItem[];
  subtotal: number;
  item_count: number;
}

export interface WishlistItem {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
  product?: Product;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus =
  | 'pending'
  | 'test_pending'
  | 'paid'
  | 'failed'
  | 'refunded';

export type PaymentMethod = 'razorpay' | 'cod';

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string;
  product_name_snapshot: string;
  variant_snapshot: string;
  image_snapshot: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface ShippingAddressSnapshot {
  recipient_name: string;
  email: string;
  phone: string;
  address_line: string;
  city: string;
  state: string;
  postal_code: string;
  notes?: string;
}

export interface Order {
  id: string;
  user_id: string | null;
  order_number: string;
  subtotal: number;
  discount: number;
  shipping_fee: number;
  tax_amount: number;
  total: number;
  coupon_code: string | null;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  shipping_address_snapshot: ShippingAddressSnapshot;
  tracking_number: string | null;
  razorpay_order_id?: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface Coupon {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  minimum_order_value: number;
  maximum_discount: number | null;
  usage_limit: number | null;
  per_customer_limit: number | null;
  used_count: number;
  expires_at: string | null;
  active: boolean;
}

export interface Review {
  id: string;
  product_id: string;
  product_name?: string;
  user_id: string | null;
  author_name: string;
  order_item_id: string | null;
  rating: number;
  review_text: string;
  verified_purchase: boolean;
  is_sample?: boolean;
  approved: boolean;
  created_at: string;
}

export interface ScentQuizResult {
  id: string;
  user_id: string | null;
  answers: {
    atmosphere: string;
    family: string;
    time: string;
    intensity: string;
    budget: string;
  };
  recommended_product_ids: string[];
  created_at: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  subscribed_at: string;
  active: boolean;
}

export interface SiteSettings {
  announcement_text: string;
  hero_heading: string;
  hero_subheading: string;
  hero_image: string;
  free_shipping_threshold: number;
  shipping_fee: number;
  tax_rate_percent: number;
  cod_enabled: boolean;
  razorpay_test_mode: boolean;
  gallery_images: { url: string; caption: string; link: string }[];
}

export interface QuoteResult {
  subtotal: number;
  discount: number;
  shipping_fee: number;
  tax_amount: number;
  total: number;
  coupon_code: string | null;
  coupon_message?: string;
}

export interface AdminOverview {
  total_sales: number;
  total_orders: number;
  pending_orders: number;
  completed_orders: number;
  total_customers: number;
  low_stock_products: {
    product_id: string;
    product_name: string;
    variant_name: string;
    sku: string;
    stock_quantity: number;
  }[];
  recent_orders: Order[];
  sales_by_family: { family: string; revenue: number; orders: number }[];
  newsletter_count: number;
  pending_reviews: number;
}
