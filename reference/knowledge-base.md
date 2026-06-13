# SEO + AEO/GEO Knowledge Base (2026 Edition)
### Reference for auditing & optimizing any website for Google AND AI/answer engines

> Compiled from live web research + adversarial freshness verification on 2026-06-13.
> Re-verify time-sensitive stats (citation percentages, thresholds, crawler names) if the date is materially later.

---

## 1. Executive Summary: How Ranking Works in 2026

In 2026 every website serves **two distinct but overlapping audiences**: Google's classic ranking pipeline (which still drives the largest share of high-intent traffic) and a new class of **AI/answer engines** (Google AI Overviews & AI Mode, ChatGPT, Perplexity, Gemini, Claude, Copilot) that *synthesize* answers and cite a handful of sources rather than returning ten blue links. AI Overviews now appear on roughly **25–58% of queries** (varies by query type; informational queries skew high), ChatGPT serves ~800M weekly users, and Gartner projects a ~25% decline in traditional search volume this year. Optimizing for one without the other leaves visibility on the table.

### How Google ranking works (2026)
- **Quality is site-wide and continuous.** The Helpful Content system was merged into core ranking (March 2024); quality is now re-evaluated on ~6-week core-update cycles. Recovery is slow (months), site-level, not per-page.
- **E-E-A-T with Trust as the dominant pillar.** Experience (first-hand) is the key differentiator against AI-generated content. In the March 2026 update, primary sources (gov/nonprofit) sometimes outranked high-credential commentary — trust-at-source can beat credentials.
- **Intent match gates everything.** The Quality Rater "Needs Met" scale (Sept 2025 guidelines, still current) is rated *separately* from Page Quality — a high-quality page still fails if it doesn't match the specific query intent.
- **Technical foundation.** Mobile-first indexing, HTTPS, Core Web Vitals at the **75th percentile of field data** (LCP ≤2.5s, INP ≤200ms, CLS ≤0.1), crawlability, and (now critically) server-side rendering.

### How AI/answer-engine ranking works (2026)
- **It is built on top of classic SEO, not instead of it.** Ranking well organically still meaningfully improves citation odds, but the relationship has weakened sharply. As of March 2026 only ~38% of AI Overview citations come from top-10 organic pages (down from ~76% in mid-2025; BrightEdge measures even lower at ~16.7%). The drop is attributed to Gemini 3 and **"query fan-out"** — the engine decomposes a query into many sub-queries and pulls from a far wider source pool. **Topical breadth across sub-queries now matters as much as a single top-10 ranking.**
- **Passage-level extraction.** LLMs chunk pages, score each passage independently, and quote the strongest self-contained one. Answer-first structure wins.
- **Off-site entity authority is decisive.** Brand-mention volume correlates with AI Overview citation (~0.66) *more strongly than backlinks do*. Earned media drives ~4.7x more citations than owned content.
- **Platform sourcing differs sharply:** ChatGPT → Wikipedia/encyclopedic + LinkedIn (professional queries); Perplexity → Reddit-heavy (~24% of citations); Google AI Overviews → blended Reddit/YouTube/Quora.
- **No JS rendering.** Most AI crawlers (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Bytespider) fetch raw HTML only and never retry. (Exception: Gemini reuses Googlebot's renderer and *can* run JS, with queue delays.)

### Where they DIFFER (the critical deltas)

| Dimension | Google classic | AI/answer engines |
|---|---|---|
| Output | 10 blue links | 1 synthesized answer + few citations |
| Unit of value | The ranking page | The extractable passage |
| JS rendering | Yes (2-wave, delayed) | Mostly **no** (raw HTML only) |
| Top-10 dependence | Core to traffic | Now a *minority* citation source (~38%) |
| Strongest off-site signal | Backlinks | Brand mentions (linked + unlinked) |
| Winning content shape | Comprehensive page matching intent | Self-contained Q&A passages, original data |
| Freshness | Substantive updates | Fast decay; visible "last updated" matters |
| Source preference | Authority + relevance | Third-party validation (Wikipedia/Reddit/LinkedIn) |

**The unifying strategy:** server-rendered, fast, crawlable pages → that precisely match intent → with original first-hand experience and quotable data → structured as self-contained answer-first passages → backed by a verified brand/author entity (schema + sameAs) → validated by earned third-party mentions. This single stack serves both audiences.

---

## 2. Prioritized Master Checklist

### 🔴 CRITICAL (do these first — they gate everything else)

1. **Render content server-side (SSR/SSG).** Deliver full HTML upfront; most AI crawlers skip JS and Googlebot defers it to a delayed second wave. Verify rendered output in GSC URL Inspection. *Dynamic rendering is no longer recommended.*
2. **Fix INP (the hardest CWV).** ≤200ms at 75th pct field data (poor >500ms; ~43% of sites fail). Break up long JS tasks, use `scheduler.yield()`/Web Workers, cut DOM size. Lead with RUM/CrUX, then lab tools.
3. **Match search intent precisely** before writing anything. Read the live SERP + AI Overview, identify intent (informational/commercial/transactional/navigational), mirror the dominant format. Intent mismatch = failure regardless of quality.
4. **Demonstrate original information gain + first-hand Experience.** Original data, research, screenshots, tests, case studies AI cannot reproduce. This is the #1 thing core updates reward and the primary human edge. (March 2026 update operationalized Information Gain — original-data pages gained ~22%.)
5. **Prioritize Trust as the dominant E-E-A-T pillar.** Verified bylines, primary-source citations, factual accuracy, institutional affiliation for YMYL.
6. **Make Organization + Person schema your entity foundation** with rich `sameAs` (Wikipedia, Wikidata, LinkedIn, Crunchbase). Mark up site-wide, reference by `@id`. *Rich* markup lifts AI citation; thin markup can underperform none.
7. **Eliminate schema drift** — every JSON-LD property must match visible on-page content. Generate from the same CMS data that renders the page. AI/Google trust visible content and penalize mismatch.
8. **Build off-site entity/brand authority via earned media.** Data-led digital PR (top tactic, ~49% of SEOs). Brand mentions predict AI citation better than backlinks; consistent earned coverage → ~4.7x more citations.
9. **Lead every section with a direct, self-contained answer.** Open each H2/H3 with a ~40–75 word direct answer (1–2 sentences), inside a ~130–160 word self-contained section. Add a TL;DR block. **Frame this as user-first writing, not an AI hack** — Google's May 2026 guidance explicitly pushed back on mechanical chunking "for AI."
10. **Keep ranking organically as the foundation.** GEO is additive. Get target pages competitive AND build topical breadth across fan-out sub-queries.

### 🟠 HIGH

11. **Self-referencing canonicals** — absolute 200 URL per indexable page; canonicalize duplicates/params *within a language only*, never across languages.
12. **Clean XML sitemaps** — only canonical, indexable, 200 URLs; accurate `lastmod`; ≤50,000 URLs/file; declare in robots.txt; submit in GSC.
13. **robots.txt for crawl control + deliberate AI-crawler allowlist.** Don't block render-critical CSS/JS. Use `noindex` (not Disallow) to deindex. Explicitly decide per-bot: GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Google-Extended, PerplexityBot. (Blocking Google-Extended does NOT remove you from normal Google indexing.)
14. **Flat architecture + crawlable internal links** — key pages ≤3 clicks; pillar/cluster hierarchy; real `<a href>` anchors (not JS routing); fix orphans.
15. **Mobile-first parity + full HTTPS** — content/links/schema/meta must match desktop; redirect HTTP; no mixed content; HSTS.
16. **Build verified author entities** — consistent author pages, bylines linked to them, Person/Author JSON-LD, Knowledge Graph presence. Increasingly gates AI Overview citation for YMYL.
17. **Answer-first sections + clean heading hierarchy** — one H1, sequential H2→H3, never skip levels. Each section independently meaningful. (Sequential headings cited ~2.8x more.)
18. **Title tags + meta descriptions as dual SERP/AI copy** — title <60 chars, keyword near front; meta 120–158 chars with value prop. Both feed AI Overview citations.
19. **Pillar + cluster architecture with bidirectional internal links** — clusters link to pillar with semantic anchors; pillar links out. ~40% organic lift reported.
20. **Run dual-track keyword research** — classic (volume/KD/SERP) + AI prompts (real prompts avg ~15 words, problem-led, ~52% personal pronouns).
21. **Use AI to classify intent at scale** — feed 500–1000 keywords + live SERPs to an LLM, tag intent + page type; validate against the SERP (ground truth). ~80–92% accuracy when SERP-validated.
22. **Q&A/FAQ content aligned to real prompts** (genuine, not fake markup blocks). FAQ-shaped content is synthesized disproportionately by AI.
23. **Publish original data/stats/quotable expert facts** — gives AI a concrete reason to cite you as primary source.
24. **Content freshness with visible "last updated"** — new content enters AI citation pools in ~3–5 days; cornerstone refresh every 7–14 days; citation priority decays without updates.
25. **Win Reddit + platform-specific presence** (genuine participation) — Reddit is Perplexity's #1 source (~24%) and a major AI Overview source. 60–120 days to first citation.
26. **Populate the Knowledge Graph** — 15+ connected entities → ~4.8x higher AI Overview selection. Consistent NAP, sameAs, Wikidata/Wikipedia where eligible.
27. **Presence on trusted third-party platforms** for your category (G2/Capterra/Trustpilot for SaaS; news; directories). AI weighs cross-platform sentiment before recommending.
28. **Reclaim unlinked + implied brand mentions** — they feed AI entity recognition and Google's implied-links framework.
29. **Off-site E-E-A-T** — author authority (podcasts, speaking, citations of named experts), third-party validation.
30. **Audit link profile / avoid spam** — SpamBrain devalues PBNs/paid/automated links in real time. Disavow only clear toxic links.
31. **Validate structured data before publish, monitor after** — Rich Results Test + Schema.org Validator + GSC Enhancements.
32. **Model entity relationships** — nest Offer/Review inside Product, author inside Article; link nodes via `@id`.
33. **Prioritize keywords by opportunity** (volume × business value × winnability), not raw difficulty. Check AI Overview presence (suppresses clicks).
34. **SERP analysis before committing** to any keyword; **competitor keyword gap** (Missing/Untapped); extend gap to "who gets cited" in AI.

### 🟡 MEDIUM

35. Reciprocal hreflang (self + all locales + x-default) paired with per-locale self-canonical.
36. Correct pagination — self-canonical paginated pages (never to page 1); no `rel next/prev` (Google dropped it); no JS-only infinite scroll; keep facets out of index.
37. Crawl budget hygiene + recurring audits every 4–6 weeks; fast TTFB; correct status codes.
38. Optimize for featured snippets + AI Overviews together (40–60 word definitions, tables, step lists).
39. Apply content-type schema (Article, Product, FAQ-as-content, HowTo-as-content, LocalBusiness, Recipe) and meet CWV.
40. Handle freshness honestly — substantive updates only; never just swap dates.
41. Entity maps for semantic relevance; comprehensive entity coverage over exact-match repetition.
42. Convert research into retrievable blocks (citable answer in first ~100 words, Key Takeaways, question-phrased H2s, short paragraphs, clean tables).
43. Question harvesting (AlsoAsked PAA trees, AnswerThePublic, native PAA/Related Searches); 5–10 follow-up sub-questions per seed.
44. Google Trends for seasonality/trajectory before investing.
45. Keyword clustering — one unique primary keyword per page (prevents cannibalization).
46. Manage reviews for volume/recency/sentiment/source diversity (track reviews-per-month, not total).
47. Selective white-hat link tactics (niche guest posts, broken-link, resource pages) — natural/branded anchors.
48. Track AI citations as a formal KPI (now done by ~66% of digital-PR practitioners).
49. Measure AI referral traffic — GA4 native "AI Assistant" channel (since 2026-05-13) covers ChatGPT/Gemini/Claude; build Custom Channel Grouping regex for Perplexity/Copilot (still in Referral).
50. Optimize images/URLs — descriptive alt + filenames, compression, original screenshots; short lowercase hyphenated keyword URLs.

### ⚪ LOW / OPTIONAL
- **llms.txt** — near-zero impact for major LLM crawlers (408 of 500M+ AI-bot visits over 90 days request it; ~10% domain adoption). Mainly consumed by IDE agents (Cursor/Continue/Cline). Ship if cheap (forces a clean inventory), but expect no AI-search ranking gain. Treat as insurance, **not** a ranking factor.

---

## 3. Per-Dimension Deep Dives

### 3.1 Technical SEO

**Mandate:** serve a fast, fully-rendered, crawlable HTML document to *two* crawler classes — Googlebot and JS-blind AI crawlers.

**Rendering (CRITICAL).** Use **SSG** for content-heavy/static pages, **SSR** for dynamic pages, and reserve client-side JS for interactivity only. Why: Googlebot's render pipeline is two-wave — Phase 1 fetches raw HTML immediately, Phase 2 (headless Chromium Web Rendering Service) is queued and can lag hours to weeks, hurting new/low-authority pages. AI crawlers (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, PerplexityBot, Meta-ExternalAgent, Bytespider) fetch **raw HTML only, no retry**. Gemini is the exception (reuses Googlebot's WRS). Verify with GSC URL Inspection → View Crawled/Tested Page → HTML tab + rendered screenshot. **Dynamic rendering is deprecated** (Google removed it from JS docs; legacy-migration workaround only).

**Core Web Vitals (field, 75th pct, mobile/desktop separate):**
- **LCP ≤2.5s** — image optimization + server response (usually the highest-leverage fix).
- **INP ≤200ms** — the hardest CWV (200–500ms = needs improvement, >500ms = poor; replaced FID March 2024). INP has three sub-phases (input delay, processing time, presentation delay — the latter two often dominate). Fixes: chunk long JS tasks (>50ms) and yield via `scheduler.yield()`/`setTimeout`/`await`; Web Workers for heavy compute; reduce DOM (<1,500 nodes, depth <32, <60 children/parent); avoid unnecessary re-renders/hydration. **Field-first** — INP can't be measured well in lab.
- **CLS ≤0.1** — reserve space for media/ads, avoid layout-shifting injections.

**Indexation control:** self-referencing absolute canonicals; `noindex` (on a crawlable page) to deindex — *not* robots.txt Disallow (blocked URLs can still be indexed). Never block render-critical CSS/JS. Canonicalize duplicates/parameters **per-language only**.

**Sitemaps:** only canonical/indexable/200 URLs, accurate `lastmod` (aids re-crawl AND LLM citation), segment by type, ≤50,000 URLs/file, declare in robots.txt, submit in GSC.

**Architecture:** flat (key pages ≤3 clicks), pillar/cluster hierarchy, short hyphenated URLs, breadcrumbs, real `<a>` links, no orphans.

**Other:** mobile-first parity; full HTTPS + HSTS + no mixed content; reciprocal hreflang + per-locale self-canonical; correct pagination (self-canonical, no `rel next/prev`, no JS-only infinite scroll); crawl-budget hygiene (per-host, consumed before render — cut dupes, correct status codes, fast TTFB, watch GSC Crawl Stats); audit every 4–6 weeks.

### 3.2 On-Page / Content / E-E-A-T

The shift: from keyword optimization → **entity-based topical authority + demonstrable trust**. Quality is site-wide on ~6-week core cycles.

1. **Intent first.** Classify via live SERP + AI Overview; mirror dominant format (guide/comparison/tool/list). "Needs Met" is scored separately from Page Quality.
2. **Original information gain + first-hand Experience** — original reporting/research/data, real screenshots, proprietary data, case studies, "the gotcha moment in a 30-day trial." Scaled AI content saw 40–60% traffic drops in the Feb 2026 core update; original-experience content held/gained. *(Nuance: Google rewards helpfulness/E-E-A-T regardless of production method — the point is original-experience content wins, which AI alone can't produce.)*
3. **Trust as dominant pillar** — verified bylines → About pages, primary-source citations, factual accuracy, institutional affiliation for YMYL. Primary sources can outrank high-credential commentary.
4. **Author entities** — consistent author pages, Person/Author JSON-LD, Knowledge Graph presence (consistent name/credentials, sameAs to verified profiles). Gates AI citation, especially YMYL.
5. **Answer-first, self-contained sections** — first sentence delivers what the heading promises; each section stands alone.
6. **Titles** <60 chars (~580px), keyword near front, one H1. **Meta** 120–158 chars (≈105 to be mobile-safe), keyword + value prop + next step; doubles as AI-citation supporting text.
7. **Unbroken heading hierarchy** (H1→H2→H3, no skips); scannable (bullets, numbered lists, bold terms, short paragraphs).
8. **Pillar + cluster + bidirectional internal links** (keyword-rich/semantic anchors); ~40% lift.
9. **Natural keyword placement** — primary keyword in first 100 words + under relevant subheads, but optimize for entity/related concepts, not density. **No preferred word count** — never write to a length target.
10. **Snippets + AI Overviews together** — 40–60 word definitions, tables, step lists, FAQ blocks; don't block OAI-SearchBot/PerplexityBot.
11. **Schema + CWV.** **Honest freshness** (substantive changes only; no date-swapping/fluff-churn). **Images/URLs** optimized.

### 3.3 Structured Data / Schema.org

Schema is now **entity infrastructure** — a machine-readable backbone Google and AI engines use to disambiguate entities, ground facts, and reduce hallucination.

- **JSON-LD exclusively**, server-side/CMS-injected (not client-only JS — Google *can* render injected JSON-LD in wave 2, but JS-blind AI crawlers miss it; treat "may not render" as a risk caveat). Place in `<head>` or `<body>`.
- **Organization + Person as the foundation** with rich `sameAs` (Wikipedia, Wikidata, LinkedIn, Crunchbase, socials). One canonical Organization node ("Entity Home") on homepage, referenced site-wide by stable `@id`. *Caveat:* AI-citation lift requires **rich/attribute-complete** markup (rich schema ~61.7% cited vs ~59.8% no schema vs ~41.6% thin schema — thin can underperform none). A Knowledge Panel is **probabilistic**, requires corroborating external profiles, and lags 4–8 weeks — schema alone is necessary groundwork, not a switch.
- **No schema drift** — generate price/availability/dates/ratings from live CMS data.
- **Model relationships** — nest Offer + Review/AggregateRating *inside* Product; author Person inside Article; address inside LocalBusiness; link cross-page nodes via `@id`.
- **Highest-value types (2026):** Organization, Person, Article/NewsArticle (author, datePublished, dateModified, publisher), Product (Offer, AggregateRating, Review, + merchant/return/shipping/loyalty extensions), Breadcrumb (fully supported), LocalBusiness, Review/AggregateRating, WebSite (name/identity).
- **Validate** (Rich Results Test + validator.schema.org) → **monitor** (GSC Enhancements).
- **FAQ/HowTo:** the *visual SERP features are gone* (HowTo removed Sept 2023; FAQ rich results fully removed ~May–Aug 2026; Sitelinks Searchbox retired Nov 2024) — but **genuine Q&A content still feeds AI synthesis**. Keep real Q&A; never add fake markup blocks.
- **Schema describes; prose must contain the extractable facts** (dates, specs, prices, credentials).

### 3.4 Keyword & Topic Research Methodology

Volume-first → **intent-first and entity-first**. The unit is no longer a string but a spectrum of intentions mapped to topic clusters + conversational AI prompts.

1. **Start from intent/topics**, derive keywords. Map each to 4 intents (informational / commercial-investigation / transactional / navigational) → route to page type (blog / comparison / service-product / brand). Prevents cannibalization. *(AEO extends, not replaces, this with question/entity/answer-format modeling; some add "local" and "generative" intent.)*
2. **AI intent classification at scale** (the biggest 2026 AI unlock — classification, not idea generation): feed 500–1000 keywords + live SERPs to an LLM, tag intent + page type in ~15 min (~80–92% SERP-validated accuracy). Use confidence thresholding — accept high-confidence, review the rest. **SERP is ground truth.**
3. **Dual-track:** (1) classic via Ahrefs/Semrush/Keyword Planner; (2) AI prompts (real prompts ~15 words, problem-led, ~52% personal pronouns, ~79% tool-finding/"best" intent).
4. **Mine real language** — GSC (question-word regex: how/what/why/best/vs), Reddit, Quora, YouTube comments, sales calls, support tickets, AI autocomplete. Long-tail ≈92% of searches.
5. **Cluster into pillar + supporting pages**, one unique primary keyword per page; topical authority (e.g., 20 interconnected articles) beats one mega-guide.
6. **Harvest questions/PAA** (AlsoAsked trees ~12 follow-ups, AnswerThePublic, native PAA/Related); generate 5–10 sub-questions per seed.
7. **Prioritize by opportunity** (KD × volume × business value × winnability); stack Ahrefs+Semrush KD; account for AI Overview click suppression.
8. **SERP analysis** before committing (intent match, format, domain strength, referring domains, SERP features). **Competitor gap** (Missing/Untapped) + AI-citation gap (who gets cited for your prompts).
9. **Entity maps** for semantic coverage; **retrievable content blocks** (citable answer in first ~100 words, Key Takeaways, question H2s, tables); **Google Trends** for seasonality.

### 3.5 AEO / GEO (AI Search)

Three pillars: **(1) classic SEO authority** (foundation, additive — but weakening: top-10 now ~38% of citations, so build topical breadth for query fan-out); **(2) LLM-extractable structure**; **(3) off-site entity authority**.

- **Answer-first passages** — ~40–75 word direct answer leading a ~130–160 word self-contained section; TL;DR blocks. Frame as user-first (Google discourages mechanical "for-AI" chunking).
- **Earned media** — third-party validation → ~4.7x citations. Tier-1 placements, industry mentions, review listings, consistent NAP.
- **Platform-specific sourcing:** ChatGPT → Wikipedia (~7.8% of all citations, ~48% of its top-10) + LinkedIn (most-cited for professional queries, late-2025→early-2026); Perplexity → Reddit (~6.6%, ~47% of top-10); Google AI Overviews → blended Reddit/YouTube/Quora.
- **Q&A/FAQ aligned to real prompts**; **original data/stats/named-expert quotes** (Princeton-cited GEO techniques ~+40% visibility).
- **Freshness** — enter citation pools in ~3–5 days; refresh cornerstone every 7–14 days; visible "Last updated."
- **AI-crawler access** — deliberate robots.txt allowlist (the real access control; llms.txt is near-zero).
- **Schema** (Article/Organization/FAQPage/HowTo/Breadcrumb) for parseability; E-E-A-T correlates r=0.81 with AI Overview selection.
- **Measurement** — GA4 AI Assistant channel + Custom Channel Grouping regex; dedicated visibility tracker (citation frequency, share of voice, linked/unlinked mentions). AI traffic ≈1% of visits but high-intent.

### 3.6 Off-Page / Authority / Brand

From link acquisition → **defensible brand entity**.

- **Data-led digital PR** (top tactic ~48.6%) — original data studies, reactive expert commentary/newsjacking, free tools/calculators. One DA80+ editorial link > hundreds of guest posts.
- **Brand entity authority** (~0.664 correlation with AI Overview visibility, > backlinks). Drive topically-relevant brand mentions; even unlinked mentions teach models the association.
- **Reclaim unlinked/implied mentions** (Brand24, BrandMentions, Ahrefs Brand Radar).
- **Reddit/forums** (Perplexity's #1 source ~24%) — genuine participation, canonical threads, refresh ~every 90 days; 60–120 days to first citation.
- **Knowledge Graph** — 15+ connected entities → ~4.8x AI Overview selection; Organization/Person schema, sameAs, consistent NAP, Wikidata/Wikipedia.
- **Third-party platforms** (G2/Capterra/Trustpilot + news/directories) — curate the 5–7 most relevant; AI weighs cross-platform sentiment.
- **Reviews** — volume/recency/sentiment/diversity; track reviews-per-month; respond; embed real-time widgets.
- **Off-site E-E-A-T** — author entities (bylines, profiles, podcasts, speaking, named-expert citations).
- **Avoid spam** — SpamBrain devalues PBNs/paid/automated links in real time (no recoverable upside); disavow only clear toxic links.
- **Track AI citations as a KPI** (~66% of digital-PR practitioners now do).

---

## 4. Recommended Tools by Task

| Task | Tools |
|---|---|
| Crawl & technical audit | Screaming Frog, Sitebulb, Ahrefs/Semrush Site Audit |
| Indexation/render verification | Google Search Console (Index Coverage, Crawl Stats, URL Inspection) |
| Core Web Vitals (field-first) | PageSpeed Insights + CrUX, web-vitals JS library (RUM), DebugBear, Lighthouse/DevTools (lab diagnosis) |
| Keyword volume/difficulty/gap | Ahrefs, Semrush (Keyword Magic/Gap), Google Keyword Planner |
| Real-language / prompt mining | GSC (question regex), Reddit, Quora, YouTube comments, AI autocomplete |
| Question/PAA research | AlsoAsked, AnswerThePublic, native PAA/Related Searches |
| Intent classification at scale | GPT/Claude (LLM tagging), Otterly.ai, topical-map tools |
| Trends/seasonality | Google Trends |
| Content briefs / semantic coverage | Frase, Surfer SEO, Clearscope, MarketMuse |
| Schema generation/validation | Merkle/Schema App, TechnicalSEO.com generators, Rich Results Test, validator.schema.org, WordLift (@id graphs) |
| Entity targets | Wikidata, Wikipedia, Crunchbase, LinkedIn |
| Backlinks / brand mentions | Ahrefs (+ Brand Radar), Semrush, Brand24, BrandMentions |
| Digital PR | Featured, Qwoted, HARO-style platforms |
| Reviews | G2, Capterra, Trustpilot (TrustBox widget), Yelp |
| AI citation / visibility tracking | Profound, SE Ranking AI Search Visibility, LLMrefs, Trakkr, Frase AI Visibility, Amplitude AI Visibility, Otterly, Peec, AthenaHQ |
| AI referral measurement | GA4 (AI Assistant channel + Custom Channel Grouping), manual ChatGPT/Perplexity/AI-Mode prompt audits |

---

## 5. Outdated Tactics to AVOID in 2026

**Technical**
- Client-side-only rendering of primary content (invisible to JS-blind AI crawlers).
- robots.txt `Disallow` to deindex; blocking render-critical CSS/JS.
- `rel next`/`rel prev` for pagination; canonicalizing paginated pages to page 1.
- Canonicalizing across languages instead of per-locale self-canonical.
- Treating FID as current (INP replaced it March 2024); optimizing CWV from lab scores only (ignore 75th-pct field data).
- Mobile/desktop content disparity; stale/redirected/non-canonical URLs in sitemaps.
- Dynamic rendering for new projects (no longer recommended).

**Content / E-E-A-T**
- Keyword density over entities/intent/information gain; writing to a word-count target.
- Treating E-E-A-T pillars as equal (Trust is dominant).
- Publishing AI-generated/rewritten content with no first-hand experience or original data (#1 core-update demotion).
- Faking freshness (date-swaps, trivial churn); anonymous/unverified authorship; skipping heading levels; burying the answer.

**Schema**
- Relying on FAQPage/HowTo for SERP features (removed); WebSite Sitelinks Searchbox markup (retired Nov 2024).
- Microdata/RDFa over JSON-LD; client-only JSON-LD for JS-blind crawlers.
- **Schema drift** (hardcoded prices/dates/ratings diverging from page); flat/disconnected schema (no `@id`, Review/Offer as siblings of Product); marking up invisible content; spammy fake FAQ/Review blocks.
- **Thin/boilerplate Organization markup** expecting AI lift (can underperform none).

**Keyword research**
- Volume-first selection; difficulty as the only filter; ignoring AI Overview click suppression.
- Optimizing only for typed keywords (ignoring conversational prompts); cannibalization (same intent across pages); one mega-guide instead of clusters; skipping SERP analysis; relying on guessed prompts; researching once and never re-auditing AI citations.

**AEO/GEO**
- Treating GEO as a *replacement* for SEO.
- **Over-investing in llms.txt** expecting ranking gains (major LLM crawlers ignore it).
- Relying only on owned content (earned media drives ~4.7x); one-size-fits-all across platforms; spamming Reddit/LinkedIn; accidentally blocking AI crawlers (or blocking Google-Extended assuming it affects normal indexing — it doesn't); burying answers; letting cornerstone content go stale; measuring with GA4 defaults only (Perplexity/Copilot hide in Referral); generic prose with no original data.
- **Citing the obsolete "large majority of AI citations come from top-10" stat** — it's now ~38% (a minority). Single-keyword top-10 ranking is no longer sufficient; topical breadth for query fan-out matters as much.

**Off-page**
- Link quantity/DA over relevance; buying links/PBNs/automated tools (SpamBrain real-time devaluation); treating unlinked mentions as worthless; ignoring AI engines and Reddit; tracking total reviews instead of monthly recency; leaving negative sentiment unmanaged; no Knowledge Graph entity; over-optimized exact-match anchors; self-authoring without verifiable expertise; aggressive needless disavowing.

---

**Maintenance cadence:** technical audit every 4–6 weeks; AI-citation + brand-mention audit monthly; content freshness 7–14 days for cornerstone pages; full keyword/intent + competitor-gap re-audit quarterly. Core updates run ~every 6 weeks — quality recovery is site-level and takes months, so prevention and sustained fundamentals beat reactive fixes.

See `snippets.md` for copy-pasteable JSON-LD, robots.txt, llms.txt, title/meta, and answer-block templates.
