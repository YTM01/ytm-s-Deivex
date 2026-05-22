-- ═══════════════════════════════════════════════════════════════
-- YTM VEILLE — Seed des sources de veille (27 sources)
-- Idempotent : ON CONFLICT (url) DO NOTHING
-- ═══════════════════════════════════════════════════════════════

-- ─── Sources Web (9) ────────────────────────────────────────

INSERT INTO sources (name, url, type, scrape_config) VALUES
  ('TechCrunch AI',
    'https://techcrunch.com/category/artificial-intelligence/',
    'web', '{"frequency_hours": 12}'),
  ('The Verge AI',
    'https://www.theverge.com/ai-artificial-intelligence',
    'web', '{"frequency_hours": 12}'),
  ('Ars Technica AI',
    'https://arstechnica.com/ai/',
    'web', '{"frequency_hours": 24}'),
  ('Product Hunt',
    'https://www.producthunt.com',
    'web', '{"frequency_hours": 12}'),
  ('The Verge',
    'https://www.theverge.com/',
    'web', '{"frequency_hours": 12}'),
  ('TechCrunch',
    'https://techcrunch.com/',
    'web', '{"frequency_hours": 12}'),
  ('Wired',
    'https://www.wired.com/',
    'web', '{"frequency_hours": 24}'),
  ('CNET',
    'https://www.cnet.com/',
    'web', '{"frequency_hours": 24}'),
  ('Ars Technica',
    'https://arstechnica.com/',
    'web', '{"frequency_hours": 24}')
ON CONFLICT (url) DO NOTHING;

-- Sources metier pour les nouvelles categories de veille (15)

INSERT INTO sources (name, url, type, scrape_config) VALUES
  ('Marketing Brew',
    'https://www.marketingbrew.com/',
    'web', '{"frequency_hours": 24, "focus": "marketing_growth"}'),
  ('Social Media Today',
    'https://www.socialmediatoday.com/',
    'web', '{"frequency_hours": 24, "focus": "marketing_growth"}'),
  ('HubSpot Marketing Blog',
    'https://blog.hubspot.com/marketing',
    'web', '{"frequency_hours": 24, "focus": "marketing_growth"}'),
  ('Indie Hackers',
    'https://www.indiehackers.com/',
    'web', '{"frequency_hours": 12, "focus": "productivity_tools"}'),
  ('Zapier Blog',
    'https://zapier.com/blog/',
    'web', '{"frequency_hours": 24, "focus": "productivity_tools"}'),
  ('Make Blog',
    'https://www.make.com/en/blog',
    'web', '{"frequency_hours": 24, "focus": "productivity_tools"}'),
  ('Shopify Blog',
    'https://www.shopify.com/blog',
    'web', '{"frequency_hours": 24, "focus": "ecommerce_retail"}'),
  ('Retail Dive',
    'https://www.retaildive.com/',
    'web', '{"frequency_hours": 24, "focus": "ecommerce_retail"}'),
  ('Modern Retail',
    'https://www.modernretail.co/',
    'web', '{"frequency_hours": 24, "focus": "ecommerce_retail"}'),
  ('Finextra',
    'https://www.finextra.com/',
    'web', '{"frequency_hours": 24, "focus": "finance_fintech"}'),
  ('The Fintech Times',
    'https://thefintechtimes.com/',
    'web', '{"frequency_hours": 24, "focus": "finance_fintech"}'),
  ('a16z Fintech',
    'https://a16z.com/fintech/',
    'web', '{"frequency_hours": 24, "focus": "finance_fintech"}'),
  ('Tubefilter',
    'https://www.tubefilter.com/',
    'web', '{"frequency_hours": 24, "focus": "creators_content"}'),
  ('Passionfruit',
    'https://passionfru.it/',
    'web', '{"frequency_hours": 24, "focus": "creators_content"}'),
  ('The Publish Press',
    'https://thepublishpress.com/',
    'web', '{"frequency_hours": 24, "focus": "creators_content"}')
ON CONFLICT (url) DO NOTHING;

-- ─── Sources Social — Reddit (8) ────────────────────────────

INSERT INTO sources (name, url, type, scrape_config) VALUES
  ('r/artificial',
    'https://www.reddit.com/r/artificial/',
    'social', '{"frequency_hours": 6, "platform": "reddit"}'),
  ('r/Futurology',
    'https://www.reddit.com/r/Futurology/',
    'social', '{"frequency_hours": 6, "platform": "reddit"}'),
  ('r/changemyview',
    'https://www.reddit.com/r/changemyview/',
    'social', '{"frequency_hours": 12, "platform": "reddit"}'),
  ('r/ClaudeCode',
    'https://www.reddit.com/r/ClaudeCode/',
    'social', '{"frequency_hours": 6, "platform": "reddit"}'),
  ('r/vibecoding',
    'https://www.reddit.com/r/vibecoding/',
    'social', '{"frequency_hours": 6, "platform": "reddit"}'),
  ('r/startups',
    'https://www.reddit.com/r/startups/',
    'social', '{"frequency_hours": 12, "platform": "reddit"}'),
  ('r/claude',
    'https://www.reddit.com/r/claude/',
    'social', '{"frequency_hours": 6, "platform": "reddit"}'),
  ('r/technology',
    'https://www.reddit.com/r/technology/',
    'social', '{"frequency_hours": 6, "platform": "reddit"}')
ON CONFLICT (url) DO NOTHING;

-- ─── Sources Social — Hacker News (1) ───────────────────────

INSERT INTO sources (name, url, type, scrape_config) VALUES
  ('Hacker News',
    'https://news.ycombinator.com',
    'social', '{"frequency_hours": 4, "platform": "hackernews"}')
ON CONFLICT (url) DO NOTHING;

-- ─── Sources Social — X / Twitter (9) ───────────────────────

INSERT INTO sources (name, url, type, scrape_config) VALUES
  ('X: @RohOnChain',
    'https://x.com/RohOnChain',
    'social', '{"frequency_hours": 6, "platform": "x", "handle": "@RohOnChain"}'),
  ('X: @TheHackersNews',
    'https://x.com/TheHackersNews',
    'social', '{"frequency_hours": 6, "platform": "x", "handle": "@TheHackersNews"}'),
  ('X: @elonmusk',
    'https://x.com/elonmusk',
    'social', '{"frequency_hours": 6, "platform": "x", "handle": "@elonmusk"}'),
  ('X: @RoundtableSpace',
    'https://x.com/RoundtableSpace',
    'social', '{"frequency_hours": 6, "platform": "x", "handle": "@RoundtableSpace"}'),
  ('X: @akshay_pachaar',
    'https://x.com/akshay_pachaar',
    'social', '{"frequency_hours": 6, "platform": "x", "handle": "@akshay_pachaar"}'),
  ('X: @Pavel_FFP',
    'https://x.com/Pavel_FFP',
    'social', '{"frequency_hours": 6, "platform": "x", "handle": "@Pavel_FFP"}'),
  ('X: @AnthropicAI',
    'https://x.com/AnthropicAI',
    'social', '{"frequency_hours": 6, "platform": "x", "handle": "@AnthropicAI"}'),
  ('X: @AgentiaNewsRO',
    'https://x.com/AgentiaNewsRO',
    'social', '{"frequency_hours": 6, "platform": "x", "handle": "@AgentiaNewsRO"}'),
  ('X: @arstechnica',
    'https://x.com/arstechnica',
    'social', '{"frequency_hours": 12, "platform": "x", "handle": "@arstechnica"}')
ON CONFLICT (url) DO NOTHING;
