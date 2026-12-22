
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { supabase } from '../server/supabase.ts';

const db = JSON.parse(
  readFileSync(resolve(process.cwd(), 'data/solera-db.json'), 'utf8')
);

async function upload(table: string, rows: any[]) {
  if (!rows.length) {
    console.log(`Skipping ${table}: no records`);
    return;
  }

  const { error } = await supabase
    .from(table)
    .upsert(rows, { onConflict: table === 'collection_products'
      ? 'collection_id,product_id'
      : 'id'
    });

  if (error) {
    throw new Error(`${table}: ${error.message}`);
  }

  console.log(`✓ ${table}: ${rows.length} records`);
}

async function migrate() {
  console.log('Starting SOLÉRA data migration...');

  // 1. Categories
  await upload('categories', db.categories.map((item: any) => ({
    id: item.id,
    name: item.name,
    data: item
  })));

  // 2. Collections
  await upload('collections', db.collections.map((item: any) => ({
    id: item.id,
    name: item.name,
    data: item
  })));

  // 3. Products
  await upload('products', db.products.map((item: any) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    price: item.price,
    stock: (item.variants || []).reduce(
      (total: number, variant: any) =>
        total + (variant.stock_quantity || 0), 0
    ),
    category_id: item.category_id,
    data: item
  })));

  // 4. Product variants
  const variants = db.products.flatMap((product: any) =>
    (product.variants || []).map((variant: any) => ({
      id: variant.id,
      product_id: product.id,
      data: variant
    }))
  );
  await upload('product_variants', variants);

  // 5. Product images
  const images = db.products.flatMap((product: any) =>
    (product.images || []).map((image: any) => ({
      id: image.id,
      product_id: product.id,
      image_url: image.image_url,
      alt_text: image.alt_text || '',
      display_order: image.display_order || 0,
      focal_point: image.focal_point || 'center'
    }))
  );
  await upload('product_images', images);

  // 6. Collection-product relationships
  const links = db.products.flatMap((product: any) =>
    (product.collection_ids || []).map((collectionId: string) => ({
      collection_id: collectionId,
      product_id: product.id
    }))
  );
  await upload('collection_products', links);

  // 7. Coupons
  await upload('coupons', db.coupons.map((item: any) => ({
    id: item.id,
    code: item.code,
    data: item
  })));

  // 8. Reviews
  await upload('reviews', db.reviews.map((item: any) => ({
    id: item.id,
    product_id: item.product_id,
    user_id: item.user_id || null,
    rating: item.rating,
    comment: item.review_text || '',
    status: item.approved ? 'approved' : 'pending',
    created_at: item.created_at,
    data: item
  })));

  console.log('\n🎉 SOLÉRA catalogue migration completed!');
}

migrate().catch((error) => {
  console.error('\nMigration failed:', error.message);
  process.exit(1);
});
