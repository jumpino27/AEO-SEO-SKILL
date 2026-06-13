# AEO/SEO Copy-Pasteable Snippets (2026)

Templates for the fixes the `aeo` skill recommends. Adapt every value to the real site — **never ship placeholder data, and never let schema diverge from visible page content (schema drift is penalized).**

---

## 1. robots.txt — deliberate AI-crawler allowlist

```text
# ---- Search engines ----
User-agent: Googlebot
Allow: /

# Google-Extended controls Gemini/AI Overviews training & grounding ONLY.
# Blocking it does NOT remove you from normal Google Search indexing.
User-agent: Google-Extended
Allow: /

# ---- AI answer engines (allow citation/grounding) ----
User-agent: OAI-SearchBot      # ChatGPT search citations
Allow: /
User-agent: ChatGPT-User       # ChatGPT user-initiated browsing
Allow: /
User-agent: GPTBot             # OpenAI crawler (also used for training)
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: Claude-SearchBot
Allow: /
User-agent: PerplexityBot
Allow: /

# Example: block a scraper you don't want
User-agent: Bytespider
Disallow: /

# Never block render-critical assets for anyone
User-agent: *
Allow: /assets/
Allow: /*.css$
Allow: /*.js$
Disallow: /cart/
Disallow: /*?sessionid=

Sitemap: https://example.com/sitemap_index.xml
```

---

## 2. Organization schema (entity foundation — homepage, referenced site-wide via @id)

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://example.com/#organization",
  "name": "Example Co",
  "legalName": "Example Company, Inc.",
  "url": "https://example.com/",
  "logo": "https://example.com/logo.png",
  "description": "Concise, accurate description matching on-page content.",
  "contactPoint": {
    "@type": "ContactPoint",
    "telephone": "+1-555-555-0100",
    "contactType": "customer support",
    "areaServed": "US",
    "availableLanguage": ["en"]
  },
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "123 Main St",
    "addressLocality": "Austin",
    "addressRegion": "TX",
    "postalCode": "78701",
    "addressCountry": "US"
  },
  "sameAs": [
    "https://en.wikipedia.org/wiki/Example_Co",
    "https://www.wikidata.org/wiki/Q00000000",
    "https://www.linkedin.com/company/example-co",
    "https://www.crunchbase.com/organization/example-co",
    "https://x.com/exampleco"
  ]
}
</script>
```

---

## 3. Article + Person (author entity) with @id reference to Organization

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "How INP Replaced FID: A 2026 Optimization Guide",
  "datePublished": "2026-03-01T08:00:00-06:00",
  "dateModified": "2026-06-10T09:30:00-05:00",
  "author": {
    "@type": "Person",
    "@id": "https://example.com/authors/jane-doe/#person",
    "name": "Jane Doe",
    "url": "https://example.com/authors/jane-doe/",
    "jobTitle": "Principal Performance Engineer",
    "sameAs": [
      "https://www.linkedin.com/in/janedoe",
      "https://x.com/janedoe"
    ]
  },
  "publisher": { "@id": "https://example.com/#organization" },
  "mainEntityOfPage": "https://example.com/blog/inp-guide/"
}
</script>
```
> All dates/headline/author MUST match visible page content (no schema drift). Generate from CMS data.

---

## 4. Product with nested Offer + AggregateRating + Review (correct nesting)

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Acme Wireless Headphones X2",
  "image": ["https://example.com/img/x2.jpg"],
  "description": "Matches the on-page product description verbatim.",
  "brand": { "@type": "Brand", "name": "Acme" },
  "offers": {
    "@type": "Offer",
    "url": "https://example.com/products/x2",
    "priceCurrency": "USD",
    "price": "199.00",
    "availability": "https://schema.org/InStock",
    "itemCondition": "https://schema.org/NewCondition"
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.6",
    "reviewCount": "812"
  },
  "review": [{
    "@type": "Review",
    "reviewRating": { "@type": "Rating", "ratingValue": "5" },
    "author": { "@type": "Person", "name": "Real Customer Name" },
    "reviewBody": "Actual published review text."
  }]
}
</script>
```
> `offers`, `aggregateRating`, and `review` are nested **inside** Product — never as siblings. `price`/`availability` must mirror the live page.

---

## 5. Title & meta patterns (dual SERP + AI sourcing)

```text
TITLE (<60 chars, keyword near front, specific to query intent):
  Informational:  INP Optimization Guide: Fix the Hardest Core Web Vital (2026)
  Commercial:     Best INP Monitoring Tools (2026): DebugBear vs CrUX Compared
  Transactional:  Buy DebugBear CWV Monitoring — Plans & Pricing
  Local:          Emergency Plumber in Austin, TX — Open 24/7

META DESCRIPTION (120–158 chars; keyword + value prop + next step;
also serves as AI-citation supporting text):
  Fix INP below 200ms with field-data-first tactics: break up long JS
  tasks, use scheduler.yield(), and cut DOM size. Step-by-step 2026 guide.
```

---

## 6. Answer-first section pattern (user-first, AI-extractable)

```markdown
## What is a good INP score in 2026?

A good INP (Interaction to Next Paint) is **200 milliseconds or less at the
75th percentile of real-user field data**. Scores of 200–500 ms need
improvement, and anything above 500 ms is poor. INP replaced FID as a Core
Web Vital in March 2024.

[...then expand: the three sub-phases, how to measure with CrUX/RUM, fixes...]
```
> Lead answer ≈40–75 words (1–2 sentences) inside a ~130–160 word self-contained section. Sequential headings; each section independently quotable.

---

## 7. TL;DR / quick-answer block

```markdown
> **Quick answer:** To fix INP, keep it ≤200 ms (75th-pct field data).
> Break long JS tasks (>50 ms) and yield with `scheduler.yield()`, move
> heavy work to Web Workers, and cut DOM size to <1,500 nodes. Measure
> with CrUX/RUM first, then diagnose in Lighthouse. *Last updated: 2026-06-13.*
```

---

## 8. GA4 Custom Channel Grouping regex (capture AI referrers)

```text
Channel name: AI Search
Condition: Source matches regex
  (chatgpt\.com|openai\.com|gemini\.google\.com|perplexity\.ai|copilot\.microsoft\.com|claude\.ai)
# Note: GA4's native "AI Assistant" channel (since 2026-05-13) covers
# ChatGPT/Gemini/Claude; Perplexity & Copilot still land in Referral,
# so this custom grouping prevents undercounting.
```

---

## 9. llms.txt (OPTIONAL — low priority; ship only if cheap)

```text
# /llms.txt  — at the site root
# Reality check (2026): near-zero impact for major LLM SEARCH crawlers
# (OpenAI/Google/Anthropic largely ignore it). Mainly consumed by IDE
# agents (Cursor/Continue/Cline). Treat as a clean content inventory, NOT
# a ranking factor. robots.txt is what actually controls AI access.

# Example Co — Documentation & Key Resources

> Example Co builds Core Web Vitals monitoring for engineering teams.

## Docs
- [INP Guide](https://example.com/blog/inp-guide/): Fix the hardest CWV.
- [Getting Started](https://example.com/docs/start/): Setup in 5 minutes.

## Reference
- [API Reference](https://example.com/docs/api/): Full endpoint list.

## Optional
- [Changelog](https://example.com/changelog/)
```
