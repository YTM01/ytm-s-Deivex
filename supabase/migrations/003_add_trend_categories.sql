-- YTM VEILLE - Ajout des categories de veille metier
-- Idempotent pour une base deja creee avec 001_initial_schema.sql

ALTER TYPE trend_category ADD VALUE IF NOT EXISTS 'marketing_growth';
ALTER TYPE trend_category ADD VALUE IF NOT EXISTS 'productivity_tools';
ALTER TYPE trend_category ADD VALUE IF NOT EXISTS 'ecommerce_retail';
ALTER TYPE trend_category ADD VALUE IF NOT EXISTS 'finance_fintech';
ALTER TYPE trend_category ADD VALUE IF NOT EXISTS 'creators_content';
