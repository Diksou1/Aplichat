-- Migration: 015_add_product_brand_age_gender
-- Display attributes synced from ERP (marca, edad, género)

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS brand TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS age TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS gender TEXT DEFAULT '';
