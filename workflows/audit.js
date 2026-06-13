export const meta = {
  name: 'aeo-audit',
  description: 'Audit a website (local codebase or live URL) for SEO + AEO/GEO and produce a prioritized, fix-ready action plan',
  phases: [
    { title: 'Recon', detail: 'keyword/intent research, SERP + AI-Overview landscape, competitor citation gap (web search)' },
    { title: 'Audit', detail: 'parallel dimension auditors: technical, content/E-E-A-T, schema, AEO/GEO, off-page' },
    { title: 'Synthesize', detail: 'merge into one prioritized, deduped action plan with fixes' },
  ],
}

// args = {
//   target:      site name / domain / repo description
//   url:         live URL if available (else null)
//   product:     what the site sells / its purpose
//   audience:    who it targets
//   competitors: [names/domains]
//   pages:       [ {path|url, role} ]  inventory discovered by the caller
//   isLocal:     true => auditors READ files; false => auditors WEBFETCH urls
//   kbPath:      absolute path to reference/knowledge-base.md
//   rubricPath:  absolute path to reference/scoring-rubric.md
//   evidence:    MEASURED ground truth the caller gathered before the workflow:
//                { seoCheck: <seo-check.mjs JSON>, renderDiff: <render-diff.mjs JSON>,
//                  vitals: <measure-vitals AEO_READ JSON> }  (any field may be null)
// }
const a = args || {}
const product = a.product || a.target || 'the website'
const audience = a.audience || 'its target customers'
const competitors = (a.competitors || []).join(', ') || '(discover the main organic competitors yourself)'
const url = a.url ? `Live URL: ${a.url}` : 'No live URL — audit the local source files listed below.'
const access = a.isLocal
  ? `This is a LOCAL CODEBASE. Use Read/Grep/Glob to inspect the actual source files. Look at rendered output, templates, head tags, meta, JSON-LD scripts, robots.txt, sitemap, routing/rendering setup (SSR/SSG/CSR), and content.`
  : `This is a LIVE SITE. Use WebFetch on the URLs to inspect rendered HTML, head tags, meta, JSON-LD, headings, content, and try /robots.txt and /sitemap.xml.`
const pages = JSON.stringify(a.pages || [], null, 2)
const kbNote = a.kbPath
  ? `Authoritative 2026 standard to audit against: read ${a.kbPath} first and apply its checklist/thresholds.`
  : `Audit against 2026 best practice (server-side rendering, INP<=200ms/LCP<=2.5s/CLS<=0.1 at field 75th pct, intent match, E-E-A-T with Trust dominant, rich Organization/Person JSON-LD with @id + sameAs, no schema drift, answer-first passages, AI-crawler allowlist in robots.txt, earned-media brand authority).`

const ev = a.evidence || {}
const evidenceBlock = (ev.seoCheck || ev.renderDiff || ev.vitals)
  ? `
MEASURED GROUND TRUTH (already gathered — these are facts, not guesses; cite them, don't re-derive them, and don't contradict them):
- Deterministic static checks (seo-check.mjs): ${ev.seoCheck ? JSON.stringify(ev.seoCheck) : 'n/a'}
- Render diff raw-HTML vs rendered-DOM (render-diff.mjs): ${ev.renderDiff ? JSON.stringify(ev.renderDiff) : 'n/a'}
- Lab Web Vitals (measure-vitals.js — single-session, NOT field data): ${ev.vitals ? JSON.stringify(ev.vitals) : 'n/a'}
Score each dimension per ${a.rubricPath || 'reference/scoring-rubric.md'}: pass=1, warn=0.5, fail=0; apply the measurement gates (CLIENT-RENDERED caps aeo<=40; poor LCP/INP caps technical<=70; Googlebot blocked caps technical<=30; no JSON-LD caps schema<=40). Anything not measured is n/a — never invent a value.`
  : `
No pre-measured evidence supplied. Gather what you can yourself (read files / WebFetch), be explicit about what you could NOT measure, and mark those n/a rather than guessing.`

const FINDINGS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['dimension', 'score', 'summary', 'findings'],
  properties: {
    dimension: { type: 'string' },
    score: { type: 'number', description: '0-100 current health for this dimension' },
    summary: { type: 'string', description: '2-3 sentence verdict' },
    findings: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'severity', 'issue', 'fix', 'effort', 'where'],
        properties: {
          title: { type: 'string' },
          severity: { type: 'string', enum: ['critical', 'high', 'medium', 'low'] },
          issue: { type: 'string', description: 'what is wrong / missing, with evidence' },
          fix: { type: 'string', description: 'concrete, specific change to make (file/element/snippet)' },
          effort: { type: 'string', enum: ['quick', 'moderate', 'large'] },
          where: { type: 'string', description: 'file path, URL, or element this applies to' },
        },
      },
    },
  },
}

const RECON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['task', 'summary', 'items'],
  properties: {
    task: { type: 'string' },
    summary: { type: 'string' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['label', 'detail'],
        properties: {
          label: { type: 'string' },
          detail: { type: 'string' },
        },
      },
    },
  },
}

// ---------- Phase 1: Recon (web search) ----------
phase('Recon')
const reconTasks = [
  {
    key: 'keywords-intent',
    prompt: `You are a 2026 keyword strategist. For "${product}" targeting ${audience}, web-search and produce: (1) 15-25 high-opportunity keywords/topics with rough intent label (informational/commercial/transactional/navigational) and why they win; (2) the pillar + cluster topic map you'd build; (3) which of these queries likely trigger an AI Overview / are answered by ChatGPT/Perplexity. Each "items" entry = one keyword cluster or recommendation. Be specific to this product, not generic.`,
  },
  {
    key: 'ai-prompts',
    prompt: `You are an AEO/GEO specialist. For "${product}" (audience: ${audience}), web-search and produce the real CONVERSATIONAL PROMPTS people ask AI assistants (ChatGPT/Perplexity/Gemini/AI Overviews) in this space — ~15-word, problem-led, "best X for Y", comparison, and how-to phrasings. For each, note what a citation-worthy answer passage would contain. Each "items" entry = one prompt + the answer shape that would get cited.`,
  },
  {
    key: 'competitor-gap',
    prompt: `You are a competitive SEO/AEO analyst. Competitors for "${product}": ${competitors}. Web-search to find: who currently ranks AND who gets cited in AI answers for this product's core queries, the content formats/schema/entity signals they use, and the keyword + citation GAPS this site could exploit. Each "items" entry = one gap or competitor tactic worth copying/beating.`,
  },
]
const recon = await parallel(reconTasks.map(t => () =>
  agent(t.prompt, { label: `recon:${t.key}`, phase: 'Recon', schema: RECON_SCHEMA })
))

// ---------- Phase 2: Audit (parallel dimension auditors) ----------
phase('Audit')
const baseCtx = `
TARGET: ${a.target || product}
${url}
PRODUCT/PURPOSE: ${product}
AUDIENCE: ${audience}
ACCESS MODE: ${access}
${kbNote}
${evidenceBlock}

PAGE INVENTORY:
${pages}
`
const DIMENSIONS = [
  {
    key: 'technical',
    prompt: `You are a senior TECHNICAL SEO auditor. Audit rendering strategy (SSR/SSG vs client-only — critical for JS-blind AI crawlers), Core Web Vitals risks (INP/LCP/CLS), crawlability, robots.txt (and whether AI crawlers GPTBot/OAI-SearchBot/ClaudeBot/PerplexityBot/Google-Extended are allowed), XML sitemap, canonicals, internal linking/architecture/click-depth, mobile parity, HTTPS, pagination, hreflang. Report concrete findings with the exact file/element and the fix.`,
  },
  {
    key: 'content-eeat',
    prompt: `You are a senior CONTENT + E-E-A-T auditor. Audit search-intent match, original information gain / first-hand experience signals, Trust signals (author bylines, About, primary-source citations), answer-first self-contained sections, title tags (<60 chars, keyword-front), meta descriptions (120-158 chars), heading hierarchy (one H1, no skipped levels), pillar/cluster internal linking, freshness signals. Report concrete findings + fixes per page/element.`,
  },
  {
    key: 'schema',
    prompt: `You are a STRUCTURED DATA auditor. Audit JSON-LD presence and quality: Organization + Person entity foundation with @id and rich sameAs, content-type schema (Article/Product/Breadcrumb/LocalBusiness etc.), correct nesting (Offer/Review inside Product), schema DRIFT (markup not matching visible content), client-only injection that JS-blind AI crawlers miss, and any reliance on deprecated FAQ/HowTo rich results. Report findings + the corrected snippet/approach per location.`,
  },
  {
    key: 'aeo-geo',
    prompt: `You are an AEO/GEO auditor (ranking/citation in AI answer engines). Audit: is primary content in raw server HTML (or hidden behind JS)? Are AI crawlers allowed in robots.txt? Are there answer-first ~40-75 word passages inside ~130-160 word self-contained sections? Genuine Q&A aligned to real prompts? Original data/stats/quotable facts? Visible "last updated" freshness? Entity/brand signals (Organization schema, sameAs, Knowledge-Graph readiness)? Topical breadth for query fan-out? Report findings + fixes. Use the recon prompts as the queries to optimize for.`,
  },
  {
    key: 'offpage-brand',
    prompt: `You are an OFF-PAGE/AUTHORITY/BRAND auditor. Based on the site + web search, assess: brand entity strength (Wikipedia/Wikidata/LinkedIn/Crunchbase presence + sameAs), backlink/earned-media posture, presence on platforms each AI engine trusts (Reddit, G2/Capterra/Trustpilot, news, directories), reviews (volume/recency/sentiment), unlinked brand mentions to reclaim, and any spam risk. These are mostly off-site recommendations, not code fixes — phrase fixes as concrete campaigns/actions. Report findings + actions.`,
  },
]
const audits = await parallel(DIMENSIONS.map(d => () =>
  agent(`${d.prompt}\n\n${baseCtx}`, { label: `audit:${d.key}`, phase: 'Audit', schema: FINDINGS_SCHEMA })
))

// ---------- Phase 3: Synthesize ----------
phase('Synthesize')
const valid = audits.filter(Boolean)
const validRecon = recon.filter(Boolean)
const plan = await agent(
  `You are a principal SEO/AEO consultant. Turn this audit + recon into ONE prioritized, deduped, fix-ready action plan for "${product}".

RECON (keywords, AI prompts, competitor gaps):
${JSON.stringify(validRecon, null, 2)}

DIMENSION AUDITS (findings + fixes + current scores):
${JSON.stringify(valid, null, 2)}

Produce markdown:
1. **Scorecard** — table of each dimension's score + one-line verdict, plus a **Google readiness** and **AI-search readiness** score computed per the rubric (cite the measured evidence behind each; mark unmeasured signals n/a, never invented). Lead with the render-diff verdict if content is client-rendered.
2. **Action plan** — findings merged across dimensions and DEDUPED, grouped Critical → High → Medium → Low. For each: the issue, the exact fix (file/element/snippet where known), effort (quick/moderate/large), and which audience it helps (Google / AI / both).
3. **Keyword + content strategy** — the pillar/cluster map and the priority AI prompts to target.
4. **Off-site / authority roadmap** — concrete campaigns.
5. **Quick wins** — the highest-impact/lowest-effort items to do first.
Be specific and actionable; this plan will be executed directly.`,
  { label: 'synthesize', phase: 'Synthesize' }
)

return { plan, audits: valid, recon: validRecon }
