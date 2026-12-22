import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { z } from 'zod';

import {
  
  UPLOAD_DIR,
  calculateQuote,
  enrichProduct,
  generateToken,
  hashPassword,
  hashToken,
  loadDb,
  sanitizeUser,
  saveDb,
  verifyPassword,
} from './server/store.ts';
import type { StoredUser } from './server/store.ts';
import { supabase } from './server/supabase.ts';

const app = express();
app.set('trust proxy', 1);

const SESSION_COOKIE = 'solera_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

app.use(
  express.json({
    limit: '6mb',
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

function parseCookies(header?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

function setSessionCookie(req: express.Request, res: express.Response, token: string) {
  const isHttps =
    req.secure ||
    String(req.headers['x-forwarded-proto'] || '').includes('https');
  const attrs = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: express.Request, res: express.Response) {
  const isHttps =
    req.secure ||
    String(req.headers['x-forwarded-proto'] || '').includes('https');
  const attrs = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

async function getAuthenticatedUser(req: express.Request): Promise<{
  user: StoredUser | null;
  tokenHash: string | null;
  viaCookie: boolean;
}> {
  const authHeader = req.headers.authorization;
  let token = '';
  let viaCookie = false;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies[SESSION_COOKIE]) { token = cookies[SESSION_COOKIE]; viaCookie = true; }
  }
  if (!token) return { user: null, tokenHash: null, viaCookie: false };
  const tokenHash = hashToken(token);
  const { data: session, error: sessionError } = await supabase
    .from('sessions').select('token_hash,user_id,expires_at')
    .eq('token_hash', tokenHash).gt('expires_at', new Date().toISOString()).maybeSingle();
  if (sessionError) throw sessionError;
  if (!session) return { user: null, tokenHash: null, viaCookie };
  const { data: user, error: userError } = await supabase
    .from('users').select('*').eq('id', session.user_id).maybeSingle();
  if (userError) throw userError;
  return { user: user as StoredUser | null, tokenHash, viaCookie };
}

function verifyMutationCsrf(
  req: express.Request,
  res: express.Response,
  viaCookie: boolean
): boolean {
  if (!viaCookie) return true;
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return true;
  }
  const customHeader = req.headers['x-requested-with'];
  if (customHeader === 'solera-web') return true;
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(String(origin)).host;
      if (originHost === String(host).split(',')[0].trim()) {
        return true;
      }
    } catch {
      // fall through to deny
    }
  }
  res.status(403).json({ error: 'Cross-site request rejected.' });
  return false;
}

async function requireAuth(
  req: express.Request, res: express.Response, next: express.NextFunction
) {
  try {
    const { user, tokenHash, viaCookie } = await getAuthenticatedUser(req);
    if (!user) { res.status(401).json({ error: 'Please sign in to continue.' }); return; }
    if (!verifyMutationCsrf(req, res, viaCookie)) return;
    (req as any).user = user; (req as any).tokenHash = tokenHash; next();
  } catch (error) {
    console.error('Authentication lookup failed:', error);
    res.status(500).json({ error: 'Unable to verify your session.' });
  }
}

async function requireAdmin(
  req: express.Request, res: express.Response, next: express.NextFunction
) {
  try {
    const { user, tokenHash, viaCookie } = await getAuthenticatedUser(req);
    if (!user) { res.status(401).json({ error: 'Administrator sign-in required.' }); return; }
    if (!verifyMutationCsrf(req, res, viaCookie)) return;
    if (user.role !== 'admin') { res.status(403).json({ error: 'Administrator privileges required.' }); return; }
    (req as any).user = user; (req as any).tokenHash = tokenHash; next();
  } catch (error) {
    console.error('Admin authentication lookup failed:', error);
    res.status(500).json({ error: 'Unable to verify administrator session.' });
  }
}

async function issueSession(req: express.Request, res: express.Response, userId: string): Promise<string> {
  const rawToken = generateToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  const { error } = await supabase.from('sessions').insert({
    token_hash: tokenHash, user_id: userId, created_at: new Date().toISOString(), expires_at: expiresAt
  });
  if (error) throw error;
  setSessionCookie(req, res, rawToken);
  return rawToken;
}

async function hasSupabaseAdminConfigured(): Promise<boolean> {
  const { data, error } = await supabase.from('users').select('id').eq('role', 'admin').limit(1);
  if (error) throw error;
  return Boolean(data?.length);
}

function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function safeImageUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/api/uploads/')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

// Serve uploaded images safely with path confinement
app.get('/api/uploads/:filename', (req, res) => {
  const rawName = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9._-]+$/.test(rawName)) {
    res.status(400).json({ error: 'Invalid filename.' });
    return;
  }
  const resolved = path.resolve(UPLOAD_DIR, rawName);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  if (!fs.existsSync(resolved)) {
    res.status(404).json({ error: 'File not found.' });
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(resolved);
});

// ========================
// PUBLIC STOREFRONT & META
// ========================

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Temporary Supabase connection check
app.get('/api/supabase-test', async (_req, res) => {
  const { data, error } = await supabase
    .from('products')
    .select('id')
    .limit(1);

  if (error) {
    res.status(500).json({
      connected: false,
      error: error.message,
    });
    return;
  }

  res.json({
    connected: true,
    message: 'Supabase connection successful',
    rows: data?.length ?? 0,
  });
});

async function loadSupabaseCatalog() {
  const [categoryResult, collectionResult, productResult, variantResult, imageResult, linkResult, reviewResult] = await Promise.all([
    supabase.from('categories').select('id,name,data'),
    supabase.from('collections').select('id,name,data'),
    supabase.from('products').select('id,name,description,price,stock,category_id,data'),
    supabase.from('product_variants').select('id,product_id,data'),
    supabase.from('product_images').select('id,product_id,image_url,alt_text,display_order,focal_point'),
    supabase.from('collection_products').select('collection_id,product_id'),
    supabase.from('reviews').select('id,product_id,user_id,rating,comment,status,created_at,data'),
  ]);

  const results = [categoryResult, collectionResult, productResult, variantResult, imageResult, linkResult, reviewResult];
  const failed = results.find((result) => result.error);
  if (failed?.error) throw failed.error;

  const categories = (categoryResult.data || []).map((row: any) => ({
    ...(row.data || {}), id: row.id, name: row.name,
  }));
  const collections = (collectionResult.data || []).map((row: any) => ({
    ...(row.data || {}), id: row.id, name: row.name,
  }));
  const variants = variantResult.data || [];
  const images = imageResult.data || [];
  const links = linkResult.data || [];
  const products = (productResult.data || []).map((row: any) => ({
    ...(row.data || {}),
    id: row.id,
    name: row.name,
    description: row.description,
    price: row.price,
    category_id: row.category_id,
    variants: variants
      .filter((variant: any) => variant.product_id === row.id)
      .map((variant: any) => ({ ...(variant.data || {}), id: variant.id, product_id: variant.product_id })),
    images: images
      .filter((image: any) => image.product_id === row.id)
      .sort((a: any, b: any) => Number(a.display_order || 0) - Number(b.display_order || 0)),
    collection_ids: links
      .filter((link: any) => link.product_id === row.id)
      .map((link: any) => link.collection_id),
  }));
  const reviews = (reviewResult.data || []).map((row: any) => ({
    ...(row.data || {}),
    id: row.id,
    product_id: row.product_id,
    user_id: row.user_id,
    rating: row.rating,
    review_text: row.comment,
    approved: row.status === 'approved',
    created_at: row.created_at,
  }));

  return { categories, collections, products, reviews };
}

function enrichCatalogProduct(products: any[], reviews: any[], product: any) {
  const approvedReviews = reviews.filter(
    (review: any) => review.product_id === product.id && review.approved
  );
  const reviewCount = approvedReviews.length;
  const averageRating = reviewCount > 0
    ? Math.round((approvedReviews.reduce((sum: number, review: any) => sum + Number(review.rating), 0) / reviewCount) * 10) / 10
    : 0;
  return { ...product, average_rating: averageRating, review_count: reviewCount };
}

app.get('/api/bootstrap', async (req, res) => {
  try {
    const db = loadDb();
    const catalog = await loadSupabaseCatalog();
    const { user } = await getAuthenticatedUser(req);
    const adminConfigured = await hasSupabaseAdminConfigured();
    const publicSettings = {
      ...db.settings,
      razorpay_configured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      razorpay_key_id: process.env.RAZORPAY_KEY_ID || null,
    };
    res.json({
      settings: publicSettings,
      categories: catalog.categories.filter((category: any) => category.active),
      collections: catalog.collections.filter((collection: any) => collection.active),
      admin_setup_required: !adminConfigured,
      user: user ? sanitizeUser(user) : null,
    });
  } catch (error) {
    console.error('Supabase bootstrap error:', error);
    res.status(500).json({ error: 'Unable to load store information.' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const db = await loadSupabaseCatalog();
    let items = db.products
      .filter((product: any) => product.active)
      .map((product: any) => enrichCatalogProduct(db.products, db.reviews, product));

    const q = String(req.query.q || '').trim().toLowerCase();
    const family = String(req.query.family || '').trim().toLowerCase();
    const mood = String(req.query.mood || '').trim().toLowerCase();
    const collectionSlug = String(req.query.collection || '').trim().toLowerCase();
    const categorySlug = String(req.query.category || '').trim().toLowerCase();
    const size = String(req.query.size || '').trim().toLowerCase();
    const availability = String(req.query.availability || '').trim().toLowerCase();
    const minPrice = Number(req.query.minPrice);
    const maxPrice = Number(req.query.maxPrice);
    const minRating = Number(req.query.minRating);
    const featured = req.query.featured === 'true';
    const bestseller = req.query.bestseller === 'true';
    const sort = String(req.query.sort || 'featured');

    if (q) items = items.filter((product: any) => [product.name, product.short_description, product.description, product.fragrance_family, product.top_notes, product.middle_notes, product.base_notes, ...(product.moods || [])].join(' ').toLowerCase().includes(q));
    if (family) items = items.filter((product: any) => String(product.fragrance_family).toLowerCase() === family);
    if (mood) items = items.filter((product: any) => (product.moods || []).some((value: string) => value.toLowerCase() === mood));
    if (collectionSlug) {
      const collection = db.collections.find((item: any) => item.slug.toLowerCase() === collectionSlug);
      items = collection ? items.filter((product: any) => (product.collection_ids || []).includes(collection.id)) : [];
    }
    if (categorySlug) {
      const category = db.categories.find((item: any) => item.slug.toLowerCase() === categorySlug);
      if (category) items = items.filter((product: any) => product.category_id === category.id);
    }
    if (size) items = items.filter((product: any) => (product.variants || []).some((variant: any) => variant.active && String(variant.size).toLowerCase() === size));
    if (availability === 'in-stock') items = items.filter((product: any) => (product.variants || []).some((variant: any) => variant.active && variant.stock_quantity > 0));
    if (Number.isFinite(minPrice) && minPrice > 0) items = items.filter((product: any) => Number(product.price) >= minPrice);
    if (Number.isFinite(maxPrice) && maxPrice > 0) items = items.filter((product: any) => Number(product.price) <= maxPrice);
    if (Number.isFinite(minRating) && minRating > 0) items = items.filter((product: any) => Number(product.average_rating) >= minRating);
    if (featured) items = items.filter((product: any) => product.featured);
    if (bestseller) items = items.filter((product: any) => product.bestseller);

    switch (sort) {
      case 'price-asc': items.sort((a: any, b: any) => Number(a.price) - Number(b.price)); break;
      case 'price-desc': items.sort((a: any, b: any) => Number(b.price) - Number(a.price)); break;
      case 'newest': items.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()); break;
      case 'rating': items.sort((a: any, b: any) => Number(b.average_rating) - Number(a.average_rating)); break;
      default: items.sort((a: any, b: any) => Number(b.featured) - Number(a.featured) || Number(b.bestseller) - Number(a.bestseller));
    }
    res.json({ products: items, total: items.length });
  } catch (error) {
    console.error('Supabase products error:', error);
    res.status(500).json({ error: 'Unable to load products.' });
  }
});

app.get('/api/products/:slug', async (req, res) => {
  try {
    const db = await loadSupabaseCatalog();
    const product = db.products.find((item: any) => item.slug === req.params.slug && item.active);
    if (!product) return res.status(404).json({ error: 'Candle not found.' });
    const enriched = enrichCatalogProduct(db.products, db.reviews, product);
    const reviews = db.reviews
      .filter((review: any) => review.product_id === product.id && review.approved)
      .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    const related = db.products
      .filter((item: any) => item.active && item.id !== product.id && (item.fragrance_family === product.fragrance_family || (item.collection_ids || []).some((id: string) => (product.collection_ids || []).includes(id))))
      .slice(0, 4)
      .map((item: any) => enrichCatalogProduct(db.products, db.reviews, item));
    res.json({ product: enriched, reviews, related });
  } catch (error) {
    console.error('Supabase product detail error:', error);
    res.status(500).json({ error: 'Unable to load this candle.' });
  }
});

app.get('/api/collections', async (_req, res) => {
  try {
    const db = await loadSupabaseCatalog();
    const collections = db.collections
      .filter((collection: any) => collection.active)
      .map((collection: any) => ({
        ...collection,
        product_count: db.products.filter((product: any) => product.active && (product.collection_ids || []).includes(collection.id)).length,
      }));
    res.json({ collections });
  } catch (error) {
    console.error('Supabase collections error:', error);
    res.status(500).json({ error: 'Unable to load collections.' });
  }
});

app.get('/api/collections/:slug', async (req, res) => {
  try {
    const db = await loadSupabaseCatalog();
    const collection = db.collections.find((item: any) => item.slug === req.params.slug && item.active);
    if (!collection) return res.status(404).json({ error: 'Collection not found.' });
    const products = db.products
      .filter((product: any) => product.active && (product.collection_ids || []).includes(collection.id))
      .map((product: any) => enrichCatalogProduct(db.products, db.reviews, product));
    res.json({ collection, products });
  } catch (error) {
    console.error('Supabase collection detail error:', error);
    res.status(500).json({ error: 'Unable to load this collection.' });
  }
});

app.get('/api/reviews/featured', async (_req, res) => {
  try {
    const db = await loadSupabaseCatalog();
    const reviews = db.reviews
      .filter((review: any) => review.approved)
      .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 6)
      .map((review: any) => {
        const product = db.products.find((item: any) => item.id === review.product_id);
        return { ...review, product_name: product?.name || 'SOLÉRA Candle', product_slug: product?.slug || '' };
      });
    res.json({ reviews });
  } catch (error) {
    console.error('Supabase featured reviews error:', error);
    res.status(500).json({ error: 'Unable to load reviews.' });
  }
});

// Newsletter
app.post('/api/newsletter', (req, res) => {
  const parsed = z
    .object({ email: z.string().trim().email('Please enter a valid email address.') })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid email.' });
    return;
  }
  const db = loadDb();
  const email = parsed.data.email.toLowerCase();
  const existing = db.newsletter_subscribers.find((s) => s.email === email);
  if (existing) {
    existing.active = true;
  } else {
    db.newsletter_subscribers.push({
      id: `sub-${crypto.randomUUID()}`,
      email,
      subscribed_at: new Date().toISOString(),
      active: true,
    });
  }
  saveDb(db);
  res.json({ ok: true, message: 'Thank you for joining the SOLÉRA journal.' });
});

// Contact form
app.post('/api/contact', (req, res) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2),
      email: z.string().trim().email(),
      subject: z.string().trim().min(2),
      message: z.string().trim().min(10),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all fields with valid details.' });
    return;
  }
  res.json({
    ok: true,
    message: 'Your note has been received by our studio concierge.',
  });
});

// Scent Finder quiz recommendations
app.post('/api/scent-finder', async (req, res) => {
  const schema = z.object({
    atmosphere: z.string().min(1),
    family: z.string().min(1),
    time: z.string().min(1),
    intensity: z.string().min(1),
    budget: z.string().min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please answer all five questions.' });
    return;
  }
  const answers = parsed.data;
  const db = loadDb();
  const { user } = await getAuthenticatedUser(req);

  const atmosphereToMoods: Record<string, string[]> = {
    calm: ['Relax', 'Unwind'],
    energetic: ['Refresh', 'Focus', 'Celebrate'],
    romantic: ['Romance', 'Unwind'],
    refreshing: ['Refresh', 'Relax'],
  };
  const desiredMoods = atmosphereToMoods[answers.atmosphere.toLowerCase()] || [];

  const maxBudget =
    answers.budget === 'under-1600'
      ? 1600
      : answers.budget === '1600-2200'
      ? 2400
      : 10000;

  const scored = db.products
    .filter((p) => p.active && p.fragrance_family !== 'Gift Sets')
    .map((p) => {
      let score = 0;
      const reasons: string[] = [];
      if (p.fragrance_family.toLowerCase() === answers.family.toLowerCase()) {
        score += 4;
        reasons.push(`matches your ${answers.family} preference`);
      }
      const moodHits = (p.moods || []).filter((m: string) =>
        desiredMoods.includes(m)
      );
      if (moodHits.length > 0) {
        score += 3;
        reasons.push(`suits a ${answers.atmosphere} atmosphere`);
      }
      if (
        (p.occasion || []).some(
          (o: string) => o.toLowerCase() === answers.time.toLowerCase()
        )
      ) {
        score += 2;
        reasons.push(`composed for ${answers.time.toLowerCase()} rituals`);
      }
      if (p.intensity.toLowerCase() === answers.intensity.toLowerCase()) {
        score += 2;
        reasons.push(`${answers.intensity.toLowerCase()} fragrance throw`);
      }
      if (Number(p.price) <= maxBudget) {
        score += 1;
      }
      if (p.bestseller) {
        score += 0.5;
      }
      return {
        product: enrichProduct(db, p),
        score,
        explanation:
          reasons.length > 0
            ? `Chosen because it ${reasons.slice(0, 3).join(', ')}.`
            : 'Balanced signature blend tailored to your space.',
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const resultRecord = {
    id: `quiz-${crypto.randomUUID()}`,
    user_id: user ? user.id : null,
    answers,
    recommended_product_ids: scored.map((s) => s.product.id),
    created_at: new Date().toISOString(),
  };
  const { error: quizSaveError } = await supabase.from('scent_quiz_results').insert({
    id: resultRecord.id, user_id: resultRecord.user_id, answers: resultRecord.answers,
    recommended_product_ids: resultRecord.recommended_product_ids, created_at: resultRecord.created_at, data: resultRecord
  });
  if (quizSaveError) {
    console.error('Scent quiz save failed:', quizSaveError);
    res.status(500).json({ error: 'Unable to save your scent quiz result.' });
    return;
  }
  res.json({ recommendations: scored, saved: Boolean(user) });
});

// ========================
// AUTHENTICATION & SETUP
// ========================

app.get('/api/auth/me', async (req, res) => {
  try {
    const { user } = await getAuthenticatedUser(req);
    res.json({ user: user ? sanitizeUser(user) : null, admin_setup_required: !(await hasSupabaseAdminConfigured()) });
  } catch (error) {
    console.error('Auth status lookup failed:', error);
    res.status(500).json({ error: 'Unable to load account status.' });
  }
});

app.post('/api/auth/signup', async (req, res) => {
  const parsed = z.object({
    full_name: z.string().trim().min(2, 'Full name is required.'),
    email: z.string().trim().email('Please enter a valid email address.'),
    phone: z.string().trim().optional().default(''),
    password: z.string().min(8, 'Password must be at least 8 characters long.'),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid signup input.' }); return; }
  const email = parsed.data.email.toLowerCase();
  try {
    const { data: existing, error: lookupError } = await supabase.from('users').select('id').eq('email', email).maybeSingle();
    if (lookupError) throw lookupError;
    if (existing) { res.status(409).json({ error: 'An account with this email already exists.' }); return; }
    const now = new Date().toISOString();
    const user: StoredUser = { id: `usr-${crypto.randomUUID()}`, email, full_name: parsed.data.full_name, phone: parsed.data.phone, role: 'customer', password_hash: hashPassword(parsed.data.password), email_verified: false, created_at: now, updated_at: now };
    const { error } = await supabase.from('users').insert(user);
    if (error) { if (error.code === '23505') { res.status(409).json({ error: 'An account with this email already exists.' }); return; } throw error; }
    const token = await issueSession(req, res, user.id);
    res.status(201).json({ user: sanitizeUser(user), token });
  } catch (error) { console.error('Signup failed:', error); res.status(500).json({ error: 'Unable to create your account.' }); }
});

app.post('/api/auth/login', async (req, res) => {
  const parsed = z.object({ email: z.string().trim().email(), password: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Please enter a valid email and password.' }); return; }
  try {
    const { data: user, error } = await supabase.from('users').select('*').eq('email', parsed.data.email.toLowerCase()).maybeSingle();
    if (error) throw error;
    if (!user || !verifyPassword(parsed.data.password, user.password_hash)) { res.status(401).json({ error: 'Incorrect email or password.' }); return; }
    const token = await issueSession(req, res, user.id);
    res.json({ user: sanitizeUser(user as StoredUser), token });
  } catch (error) { console.error('Login failed:', error); res.status(500).json({ error: 'Unable to sign in right now.' }); }
});

app.post('/api/auth/setup-admin', async (req, res) => {
  try {
    if (await hasSupabaseAdminConfigured()) { res.status(403).json({ error: 'An administrator account has already been configured.' }); return; }
    const parsed = z.object({ full_name: z.string().trim().min(2), email: z.string().trim().email(), password: z.string().min(8, 'Password must be at least 8 characters.'), setup_code: z.string().trim().optional() }).safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid setup input.' }); return; }
    const envSetupCode = process.env.ADMIN_SETUP_CODE?.trim();
    if (envSetupCode && parsed.data.setup_code !== envSetupCode) { res.status(403).json({ error: 'Invalid admin setup code.' }); return; }
    const now = new Date().toISOString();
    const user: StoredUser = { id: `usr-${crypto.randomUUID()}`, email: parsed.data.email.toLowerCase(), full_name: parsed.data.full_name, phone: '', role: 'admin', password_hash: hashPassword(parsed.data.password), email_verified: true, created_at: now, updated_at: now };
    const { error } = await supabase.from('users').insert(user);
    if (error) throw error;
    const token = await issueSession(req, res, user.id);
    res.status(201).json({ user: sanitizeUser(user), token });
  } catch (error) { console.error('Admin setup failed:', error); res.status(500).json({ error: 'Unable to configure administrator account.' }); }
});

app.post('/api/auth/logout', async (req, res) => {
  try {
    const { tokenHash } = await getAuthenticatedUser(req);
    if (tokenHash) { const { error } = await supabase.from('sessions').delete().eq('token_hash', tokenHash); if (error) throw error; }
    clearSessionCookie(req, res); res.json({ ok: true });
  } catch (error) { console.error('Logout failed:', error); res.status(500).json({ error: 'Unable to sign out.' }); }
});

app.post('/api/auth/forgot-password', async (req, res) => {
  const parsed = z.object({ email: z.string().trim().email() }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Please enter a valid email address.' }); return; }
  try {
    const email = parsed.data.email.toLowerCase();
    const { data: user, error } = await supabase.from('users').select('id').eq('email', email).maybeSingle();
    if (error) throw error;
    if (user) {
      const resetToken = generateToken(); const tokenHash = hashToken(resetToken);
      await supabase.from('password_resets').delete().eq('email', email);
      const { error: insertError } = await supabase.from('password_resets').insert({ token_hash: tokenHash, email, expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString() });
      if (insertError) throw insertError;
      // Reset delivery is not configured yet; never expose the raw token in this response.
    }
    res.json({ ok: true, message: 'If an account matches this email, password reset instructions have been prepared.' });
  } catch (error) { console.error('Password reset request failed:', error); res.status(500).json({ error: 'Unable to prepare password reset.' }); }
});

app.put('/api/account/profile', requireAuth, async (req, res) => {
  const parsed = z.object({ full_name: z.string().trim().min(2), phone: z.string().trim().max(24).optional().default('') }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Please enter valid profile details.' }); return; }
  const userId = (req as any).user.id;
  const { data: user, error } = await supabase.from('users').update({ full_name: parsed.data.full_name, phone: parsed.data.phone, updated_at: new Date().toISOString() }).eq('id', userId).select('*').maybeSingle();
  if (error) { console.error('Profile update failed:', error); res.status(500).json({ error: 'Unable to update profile.' }); return; }
  if (!user) { res.status(404).json({ error: 'Account not found.' }); return; }
  res.json({ user: sanitizeUser(user as StoredUser) });
});

app.get('/api/account/addresses', requireAuth, async (req, res) => {
  const { data, error } = await supabase.from('addresses').select('*').eq('user_id', (req as any).user.id).order('id');
  if (error) { console.error('Address list failed:', error); res.status(500).json({ error: 'Unable to load addresses.' }); return; }
  res.json({ addresses: data || [] });
});

app.post('/api/account/addresses', requireAuth, async (req, res) => {
  const parsed = z.object({ recipient_name: z.string().trim().min(2), phone: z.string().trim().min(7), address_line: z.string().trim().min(5), city: z.string().trim().min(2), state: z.string().trim().min(2), postal_code: z.string().trim().min(4), is_default: z.boolean().optional().default(false) }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Please complete all required address fields.' }); return; }
  const userId = (req as any).user.id;
  try {
    if (parsed.data.is_default) { const { error } = await supabase.from('addresses').update({ is_default: false }).eq('user_id', userId); if (error) throw error; }
    const address = { id: `addr-${crypto.randomUUID()}`, user_id: userId, ...parsed.data, data: parsed.data };
    const { error } = await supabase.from('addresses').insert(address); if (error) throw error;
    res.status(201).json({ address });
  } catch (error) { console.error('Address create failed:', error); res.status(500).json({ error: 'Unable to save address.' }); }
});

app.delete('/api/account/addresses/:id', requireAuth, async (req, res) => {
  const { error } = await supabase.from('addresses').delete().eq('id', req.params.id).eq('user_id', (req as any).user.id);
  if (error) { console.error('Address delete failed:', error); res.status(500).json({ error: 'Unable to delete address.' }); return; }
  res.json({ ok: true });
});

app.get('/api/account/quiz-results', requireAuth, (req, res) => {
  const db = loadDb();
  const userId = (req as any).user.id;
  const results = db.scent_quiz_results
    .filter((r) => r.user_id === userId)
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  res.json({ results });
});

// ========================
// CART + WISHLIST + CHECKOUT + ORDERS (SUPABASE)
// ========================

async function loadCommerceContext() {
  const [catalog, couponResult] = await Promise.all([
    loadSupabaseCatalog(),
    supabase.from('coupons').select('id,code,data'),
  ]);
  if (couponResult.error) throw couponResult.error;
  const coupons = (couponResult.data || []).map((row: any) => ({
    ...(row.data || {}), id: row.id, code: row.code,
  }));
  const localSettings = loadDb().settings;

const db = {
  ...catalog,
  coupons,
  coupon_redemptions: [] as any[],
  settings: localSettings,
};

return db;
}

async function getOrCreateCart(userId: string) {
  const { data: existing, error: findError } = await supabase
    .from('carts').select('*').eq('user_id', userId).maybeSingle();
  if (findError) throw findError;
  if (existing) return existing;
  const cart = { id: `cart-${crypto.randomUUID()}`, user_id: userId, updated_at: new Date().toISOString(), data: {} };
  const { data, error } = await supabase.from('carts').insert(cart).select('*').single();
  if (error) throw error;
  return data;
}

async function hydrateSupabaseCart(userId: string) {
  const cart = await getOrCreateCart(userId);
  const [{ data: rows, error: itemError }, catalog] = await Promise.all([
    supabase.from('cart_items').select('*').eq('cart_id', cart.id),
    loadSupabaseCatalog(),
  ]);
  if (itemError) throw itemError;
  const items = (rows || []).map((row: any) => {
    const product = catalog.products.find((p: any) => p.id === row.product_id && p.active);
    const variant = product?.variants.find((v: any) => v.id === row.variant_id && v.active);
    if (!product || !variant) return null;
    return { id: row.id, product_id: row.product_id, variant_id: row.variant_id, quantity: row.quantity,
      product: enrichCatalogProduct(catalog.products, catalog.reviews, product), variant,
      line_total: Number(variant.price) * Number(row.quantity) };
  }).filter(Boolean) as any[];
  return { items, subtotal: items.reduce((sum, item) => sum + item.line_total, 0), item_count: items.reduce((sum, item) => sum + item.quantity, 0) };
}

app.get('/api/cart', requireAuth, async (req, res) => {
  try { res.json(await hydrateSupabaseCart((req as any).user.id)); }
  catch (error) { console.error('Cart load failed:', error); res.status(500).json({ error: 'Unable to load your cart.' }); }
});

app.post('/api/cart/items', requireAuth, async (req, res) => {
  const parsed = z.object({ product_id: z.string().min(1), variant_id: z.string().min(1), quantity: z.number().int().min(1).max(20).default(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid cart item.' });
  try {
    const userId = (req as any).user.id;
    const catalog = await loadSupabaseCatalog();
    const product = catalog.products.find((p: any) => p.id === parsed.data.product_id && p.active);
    const variant = product?.variants.find((v: any) => v.id === parsed.data.variant_id && v.active);
    if (!product || !variant) return res.status(404).json({ error: 'Product variant unavailable.' });
    if (Number(variant.stock_quantity) < 1) return res.status(400).json({ error: 'This candle size is currently out of stock.' });
    const cart = await getOrCreateCart(userId);
    const { data: existing, error: findError } = await supabase.from('cart_items').select('*').eq('cart_id', cart.id).eq('product_id', parsed.data.product_id).eq('variant_id', parsed.data.variant_id).maybeSingle();
    if (findError) throw findError;
    const quantity = Math.min(Number(variant.stock_quantity), Number(existing?.quantity || 0) + parsed.data.quantity);
    if (existing) {
      const { error } = await supabase.from('cart_items').update({ quantity }).eq('id', existing.id); if (error) throw error;
    } else {
      const { error } = await supabase.from('cart_items').insert({ id: `ci-${crypto.randomUUID()}`, cart_id: cart.id, product_id: parsed.data.product_id, variant_id: parsed.data.variant_id, quantity, data: {} }); if (error) throw error;
    }
    const { error: updateError } = await supabase.from('carts').update({ updated_at: new Date().toISOString() }).eq('id', cart.id); if (updateError) throw updateError;
    res.json(await hydrateSupabaseCart(userId));
  } catch (error) { console.error('Cart add failed:', error); res.status(500).json({ error: 'Unable to update your cart.' }); }
});

app.post('/api/cart/merge', requireAuth, async (req, res) => {
  const parsed = z.object({ items: z.array(z.object({ product_id: z.string(), variant_id: z.string(), quantity: z.number().int().min(1).max(20) }) ) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid merge payload.' });
  try {
    const userId = (req as any).user.id; const cart = await getOrCreateCart(userId); const catalog = await loadSupabaseCatalog();
    for (const incoming of parsed.data.items) {
      const product = catalog.products.find((p: any) => p.id === incoming.product_id && p.active);
      const variant = product?.variants.find((v: any) => v.id === incoming.variant_id && v.active);
      if (!product || !variant || Number(variant.stock_quantity) < 1) continue;
      const { data: existing, error } = await supabase.from('cart_items').select('*').eq('cart_id', cart.id).eq('product_id', incoming.product_id).eq('variant_id', incoming.variant_id).maybeSingle();
      if (error) throw error;
      const quantity = Math.min(Number(variant.stock_quantity), Number(existing?.quantity || 0) + incoming.quantity);
      if (existing) { const { error: updateError } = await supabase.from('cart_items').update({ quantity }).eq('id', existing.id); if (updateError) throw updateError; }
      else { const { error: insertError } = await supabase.from('cart_items').insert({ id: `ci-${crypto.randomUUID()}`, cart_id: cart.id, product_id: incoming.product_id, variant_id: incoming.variant_id, quantity, data: {} }); if (insertError) throw insertError; }
    }
    await supabase.from('carts').update({ updated_at: new Date().toISOString() }).eq('id', cart.id);
    res.json(await hydrateSupabaseCart(userId));
  } catch (error) { console.error('Cart merge failed:', error); res.status(500).json({ error: 'Unable to merge your cart.' }); }
});

app.put('/api/cart/items/:id', requireAuth, async (req, res) => {
  const parsed = z.object({ quantity: z.number().int().min(1).max(20) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Quantity must be between 1 and 20.' });
  try {
    const userId = (req as any).user.id; const cart = await getOrCreateCart(userId);
    const { data: item, error } = await supabase.from('cart_items').select('*').eq('id', req.params.id).eq('cart_id', cart.id).maybeSingle();
    if (error) throw error; if (!item) return res.status(404).json({ error: 'Cart item not found.' });
    const catalog = await loadSupabaseCatalog(); const product = catalog.products.find((p: any) => p.id === item.product_id); const variant = product?.variants.find((v: any) => v.id === item.variant_id);
    if (!variant) return res.status(404).json({ error: 'Variant not found.' });
    const quantity = Math.min(Number(variant.stock_quantity), parsed.data.quantity);
    const { error: updateError } = await supabase.from('cart_items').update({ quantity }).eq('id', item.id); if (updateError) throw updateError;
    res.json(await hydrateSupabaseCart(userId));
  } catch (error) { console.error('Cart update failed:', error); res.status(500).json({ error: 'Unable to update cart item.' }); }
});

app.delete('/api/cart/items/:id', requireAuth, async (req, res) => {
  try {
    const cart = await getOrCreateCart((req as any).user.id);
    const { error } = await supabase.from('cart_items').delete().eq('id', req.params.id).eq('cart_id', cart.id);
    if (error) throw error; res.json(await hydrateSupabaseCart((req as any).user.id));
  } catch (error) { console.error('Cart item removal failed:', error); res.status(500).json({ error: 'Unable to remove cart item.' }); }
});

app.get('/api/wishlist', requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.id;
    const [{ data, error }, catalog] = await Promise.all([supabase.from('wishlists').select('*').eq('user_id', userId).order('created_at', { ascending: false }), loadSupabaseCatalog()]);
    if (error) throw error;
    const items = (data || []).map((row: any) => { const product = catalog.products.find((p: any) => p.id === row.product_id && p.active); return product ? { ...row, product: enrichCatalogProduct(catalog.products, catalog.reviews, product) } : null; }).filter(Boolean);
    res.json({ items });
  } catch (error) { console.error('Wishlist load failed:', error); res.status(500).json({ error: 'Unable to load wishlist.' }); }
});

app.post('/api/wishlist/toggle', requireAuth, async (req, res) => {
  const parsed = z.object({ product_id: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Product ID required.' });
  try {
    const userId = (req as any).user.id; const catalog = await loadSupabaseCatalog();
    if (!catalog.products.some((p: any) => p.id === parsed.data.product_id && p.active)) return res.status(404).json({ error: 'Product not found.' });
    const { data: existing, error } = await supabase.from('wishlists').select('id').eq('user_id', userId).eq('product_id', parsed.data.product_id).maybeSingle();
    if (error) throw error; let added = false;
    if (existing) { const { error: deleteError } = await supabase.from('wishlists').delete().eq('id', existing.id); if (deleteError) throw deleteError; }
    else { const { error: insertError } = await supabase.from('wishlists').insert({ id: `wish-${crypto.randomUUID()}`, user_id: userId, product_id: parsed.data.product_id }); if (insertError) throw insertError; added = true; }
    const { data } = await supabase.from('wishlists').select('*').eq('user_id', userId);
    const items = (data || []).map((row: any) => { const product = catalog.products.find((p: any) => p.id === row.product_id && p.active); return product ? { ...row, product: enrichCatalogProduct(catalog.products, catalog.reviews, product) } : null; }).filter(Boolean);
    res.json({ added, items });
  } catch (error) { console.error('Wishlist toggle failed:', error); res.status(500).json({ error: 'Unable to update wishlist.' }); }
});

app.post('/api/checkout/quote', async (req, res) => {
  const parsed = z.object({ items: z.array(z.object({ product_id: z.string(), variant_id: z.string(), quantity: z.number().int().min(1).max(20) })).min(1), coupon_code: z.string().optional().nullable() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Your bag appears empty or invalid.' });
  try {
    const db = await loadCommerceContext(); const { user } = await getAuthenticatedUser(req);
    const { quote } = calculateQuote(db as any, parsed.data.items, parsed.data.coupon_code, user?.id || null);
    res.json({ quote });
  } catch (error: any) { res.status(400).json({ error: error?.message || 'Unable to calculate order total.' }); }
});

app.post('/api/orders', async (req, res) => {
  const parsed = z.object({ items: z.array(z.object({ product_id: z.string(), variant_id: z.string(), quantity: z.number().int().min(1).max(20) })).min(1), coupon_code: z.string().optional().nullable(), payment_method: z.enum(['razorpay', 'cod']), shipping_address: z.object({ recipient_name: z.string().trim().min(2), email: z.string().trim().email(), phone: z.string().trim().min(7), address_line: z.string().trim().min(5), city: z.string().trim().min(2), state: z.string().trim().min(2), postal_code: z.string().trim().min(4), notes: z.string().trim().max(300).optional().default('') }) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please complete all required checkout fields.' });
  try {
    const db = await loadCommerceContext(); const { user, viaCookie } = await getAuthenticatedUser(req);
    if (user && !verifyMutationCsrf(req, res, viaCookie)) return;
    const localSettings = loadDb().settings;
    if (parsed.data.payment_method === 'cod' && !localSettings.cod_enabled) return res.status(400).json({ error: 'Cash on delivery is currently unavailable.' });
    const { validatedItems, appliedCoupon, quote } = calculateQuote(db as any, parsed.data.items, parsed.data.coupon_code, user?.id || null);
    const now = new Date().toISOString(); const orderId = `ord-${crypto.randomUUID()}`;
    const { count, error: countError } = await supabase.from('orders').select('id', { count: 'exact', head: true }); if (countError) throw countError;
    const orderNumber = `SLR-${String(1041 + (count || 0)).padStart(4, '0')}`;
    const razorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
    const orderItems = validatedItems.map((item: any) => ({ id: `oi-${crypto.randomUUID()}`, order_id: orderId, product_id: item.product.id, variant_id: item.variant.id, product_name_snapshot: item.product.name, variant_snapshot: `${item.variant.variant_name} (${item.variant.size})`, image_snapshot: item.product.images?.[0]?.image_url || '', unit_price: Number(item.variant.price), quantity: item.quantity, line_total: item.line_total }));
    const paymentStatus = parsed.data.payment_method === 'cod' ? 'pending' : razorpayConfigured ? 'pending' : 'test_pending';
    const order = { id: orderId, user_id: user?.id || null, order_number: orderNumber, subtotal: quote.subtotal, discount: quote.discount, shipping_fee: quote.shipping_fee, tax_amount: quote.tax_amount, total: quote.total, coupon_code: quote.coupon_code, payment_method: parsed.data.payment_method, payment_status: paymentStatus, order_status: parsed.data.payment_method === 'cod' ? 'confirmed' : 'pending', shipping_address_snapshot: parsed.data.shipping_address, tracking_number: null, razorpay_order_id: null, created_at: now, updated_at: now, items: orderItems };
    const { error: orderError } = await supabase.from('orders').insert({ id: orderId, user_id: user?.id || null, status: order.order_status, total: quote.total, created_at: now, data: order }); if (orderError) throw orderError;
    const { error: paymentError } = await supabase.from('payments').insert({ id: `pay-${crypto.randomUUID()}`, order_id: orderId, provider: parsed.data.payment_method, provider_payment_id: null, status: paymentStatus, amount: quote.total, data: { currency: 'INR', created_at: now } });
    if (paymentError) { await supabase.from('orders').delete().eq('id', orderId); throw paymentError; }
    if (appliedCoupon) { const { error: redemptionError } = await supabase.from('coupon_redemptions').insert({ id: `red-${crypto.randomUUID()}`, coupon_id: appliedCoupon.id, user_id: user?.id || null, order_id: orderId, redeemed_at: now, data: { coupon_code: appliedCoupon.code } }); if (redemptionError) console.error('Coupon redemption record failed:', redemptionError); }
    if (user) { const cart = await getOrCreateCart(user.id); const { error: clearError } = await supabase.from('cart_items').delete().eq('cart_id', cart.id); if (clearError) console.error('Cart clear after order failed:', clearError); }
    res.status(201).json({ order, payment_notice: parsed.data.payment_method === 'razorpay' && !razorpayConfigured ? 'Razorpay credentials are not configured yet. Your order is saved safely in payment-pending status.' : parsed.data.payment_method === 'cod' ? 'Order confirmed with Cash on Delivery.' : 'Order created and awaiting verified payment.' });
  } catch (error: any) { console.error('Order creation failed:', error); res.status(400).json({ error: error?.message || 'Unable to place order.' }); }
});

app.post('/api/payments/razorpay/verify', async (req, res) => {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return res.status(503).json({ error: 'Razorpay secret key is not configured on the server. Payment remains pending verification.' });
  const parsed = z.object({ order_id: z.string(), razorpay_order_id: z.string(), razorpay_payment_id: z.string(), razorpay_signature: z.string() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid payment verification payload.' });
  const expected = crypto.createHmac('sha256', secret).update(`${parsed.data.razorpay_order_id}|${parsed.data.razorpay_payment_id}`).digest('hex');
  const sigBuf = Buffer.from(parsed.data.razorpay_signature, 'utf8'); const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return res.status(400).json({ error: 'Payment signature verification failed.' });
  try {
    const { data: row, error } = await supabase.from('orders').select('*').eq('id', parsed.data.order_id).maybeSingle(); if (error) throw error;
    if (!row) return res.status(404).json({ error: 'Order not found.' });
    if (!row.data?.razorpay_order_id || row.data.razorpay_order_id !== parsed.data.razorpay_order_id) {
      return res.status(400).json({ error: 'Payment does not match this order.' });
    }
    const order = { ...(row.data || {}), payment_status: 'paid', order_status: 'confirmed', updated_at: new Date().toISOString() };
    const { error: updateError } = await supabase.from('orders').update({ status: 'confirmed', data: order }).eq('id', row.id); if (updateError) throw updateError;
    const { error: paymentError } = await supabase.from('payments').update({ provider_payment_id: parsed.data.razorpay_payment_id, status: 'paid' }).eq('order_id', row.id); if (paymentError) throw paymentError;
    res.json({ ok: true, order });
  } catch (error) { console.error('Razorpay verification persistence failed:', error); res.status(500).json({ error: 'Payment was verified but could not be saved. Please contact support.' }); }
});

app.post('/api/webhooks/razorpay', (req: any, res) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) return res.status(503).json({ error: 'Webhook secret not configured.' });
  const signature = String(req.headers['x-razorpay-signature'] || '');
  const expected = crypto.createHmac('sha256', webhookSecret).update(req.rawBody || Buffer.from('')).digest('hex');
  const sigBuf = Buffer.from(signature, 'utf8'); const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return res.status(400).json({ error: 'Invalid webhook signature.' });
  res.json({ received: true });
});

app.get('/api/orders', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase.from('orders').select('*').eq('user_id', (req as any).user.id).order('created_at', { ascending: false });
    if (error) throw error; res.json({ orders: (data || []).map((row: any) => ({ ...(row.data || {}), id: row.id, user_id: row.user_id, total: row.total, order_status: row.status, created_at: row.created_at })) });
  } catch (error) { console.error('Order history failed:', error); res.status(500).json({ error: 'Unable to load your orders.' }); }
});

app.get('/api/orders/:id', requireAuth, async (req, res) => {
  try {
    const user = (req as any).user; let query = supabase.from('orders').select('*').eq('id', req.params.id);
    if (user.role !== 'admin') query = query.eq('user_id', user.id);
    const { data: row, error } = await query.maybeSingle(); if (error) throw error;
    if (!row) return res.status(404).json({ error: 'Order not found.' });
    res.json({ order: { ...(row.data || {}), id: row.id, user_id: row.user_id, total: row.total, order_status: row.status, created_at: row.created_at } });
  } catch (error) { console.error('Order detail failed:', error); res.status(500).json({ error: 'Unable to load this order.' }); }
});

// ========================
// REVIEWS
// ========================

app.post('/api/products/:productId/reviews', requireAuth, (req, res) => {
  const parsed = z
    .object({
      rating: z.number().int().min(1).max(5),
      review_text: z.string().trim().min(10, 'Please share at least 10 characters.'),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid review.' });
    return;
  }
  const db = loadDb();
  const user = (req as any).user;
  const product = db.products.find((p) => p.id === req.params.productId);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const existing = db.reviews.find(
    (r) => r.product_id === product.id && r.user_id === user.id
  );
  if (existing) {
    res.status(409).json({ error: 'You have already submitted a review for this candle.' });
    return;
  }
  const verifiedItem = db.orders
    .filter((o) => o.user_id === user.id && o.order_status !== 'cancelled')
    .flatMap((o) => o.items)
    .find((oi: any) => oi.product_id === product.id);

  const review = {
    id: `rev-${crypto.randomUUID()}`,
    product_id: product.id,
    user_id: user.id,
    author_name: user.full_name,
    order_item_id: verifiedItem ? verifiedItem.id : null,
    rating: parsed.data.rating,
    review_text: parsed.data.review_text,
    verified_purchase: Boolean(verifiedItem),
    is_sample: false,
    approved: false, // requires admin moderation before public display
    created_at: new Date().toISOString(),
  };
  db.reviews.unshift(review);
  saveDb(db);
  res.status(201).json({
    review,
    message: 'Thank you. Your review has been submitted for studio moderation.',
  });
});

// ========================
// ADMIN ROUTES
// ========================

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const db = loadDb();
  const nonCancelled = db.orders.filter((o) => o.order_status !== 'cancelled');
  const totalSales = nonCancelled.reduce((sum, o) => sum + Number(o.total), 0);
  const lowStockProducts: any[] = [];
  for (const prod of db.products) {
    for (const v of prod.variants || []) {
      if (v.active && v.stock_quantity <= 10) {
        lowStockProducts.push({
          product_id: prod.id,
          product_name: prod.name,
          variant_name: v.variant_name,
          sku: v.sku,
          stock_quantity: v.stock_quantity,
        });
      }
    }
  }
  const familyMap = new Map<string, { revenue: number; orders: number }>();
  for (const o of nonCancelled) {
    for (const oi of o.items || []) {
      const prod = db.products.find((p) => p.id === oi.product_id);
      const fam = prod?.fragrance_family || 'Other';
      const cur = familyMap.get(fam) || { revenue: 0, orders: 0 };
      cur.revenue += Number(oi.line_total);
      cur.orders += Number(oi.quantity);
      familyMap.set(fam, cur);
    }
  }
  const salesByFamily = Array.from(familyMap.entries()).map(([family, stats]) => ({
    family,
    revenue: stats.revenue,
    orders: stats.orders,
  }));

  res.json({
    overview: {
      total_sales: totalSales,
      total_orders: db.orders.length,
      pending_orders: db.orders.filter(
        (o) => o.order_status === 'pending' || o.order_status === 'confirmed'
      ).length,
      completed_orders: db.orders.filter((o) => o.order_status === 'delivered')
        .length,
      total_customers: db.users.filter((u) => u.role === 'customer').length,
      low_stock_products: lowStockProducts.slice(0, 12),
      recent_orders: db.orders.slice(0, 8),
      sales_by_family: salesByFamily,
      newsletter_count: db.newsletter_subscribers.filter((s) => s.active).length,
      pending_reviews: db.reviews.filter((r) => !r.approved).length,
    },
  });
});

app.get('/api/admin/products', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({
    products: db.products.map((p) => enrichProduct(db, p)),
    categories: db.categories,
    collections: db.collections,
  });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2),
    category_id: z.string().min(1),
    short_description: z.string().trim().min(5),
    description: z.string().trim().min(10),
    price: z.number().positive(),
    compare_at_price: z.number().positive().nullable().optional(),
    fragrance_family: z.string().trim().min(2),
    top_notes: z.string().trim().min(2),
    middle_notes: z.string().trim().min(2),
    base_notes: z.string().trim().min(2),
    wax_type: z.string().trim().default('100% Natural Soy & Coconut Wax Blend'),
    wick_type: z.string().trim().default('Unbleached Braided Cotton Wick'),
    burn_time: z.string().trim().default('45–50 hrs'),
    intensity: z.enum(['Subtle', 'Balanced', 'Strong']).default('Balanced'),
    moods: z.array(z.string()).default(['Relax']),
    occasion: z.array(z.string()).default(['Evening']),
    featured: z.boolean().default(false),
    bestseller: z.boolean().default(false),
    active: z.boolean().default(true),
    collection_ids: z.array(z.string()).default([]),
    image_url: z.string().trim().optional(),
    stock_quantity: z.number().int().min(0).default(20),
    sku: z.string().trim().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product.' });
    return;
  }
  const db = loadDb();
  const data = parsed.data;
  const imgUrl =
    data.image_url && safeImageUrl(data.image_url)
      ? data.image_url
      : '/src/assets/images/solera_floral_candle_1797888536832.jpg';

  const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
  const baseSlug = slugify(data.name) || id;
  let slug = baseSlug;
  let counter = 2;
  while (db.products.some((p) => p.slug === slug)) {
    slug = `${baseSlug}-${counter++}`;
  }
  const now = new Date().toISOString();
  const skuRoot = data.sku || `SLR-${slug.slice(0, 4).toUpperCase()}`;
  const product = {
    id,
    category_id: data.category_id,
    name: data.name,
    slug,
    short_description: data.short_description,
    description: data.description,
    price: data.price,
    compare_at_price: data.compare_at_price ?? null,
    fragrance_family: data.fragrance_family,
    top_notes: data.top_notes,
    middle_notes: data.middle_notes,
    base_notes: data.base_notes,
    wax_type: data.wax_type,
    wick_type: data.wick_type,
    burn_time: data.burn_time,
    intensity: data.intensity,
    moods: data.moods,
    occasion: data.occasion,
    featured: data.featured,
    bestseller: data.bestseller,
    active: data.active,
    seo_title: `${data.name} — SOLÉRA`,
    seo_description: data.short_description,
    created_at: now,
    updated_at: now,
    collection_ids: data.collection_ids,
    variants: [
      {
        id: `${id}-var-200`,
        product_id: id,
        variant_name: 'Signature Jar (200 g)',
        size: '200 g',
        sku: `${skuRoot}-200`,
        price: data.price,
        stock_quantity: data.stock_quantity,
        active: true,
      },
      {
        id: `${id}-var-100`,
        product_id: id,
        variant_name: 'Petite Votive (100 g)',
        size: '100 g',
        sku: `${skuRoot}-100`,
        price: Math.round((data.price * 0.62) / 10) * 10,
        stock_quantity: data.stock_quantity + 5,
        active: true,
      },
    ],
    images: [
      {
        id: `${id}-img-1`,
        product_id: id,
        image_url: imgUrl,
        alt_text: `${data.name} by SOLÉRA`,
        display_order: 1,
        focal_point: 'center',
      },
    ],
  };
  db.products.unshift(product);
  saveDb(db);
  res.status(201).json({ product });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const b = req.body || {};
  if (typeof b.name === 'string' && b.name.trim()) product.name = b.name.trim();
  if (typeof b.short_description === 'string') product.short_description = b.short_description.trim();
  if (typeof b.description === 'string') product.description = b.description.trim();
  if (typeof b.price === 'number' && b.price > 0) product.price = b.price;
  if (b.compare_at_price === null || (typeof b.compare_at_price === 'number' && b.compare_at_price > 0)) {
    product.compare_at_price = b.compare_at_price;
  }
  if (typeof b.fragrance_family === 'string') product.fragrance_family = b.fragrance_family;
  if (typeof b.top_notes === 'string') product.top_notes = b.top_notes;
  if (typeof b.middle_notes === 'string') product.middle_notes = b.middle_notes;
  if (typeof b.base_notes === 'string') product.base_notes = b.base_notes;
  if (typeof b.burn_time === 'string') product.burn_time = b.burn_time;
  if (typeof b.featured === 'boolean') product.featured = b.featured;
  if (typeof b.bestseller === 'boolean') product.bestseller = b.bestseller;
  if (typeof b.active === 'boolean') product.active = b.active;
  if (Array.isArray(b.collection_ids)) product.collection_ids = b.collection_ids;
  if (typeof b.image_url === 'string' && safeImageUrl(b.image_url)) {
    product.images[0] = {
      id: `${product.id}-img-1`,
      product_id: product.id,
      image_url: b.image_url.trim(),
      alt_text: `${product.name} by SOLÉRA`,
      display_order: 1,
      focal_point: 'center',
    };
  }
  if (Array.isArray(b.variants)) {
    for (const vPatch of b.variants) {
      const target = product.variants.find((v: any) => v.id === vPatch.id);
      if (target) {
        if (typeof vPatch.price === 'number' && vPatch.price > 0) target.price = vPatch.price;
        if (typeof vPatch.stock_quantity === 'number' && vPatch.stock_quantity >= 0) {
          target.stock_quantity = Math.floor(vPatch.stock_quantity);
        }
        if (typeof vPatch.active === 'boolean') target.active = vPatch.active;
      }
    }
  }
  product.updated_at = new Date().toISOString();
  saveDb(db);
  res.json({ product });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  // Archive softly to preserve historical order snapshots
  product.active = false;
  product.updated_at = new Date().toISOString();
  saveDb(db);
  res.json({ ok: true });
});

// Admin image upload (strict MIME + size + UUID + confined path)
app.post('/api/admin/upload', requireAdmin, (req, res) => {
  const parsed = z
    .object({
      dataUrl: z.string().min(20),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'No image data provided.' });
    return;
  }
  const match = parsed.data.dataUrl.match(
    /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) {
    res.status(400).json({ error: 'Only JPEG, PNG, and WebP images are accepted.' });
    return;
  }
  const ext = match[2] === 'jpeg' ? 'jpg' : match[2];
  const buffer = Buffer.from(match[3], 'base64');
  if (buffer.length > 4 * 1024 * 1024) {
    res.status(400).json({ error: 'Image must be 4 MB or smaller.' });
    return;
  }
  const filename = `${crypto.randomUUID()}.${ext}`;
  const target = path.resolve(UPLOAD_DIR, filename);
  if (!target.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(403).json({ error: 'Invalid upload destination.' });
    return;
  }
  fs.writeFileSync(target, buffer);
  res.status(201).json({ url: `/api/uploads/${filename}` });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ orders: db.orders });
});

app.put('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const parsed = z
    .object({
      order_status: z
        .enum(['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'])
        .optional(),
      payment_status: z
        .enum(['pending', 'test_pending', 'paid', 'failed', 'refunded'])
        .optional(),
      tracking_number: z.string().trim().max(80).nullable().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order update.' });
    return;
  }
  const db = loadDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const prevStatus = order.order_status;
  if (parsed.data.order_status) {
    order.order_status = parsed.data.order_status;
    // Restore inventory on transition to cancelled
    if (prevStatus !== 'cancelled' && parsed.data.order_status === 'cancelled') {
      for (const oi of order.items || []) {
        const prod = db.products.find((p) => p.id === oi.product_id);
        const variant = prod?.variants.find((v: any) => v.id === oi.variant_id);
        if (variant) variant.stock_quantity += oi.quantity;
      }
    }
  }
  if (parsed.data.payment_status) {
    order.payment_status = parsed.data.payment_status;
  }
  if (parsed.data.tracking_number !== undefined) {
    order.tracking_number = parsed.data.tracking_number;
  }
  order.updated_at = new Date().toISOString();
  saveDb(db);
  res.json({ order });
});

app.get('/api/admin/customers', requireAdmin, (_req, res) => {
  const db = loadDb();
  const customers = db.users
    .filter((u) => u.role === 'customer')
    .map((u) => {
      const orders = db.orders.filter((o) => o.user_id === u.id);
      return {
        ...sanitizeUser(u),
        order_count: orders.length,
        total_spent: orders
          .filter((o) => o.order_status !== 'cancelled')
          .reduce((sum, o) => sum + Number(o.total), 0),
      };
    });
  res.json({
    customers,
    subscribers: db.newsletter_subscribers,
  });
});

app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ coupons: db.coupons });
});

app.post('/api/admin/coupons', requireAdmin, (req, res) => {
  const parsed = z
    .object({
      code: z.string().trim().min(3).max(24),
      discount_type: z.enum(['percentage', 'fixed']),
      discount_value: z.number().positive(),
      minimum_order_value: z.number().min(0).default(0),
      maximum_discount: z.number().positive().nullable().optional(),
      usage_limit: z.number().int().positive().nullable().optional(),
      per_customer_limit: z.number().int().positive().nullable().optional(),
      expires_at: z.string().nullable().optional(),
      active: z.boolean().default(true),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter valid coupon details.' });
    return;
  }
  const db = loadDb();
  const code = parsed.data.code.toUpperCase();
  if (db.coupons.some((c) => c.code.toUpperCase() === code)) {
    res.status(409).json({ error: 'A coupon with this code already exists.' });
    return;
  }
  const coupon = {
    id: `cpn-${crypto.randomUUID().slice(0, 8)}`,
    ...parsed.data,
    code,
    maximum_discount: parsed.data.maximum_discount ?? null,
    usage_limit: parsed.data.usage_limit ?? null,
    per_customer_limit: parsed.data.per_customer_limit ?? null,
    expires_at: parsed.data.expires_at ?? null,
    used_count: 0,
  };
  db.coupons.unshift(coupon);
  saveDb(db);
  res.status(201).json({ coupon });
});

app.put('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const coupon = db.coupons.find((c) => c.id === req.params.id);
  if (!coupon) {
    res.status(404).json({ error: 'Coupon not found.' });
    return;
  }
  if (typeof req.body?.active === 'boolean') coupon.active = req.body.active;
  saveDb(db);
  res.json({ coupon });
});

app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  db.coupons = db.coupons.filter((c) => c.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

app.get('/api/admin/reviews', requireAdmin, (_req, res) => {
  const db = loadDb();
  const reviews = db.reviews.map((r) => ({
    ...r,
    product_name:
      db.products.find((p) => p.id === r.product_id)?.name || 'Unknown Candle',
  }));
  res.json({ reviews });
});

app.put('/api/admin/reviews/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const review = db.reviews.find((r) => r.id === req.params.id);
  if (!review) {
    res.status(404).json({ error: 'Review not found.' });
    return;
  }
  if (typeof req.body?.approved === 'boolean') {
    review.approved = req.body.approved;
  }
  saveDb(db);
  res.json({ review });
});

app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  db.reviews = db.reviews.filter((r) => r.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const db = loadDb();
  const b = req.body || {};
  if (typeof b.announcement_text === 'string') {
    db.settings.announcement_text = b.announcement_text.trim();
  }
  if (typeof b.hero_heading === 'string') {
    db.settings.hero_heading = b.hero_heading.trim();
  }
  if (typeof b.hero_subheading === 'string') {
    db.settings.hero_subheading = b.hero_subheading.trim();
  }
  if (typeof b.free_shipping_threshold === 'number' && b.free_shipping_threshold >= 0) {
    db.settings.free_shipping_threshold = b.free_shipping_threshold;
  }
  if (typeof b.shipping_fee === 'number' && b.shipping_fee >= 0) {
    db.settings.shipping_fee = b.shipping_fee;
  }
  if (typeof b.tax_rate_percent === 'number' && b.tax_rate_percent >= 0 && b.tax_rate_percent <= 40) {
    db.settings.tax_rate_percent = b.tax_rate_percent;
  }
  if (typeof b.cod_enabled === 'boolean') {
    db.settings.cod_enabled = b.cod_enabled;
  }
  if (typeof b.razorpay_test_mode === 'boolean') {
    db.settings.razorpay_test_mode = b.razorpay_test_mode;
  }
  saveDb(db);
  res.json({ settings: db.settings });
});

// ========================
// VITE MIDDLEWARE & STATIC SERVING
// ========================

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  // Initialize seed store lazily
  loadDb();

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SOLÉRA server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SOLÉRA server:', err);
  process.exit(1);
});
