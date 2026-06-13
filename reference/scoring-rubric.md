# AEO/SEO Scoring Rubric — evidence-grounded, not vibes

Scores in this skill come from **deterministic checks and real measurements**, never from a gut number. Every point is traceable to a `seo-check.mjs` check, a `render-diff.mjs` verdict, or a `measure-vitals.js` reading. If a signal can't be measured (no Chrome, no live URL), it is reported as **n/a** and excluded from the denominator — the skill never invents a value to fill the gap.

## How a dimension score is computed

`seo-check.mjs` runs N checks per dimension, each `pass` / `warn` / `fail` (`info` items are excluded):

```
dimension_score = round( (passes*1 + warns*0.5 + fails*0) / scored_checks * 100 )
overall         = mean of available dimension scores
```

This is implemented in `seo-check.mjs` (`score()`), so the number is reproducible — run the script twice, get the same score.

## Dimension definitions & evidence sources

| Dimension | Scored from (evidence) |
|---|---|
| **technical** | `seo-check.mjs`: canonical, https, viewport, charset, lang, robots Googlebot/assets/sitemap, sitemap urls+lastmod. **Plus** `measure-vitals.js` grades (LCP/INP/CLS/TTFB/DOM) and `render-diff.mjs` verdict when available. |
| **content** | `seo-check.mjs`: title presence+length, meta description presence+length, single H1, heading hierarchy, image alt %, internal links, word count. |
| **schema** | `seo-check.mjs`: JSON-LD present + valid JSON, Organization present, required props, `@id` linking, `sameAs` richness, **schema-drift** (literal values present in visible text). |
| **aeo** | `seo-check.mjs`: entity (Org/Person) schema, answer-first text after first heading, freshness signal, AI-crawler access (GPTBot/OAI-SearchBot/ClaudeBot/PerplexityBot/Google-Extended). **Plus** `render-diff.mjs` (is content in raw HTML at all?) — the single most important AEO signal. |

> **Off-page / authority is deliberately NOT scored numerically.** Backlink profile, brand-mention volume, and AI citation share require paid data (Ahrefs/Profound/etc.). The skill reports off-page as a **qualitative roadmap with verified facts only** (e.g. does the Org's `sameAs` Wikipedia/Wikidata page actually resolve? does a brand SERP show a knowledge panel?) — never a fabricated score.

## Measurement gates (override the % when data exists)

When real measurements are available they **cap** the relevant dimension so a page can't score well while failing a hard gate:

- `render-diff` verdict = **CLIENT-RENDERED (critical)** → `aeo` capped at **40** and a Critical finding is raised (JS-blind AI crawlers see nothing). Also caps `technical` at 60.
- `measure-vitals` LCP grade = **poor** (>4000ms) or INP grade = **poor** (>500ms) → `technical` capped at **70**.
- Googlebot blocked in robots.txt → `technical` capped at **30** (Critical).
- No JSON-LD at all → `schema` capped at **40**.

## Two readiness scores (report both)

The skill reports separately, because the audiences differ:

- **Google readiness** = weighted mean `technical*0.4 + content*0.4 + schema*0.2`, gated by CWV + crawlability measurements.
- **AI-search readiness** = weighted mean `aeo*0.45 + schema*0.25 + content*0.20 + technical*0.10`, gated by the `render-diff` verdict (raw-HTML visibility) above all else.

## Honesty rules (what keeps this defensible)

1. **Lab ≠ field.** `measure-vitals.js` numbers are single-session synthetic. Always label them lab/diagnostic and note that Google ranks on 75th-percentile field data (needs CrUX/PSI API, out of scope here).
2. **n/a is a valid result.** Couldn't open Chrome? CWV = n/a, excluded from the score — don't guess it.
3. **Findings cite evidence.** Every finding references the check id / measured value that produced it, so the user can verify.
4. **The ceiling is 9, honestly.** True field data and real backlink/citation-share data need paid APIs. Without them, a clean site tops out around 9/10 confidence — say so rather than implying certainty.
