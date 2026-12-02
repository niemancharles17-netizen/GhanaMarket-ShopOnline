-- GhanaMarket product categories
-- Run this once in the Supabase SQL Editor before enabling categories.js.
-- Existing rows are assigned to Other; sellers can choose a category for new listings.

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Other';

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_category_check;

ALTER TABLE public.products
  ADD CONSTRAINT products_category_check CHECK (
    category IN (
      'Electronics & Gadgets',
      'Phones & Accessories',
      'Fashion & Clothing',
      'Home & Kitchen',
      'Beauty & Personal Care',
      'Food & Groceries',
      'Books & Stationery',
      'Sports & Outdoors',
      'Baby & Kids',
      'Automotive',
      'Other'
    )
  );

CREATE INDEX IF NOT EXISTS products_category_status_idx
  ON public.products (category, status);
