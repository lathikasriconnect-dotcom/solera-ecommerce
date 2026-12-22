import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createSeedData } from './seed.ts';

export interface StoredUser {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: 'customer' | 'admin';
  password_hash: string;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface StoredSession {
  token_hash: string;
  user_id: string;
  expires_at: string;
  created_at: string;
}

export interface StoredCartItem {
  id: string;
  product_id: string;
  variant_id: string;
  quantity: number;
}

export interface StoredCart {
  id: string;
  user_id: string;
  items: StoredCartItem[];
  updated_at: string;
}

export interface StoredDatabase {
  users: StoredUser[];
  sessions: StoredSession[];
  categories: any[];
  collections: any[];
  products: any[];
  addresses: any[];
  carts: StoredCart[];
  wishlists: any[];
  orders: any[];
  payments: any[];
  coupons: any[];
  coupon_redemptions: any[];
  reviews: any[];
  scent_quiz_results: any[];
  newsletter_subscribers: any[];
  password_resets: { email: string; token_hash: string; expires_at: string }[];
  settings: any;
}

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_PATH = path.resolve(DATA_DIR, 'solera-db.json');

let memoryDb: StoredDatabase | null = null;

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    phone: user.phone,
    role: user.role,
    email_verified: user.email_verified,
    created_at: user.created_at,
    updated_at: user.updated_at,
  };
}

export function loadDb(): StoredDatabase {
  if (memoryDb) return memoryDb;
  ensureDirs();
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      const parsed = JSON.parse(raw) as StoredDatabase;
      memoryDb = parsed;
    } catch {
      memoryDb = createSeedData() as StoredDatabase;
      saveDb(memoryDb);
    }
  } else {
    memoryDb = createSeedData() as StoredDatabase;
    saveDb(memoryDb);
  }
  syncEnvAdmin(memoryDb);
  return memoryDb;
}

export function saveDb(db: StoredDatabase) {
  ensureDirs();
  memoryDb = db;
  const tempPath = `${DB_PATH}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempPath, DB_PATH);
}

function syncEnvAdmin(db: StoredDatabase) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (!adminEmail || !adminPassword) return;

  const existing = db.users.find((u) => u.email.toLowerCase() === adminEmail);
  const now = new Date().toISOString();
  if (existing) {
    existing.role = 'admin';
    existing.password_hash = hashPassword(adminPassword);
    existing.updated_at = now;
  } else {
    db.users.push({
      id: `usr-${crypto.randomUUID()}`,
      email: adminEmail,
      full_name: 'SOLÉRA Administrator',
      phone: '',
      role: 'admin',
      password_hash: hashPassword(adminPassword),
      email_verified: true,
      created_at: now,
      updated_at: now,
    });
  }
  saveDb(db);
}

export function hasAdminConfigured(db: StoredDatabase): boolean {
  return db.users.some((u) => u.role === 'admin');
}

export function enrichProduct(db: StoredDatabase, product: any) {
  const approvedReviews = db.reviews.filter(
    (r) => r.product_id === product.id && r.approved
  );
  const reviewCount = approvedReviews.length;
  const averageRating =
    reviewCount > 0
      ? Math.round(
          (approvedReviews.reduce((sum, r) => sum + Number(r.rating), 0) /
            reviewCount) *
            10
        ) / 10
      : 0;
  return {
    ...product,
    average_rating: averageRating,
    review_count: reviewCount,
  };
}

export function calculateQuote(
  db: StoredDatabase,
  items: { product_id: string; variant_id: string; quantity: number }[],
  couponCode?: string | null,
  userId?: string | null
) {
  let subtotalPaise = 0;
  const validatedItems: {
    product: any;
    variant: any;
    quantity: number;
    line_total: number;
  }[] = [];

  for (const reqItem of items) {
    const qty = Math.floor(Number(reqItem.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 50) {
      throw new Error('Invalid item quantity requested.');
    }
    const product = db.products.find(
      (p) => p.id === reqItem.product_id && p.active
    );
    if (!product) {
      throw new Error('One or more selected products are no longer available.');
    }
    const variant = product.variants.find(
      (v: any) => v.id === reqItem.variant_id && v.active
    );
    if (!variant) {
      throw new Error(`Selected size for ${product.name} is unavailable.`);
    }
    if (variant.stock_quantity < qty) {
      throw new Error(
        `Only ${variant.stock_quantity} left for ${product.name} (${variant.size}).`
      );
    }
    const unitPaise = Math.round(Number(variant.price) * 100);
    const linePaise = unitPaise * qty;
    subtotalPaise += linePaise;
    validatedItems.push({
      product,
      variant,
      quantity: qty,
      line_total: linePaise / 100,
    });
  }

  const subtotal = subtotalPaise / 100;
  let discount = 0;
  let appliedCoupon: any = null;
  let couponMessage: string | undefined;

  if (couponCode && couponCode.trim()) {
    const normalized = couponCode.trim().toUpperCase();
    const coupon = db.coupons.find(
      (c) => c.code.toUpperCase() === normalized && c.active
    );
    if (!coupon) {
      couponMessage = 'Coupon code is not valid or has been deactivated.';
    } else if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
      couponMessage = 'This coupon has expired.';
    } else if (
      coupon.usage_limit !== null &&
      coupon.used_count >= coupon.usage_limit
    ) {
      couponMessage = 'This coupon has reached its usage limit.';
    } else if (subtotal < coupon.minimum_order_value) {
      couponMessage = `Minimum order of ₹${coupon.minimum_order_value.toLocaleString('en-IN')} required for ${coupon.code}.`;
    } else {
      if (userId && coupon.per_customer_limit !== null) {
        const customerUses = db.coupon_redemptions.filter(
          (r) => r.coupon_id === coupon.id && r.user_id === userId
        ).length;
        if (customerUses >= coupon.per_customer_limit) {
          couponMessage = 'You have already reached the usage limit for this coupon.';
        }
      }
      if (!couponMessage) {
        if (coupon.discount_type === 'percentage') {
          discount = Math.round((subtotal * Number(coupon.discount_value)) / 100);
          if (coupon.maximum_discount !== null) {
            discount = Math.min(discount, Number(coupon.maximum_discount));
          }
        } else {
          discount = Math.round(Number(coupon.discount_value));
        }
        discount = Math.min(discount, subtotal);
        appliedCoupon = coupon;
        couponMessage = `${coupon.code} applied — you save ₹${discount.toLocaleString('en-IN')}.`;
      }
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const freeThreshold = Number(db.settings.free_shipping_threshold ?? 1999);
  const baseShipping = Number(db.settings.shipping_fee ?? 149);
  const shippingFee =
    discountedSubtotal === 0 || discountedSubtotal >= freeThreshold
      ? 0
      : baseShipping;

  const taxRate = Number(db.settings.tax_rate_percent ?? 12);
  const taxAmount = Math.round((discountedSubtotal * taxRate) / 100);
  const total = discountedSubtotal + shippingFee + taxAmount;

  return {
    validatedItems,
    appliedCoupon,
    quote: {
      subtotal,
      discount,
      shipping_fee: shippingFee,
      tax_amount: taxAmount,
      total,
      coupon_code: appliedCoupon ? appliedCoupon.code : null,
      coupon_message: couponMessage,
    },
  };
}
