export const meta = {
  name: 'aeo-research-refresh',
  description: 'Re-research current SEO + AEO/GEO ranking best practices via fan-out web search, adversarially freshness-check, and synthesize a replacement knowledge base',
  phases: [
    { title: 'Research', detail: 'parallel web-search agents, one per ranking dimension' },
    { title: 'Verify', detail: 'adversarially freshness-check the highest-impact claims' },
    { title: 'Synthesize', detail: 'merge into a single structured knowledge base' },
  ],
}

// Used by the `aeo` skill's `refresh` mode. Run this, then overwrite
// reference/knowledge-base.md with the returned `synthesis` and update its date.
// args (optional): { asOfDate: "YYYY-MM-DD" } — pass the current date for the prompts.
const asOf = (args && args.asOfDate) || 'today'

const FINDINGS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['dimension', 'summary', 'practices', 'tools', 'pitfalls', 'sources'],
  properties: {
    dimension: { type: 'string' },
    summary: { type: 'string', description: 'state-of-the-art summary as of now' },
    practices: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'detail', 'impact'],
        properties: {
          title: { type: 'string' },
          detail: { type: 'string' },
          impact: { type: 'string', enum: ['critical', 'high', 'medium', 'low'] },
        },
      },
    },
    tools: { type: 'array', items: { type: 'string' } },
    pitfalls: { type: 'array', items: { type: 'string' } },
    sources: { type: 'array', items: { type: 'string' } },
  },
}

const VERDICT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['claim', 'verdict', 'note'],
  properties: {
    claim: { type: 'string' },
    verdict: { type: 'string', enum: ['confirmed', 'partly', 'outdated', 'refuted', 'uncertain'] },
    note: { type: 'string' },
  },
}

const DIMENSIONS = [
  { key: 'technical-seo', prompt: `You are a senior technical SEO. Web-search for the most up-to-date TECHNICAL SEO best practices as of ${asOf}. Cover crawlability & indexing, robots.txt, sitemaps, canonicalization, site architecture/URL structure, internal linking, mobile-first, Core Web Vitals (current metrics & thresholds), JS rendering (SSR/SSG/CSR for crawlers AND AI crawlers), HTTPS, hreflang, pagination. Fetch authoritative sources (Google Search Central, Ahrefs, Moz, Search Engine Journal/Land). Return structured findings.` },
  { key: 'onpage-content-eeat', prompt: `You are a senior content SEO strategist. Web-search for up-to-date ON-PAGE SEO and CONTENT optimization best practices as of ${asOf}: titles, meta, headings, keyword/entity placement, content depth, search-intent matching, E-E-A-T, author signals, freshness, internal linking, topic clusters/pillars, snippet optimization. Fetch authoritative sources. Return structured findings.` },
  { key: 'aeo-geo-ai-search', prompt: `You are an AEO/GEO expert. Web-search for the most current ways to rank/get cited in AI SEARCH as of ${asOf}: Google AI Overviews/AI Mode, ChatGPT, Perplexity, Gemini, Claude, Copilot. Cover content structure for LLM extraction, citation-worthiness, original data, entity/brand authority, sources LLMs trust (Reddit/Wikipedia/review sites/LinkedIn), structured data role, AI crawler access (GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot, Google-Extended), llms.txt reality, measuring AI referral traffic. Fetch recent sources. Return structured findings.` },
  { key: 'structured-data-schema', prompt: `You are a structured-data specialist. Web-search for up-to-date Schema.org/JSON-LD best practices for SEO and AEO as of ${asOf}: which types matter (Organization, Person, Article, Product, Breadcrumb, LocalBusiness, Review, WebSite), JSON-LD implementation, @id entity linking, sameAs, current rich-result support and deprecations (FAQ/HowTo/Sitelinks Searchbox), schema drift, validation. Fetch authoritative sources. Return structured findings.` },
  { key: 'keyword-research', prompt: `You are a keyword research expert. Web-search for up-to-date keyword & topic research methodology as of ${asOf}: finding keywords for a specific product/niche, search-intent classification, long-tail & question keywords, conversational/prompt-style queries for AI search, difficulty vs opportunity, SERP analysis, competitor gap, clustering into topics, tools. Return structured findings.` },
  { key: 'authority-offpage-brand', prompt: `You are an off-page SEO and digital PR expert. Web-search for up-to-date off-page/authority/brand-signal best practices as of ${asOf}: quality backlinks vs spam, digital PR, brand mentions (linked & unlinked), brand authority for Google AND AI engines, presence on trusted third-party sites (Reddit, Wikipedia, G2, news, directories), reviews/reputation, Knowledge Graph/entity authority, off-site E-E-A-T. Return structured findings.` },
]

phase('Research')
const research = await parallel(DIMENSIONS.map(d => () =>
  agent(d.prompt, { label: `research:${d.key}`, phase: 'Research', schema: FINDINGS_SCHEMA })
))
const valid = research.filter(Boolean)

const toVerify = valid.flatMap(r =>
  (r.practices || []).filter(p => p.impact === 'critical' || p.impact === 'high').slice(0, 2)
    .map(p => ({ dimension: r.dimension, claim: `${p.title}: ${p.detail}` }))
).slice(0, 10)

phase('Verify')
const verdicts = await parallel(toVerify.map(c => () =>
  agent(`It is ${asOf}. Adversarially fact-check this SEO/AEO claim for CURRENT accuracy. Web-search to confirm it is still true and not outdated/deprecated. Claim: "${c.claim}". Return your verdict.`,
    { label: `verify:${c.dimension}`, phase: 'Verify', schema: VERDICT_SCHEMA })
))

phase('Synthesize')
const synthesis = await agent(
  `You are a principal SEO/AEO consultant. Synthesize the research below into a single authoritative, NON-redundant knowledge base (as of ${asOf}) to power a website-auditing skill for BOTH Google and AI search.

RESEARCH (JSON):
${JSON.stringify(valid, null, 2)}

FRESHNESS VERDICTS (JSON) — downweight anything outdated/refuted:
${JSON.stringify(verdicts.filter(Boolean), null, 2)}

Produce markdown with these sections (keep this structure so it drops into reference/knowledge-base.md):
1. Executive summary (how Google ranking AND AI/answer-engine ranking work now, and where they differ — include a deltas table).
2. Prioritized master checklist (Critical -> High -> Medium -> Low).
3. Per-dimension deep dives: Technical SEO, On-page/Content/E-E-A-T, Structured Data, Keyword Research, AEO/GEO, Off-page/Authority/Brand.
4. Recommended tools per task.
5. Outdated tactics to AVOID.
6. Copy-pasteable examples (JSON-LD, robots.txt for AI crawlers, llms.txt, title/meta, answer blocks).
Be specific and actionable; completeness matters.`,
  { label: 'synthesize', phase: 'Synthesize' }
)

return { synthesis, research: valid, verdicts: verdicts.filter(Boolean) }
