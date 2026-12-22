/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext.tsx';
import { Layout } from './components/Layout.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { CollectionDetailPage, CollectionsIndexPage } from './pages/CollectionsPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { ScentFinderPage } from './pages/ScentFinderPage.tsx';
import { ReviewsPage } from './pages/ReviewsPage.tsx';
import { AboutPage, ContactPage } from './pages/StoryAndContactPages.tsx';
import { CartPage, WishlistPage } from './pages/CartAndWishlistPages.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { ForgotPasswordPage, LoginPage, SignupPage } from './pages/AuthPages.tsx';
import { AccountPage } from './pages/AccountPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <Layout>
          <Routes>
            {/* Public Storefront Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/collections" element={<CollectionsIndexPage />} />
            <Route path="/collections/:slug" element={<CollectionDetailPage />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />
            <Route path="/scent-finder" element={<ScentFinderPage />} />
            <Route path="/reviews" element={<ReviewsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Customer Account Routes */}
            <Route path="/account" element={<AccountPage section="overview" />} />
            <Route path="/account/profile" element={<AccountPage section="profile" />} />
            <Route path="/account/orders" element={<AccountPage section="orders" />} />
            <Route path="/account/orders/:id" element={<AccountPage section="order-detail" />} />
            <Route path="/account/addresses" element={<AccountPage section="addresses" />} />
            <Route path="/account/wishlist" element={<AccountPage section="wishlist" />} />

            {/* Admin Studio Routes */}
            <Route path="/admin" element={<AdminPage section="overview" />} />
            <Route path="/admin/products" element={<AdminPage section="products" />} />
            <Route path="/admin/products/new" element={<AdminPage section="product-new" />} />
            <Route path="/admin/products/:id" element={<AdminPage section="product-edit" />} />
            <Route path="/admin/orders" element={<AdminPage section="orders" />} />
            <Route path="/admin/orders/:id" element={<AdminPage section="order-detail" />} />
            <Route path="/admin/customers" element={<AdminPage section="customers" />} />
            <Route path="/admin/inventory" element={<AdminPage section="inventory" />} />
            <Route path="/admin/coupons" element={<AdminPage section="coupons" />} />
            <Route path="/admin/reviews" element={<AdminPage section="reviews" />} />
            <Route path="/admin/content" element={<AdminPage section="content" />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </StoreProvider>
    </BrowserRouter>
  );
}
