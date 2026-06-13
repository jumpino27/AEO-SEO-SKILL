---
name: aeo
description: Audit and optimize any website to rank on Google AND in AI/answer engines (AI Overviews, ChatGPT, Perplexity, Gemini, Claude). Use when the user wants SEO, AEO, GEO, "rank my site", "show up in AI search / ChatGPT / AI Overviews", keyword research for a product, schema/structured-data markup, technical SEO (Core Web Vitals, crawlability, rendering), E-E-A-T/content optimization, or an end-to-end search-visibility audit and fix. Works on a local site codebase or a live URL.
version: 2.0.0
user-invocable: true
argument-hint: "[audit | optimize | keywords | schema | aeo | monitor | refresh] [target: URL or path]"
---

# AEO — rank on Google and in AI search

Audits a website against the **2026** SEO + AEO/GEO standard, then produces (and optionally applies) a prioritized, fix-ready plan. It optimizes for two audiences at once: Google's classic ranking pipeline **and** AI answer engines (AI Overviews/AI Mode, ChatGPT, Perplexity, Gemini, Claude, Copilot).

## Setup — always load the standard first

Before auditing anything, read the knowledge base so you audit against current, verified facts (not stale priors):

- `reference/knowledge-base.md` — the 2026 ranking model, prioritized master checklist, per-dimension deep dives, tools, and outdated tactics to avoid.
- `reference/snippets.md` — copy-pasteable JSON-LD, robots.txt, llms.txt, title/meta, and answer-block templates.
- `reference/scoring-rubric.md` — how scores are computed from evidence (read this before reporting any score).

These were compiled from live research with adversarial freshness checks (dated in the file). **If today is materially later than that date, re-verify time-sensitive numbers** (citation percentages, CWV thresholds, AI-crawler names, deprecations) with a quick web search and prefer fresh sources — or run `refresh` mode (below) to regenerate the knowledge base entirely.

## Measure, don't guess (what makes this trustworthy)

This skill **measures** the things it can and only reasons about the rest. It never invents a number. Three dependency-free tools (no Lighthouse, no paid APIs) gather ground truth, which is then fed into the audit as facts:

| Tool | What it measures | How to run |
|---|---|---|
| `scripts/seo-check.mjs` | Deterministic static checks: title/meta lengths, single H1, heading hierarchy, canonical, JSON-LD validity + required props + `@id` + `sameAs`, **schema drift** (markup vs visible text), robots.txt AI-crawler allow/block, sitemap, alt %, internal links. Emits JSON + per-dimension scores. | `node scripts/seo-check.mjs <file.html> [--robots robots.txt] [--sitemap sitemap.xml]` — or pipe raw HTML via stdin. `--dir <dir>` for a built site. Self-test: `--self-test`. |
| `scripts/render-diff.mjs` | **The critical AEO check** — diffs raw server HTML vs rendered DOM to prove whether content/JSON-LD/links are server-rendered or client-only (JS-blind AI crawlers see only raw HTML). | `node scripts/render-diff.mjs --raw raw.html --dom rendered.html --json` |
| `scripts/measure-vitals.js` | **Real lab Web Vitals** via injected `PerformanceObserver`: LCP, CLS, INP (from real interactions), TTFB, long tasks, DOM size, render-blocking count. | Inject `AEO_INSTALL` then `AEO_READ` snippets via Chrome (`mcp__claude-in-chrome__javascript_tool`). See file header. |

**Get the two HTML snapshots like this:**
- **Raw HTML** (what AI crawlers see): `WebFetch` the URL, or `curl`, or read the source file — *no JS*.
- **Rendered DOM**: open in Chrome (`mcp__claude-in-chrome__navigate`), then read `document.documentElement.outerHTML` via `javascript_tool` (or `mcp__claude-in-chrome__read_page`).

> Chrome tools are MCP tools — load them with ToolSearch (`select:mcp__claude-in-chrome__navigate`, etc.) before use, and call `tabs_context_mcp` first.

### Degradation ladder (always do the most you can; mark the rest n/a)

1. **Live URL + Chrome available** → raw HTML (WebFetch) + rendered DOM (Chrome) + `render-diff` + `measure-vitals` + `seo-check`. Full measurement.
2. **Live URL, no Chrome** → raw HTML (WebFetch) + `seo-check`. CWV and render-diff = **n/a** (say so).
3. **Local codebase** → run `seo-check --dir` on built HTML if a build exists; otherwise analyze templates/components and inspect the rendering setup (SSR/SSG/CSR) directly. If you can build + serve it, do 1–2 against `localhost`.

Never fabricate a metric to fill a gap — `n/a` is a valid, honest result (see the rubric).

## Modes

| Mode (arg) | What it does |
|---|---|
| `audit` *(default)* | Full audit → scorecard + prioritized action plan. **No code changes** unless approved. |
| `optimize` | Audit, then apply the approved fixes to the codebase and verify. |
| `keywords` | Keyword + intent + AI-prompt research and a pillar/cluster topic map for the product. |
| `schema` | Structured-data audit + generate correct, drift-free JSON-LD. |
| `aeo` | AEO/GEO focus — get cited by AI answer engines (extractable passages, entity authority, crawler access). |
| `monitor` | Set up measurement (GSC, GA4 AI-Assistant channel + custom grouping, citation tracking) and a maintenance cadence. |
| `refresh` | Re-run the research workflow (`workflows/aeo-seo-research`-style fan-out) and **rewrite `reference/knowledge-base.md`** with verified, current findings so the standard self-heals instead of decaying. Use when the baked-in date is stale. |

## The dynamic workflow

### Phase 0 — Scope (fast, do not skip)

Determine and confirm in one short exchange (infer what you can; ask only what blocks you):

1. **Target** — a **live URL**, or the **local codebase** in the working directory? (Detect: is there a site here? framework? `robots.txt`/`sitemap`/templates?)
2. **Product / purpose** — what the site sells or does. Be specific; generic input yields generic keywords.
3. **Audience** — who it targets (and locale/language if relevant).
4. **Competitors** — 2–5 names/domains if known (else they'll be discovered).
5. **Mode** — from the arg, else default to `audit`.

Then build a **page inventory** — the key pages/routes and their role (home, product, pricing, blog/articles, docs, about/author). For a local codebase: Glob/Grep templates, route files, and `<head>`/meta/JSON-LD. For a live URL: note the top pages and try `/robots.txt`, `/sitemap.xml`.

### Phase 0.5 — Measure (gather ground truth before reasoning)

For the representative pages (at least home + one product/article), run the **Measure, don't guess** tools per the degradation ladder above:
- Save raw HTML and (if Chrome) rendered DOM to temp files; run `seo-check.mjs` and `render-diff.mjs`; capture `measure-vitals` JSON.
- Collect the JSON outputs into an `evidence` object: `{ seoCheck, renderDiff, vitals }` (any field may be null/n/a).

This evidence is passed into the workflow so auditors cite measured facts instead of guessing, and scores are computed from the rubric.

### Phase 1 — Audit + recon (fan-out via Workflow)

Run the bundled audit workflow. It fans out, in parallel: keyword/intent research, the real AI prompts people ask in this space, a competitor ranking+citation gap (all via web search), and five dimension auditors (technical, content/E-E-A-T, schema, AEO/GEO, off-page), then synthesizes a prioritized plan.

Invoke the **Workflow** tool with `scriptPath` pointing to this skill's `workflows/audit.js`, passing `args`:

```
Workflow({
  scriptPath: "<this skill dir>/workflows/audit.js",
  args: {
    target: "<site name/domain>",
    url: "<live URL or null>",
    product: "<what it sells / its purpose>",
    audience: "<who it targets>",
    competitors: ["<comp1>", "<comp2>"],
    pages: [ { "path": "<file or URL>", "role": "home|product|blog|..." } ],
    isLocal: <true|false>,
    kbPath: "<absolute path to reference/knowledge-base.md>",
    rubricPath: "<absolute path to reference/scoring-rubric.md>",
    evidence: { seoCheck: <seo-check JSON or null>, renderDiff: <render-diff JSON or null>, vitals: <vitals JSON or null> }
  }
})
```

> The skill directory is the folder containing this `SKILL.md`. Build absolute paths from it. On Windows, `kbPath` is e.g. `C:\Users\<you>\.claude\skills\aeo\reference\knowledge-base.md`.

For a **single-mode** request (`keywords`, `schema`, etc.), you may skip the full workflow and run just the relevant part directly (e.g. spawn focused research/audit subagents, or do it inline for a small site). The workflow is the right tool for a full `audit`/`optimize` of a non-trivial site. If the user did **not** opt into multi-agent orchestration and you're outside an audit/optimize of a real site, prefer a lightweight inline pass and offer the full workflow.

When the workflow completes, read its `plan` (the prioritized action plan), plus `audits` and `recon` for detail.

### Phase 2 — Present the plan

Show the user:
- **Scorecard** — per-dimension scores + overall readiness for Google and for AI search.
- **Action plan** — Critical → High → Medium → Low, each with the fix, effort, and which audience it helps.
- **Quick wins** — highest impact / lowest effort first.

In `audit` mode, stop here and ask which items to apply. In `optimize` mode, confirm the batch, then proceed.

### Phase 3 — Apply (optimize mode)

Implement approved fixes. For multi-file work, delegate to the `executor` agent (use `model=opus` for complex changes). Hard rules:

- **Never invent data.** Prices, ratings, review counts, author credentials, dates, `sameAs` profiles, addresses, phone numbers — only use real values the user supplies or that exist on the site. If a value is unknown, leave a clearly-marked `TODO` and list it for the user; do **not** fabricate.
- **No schema drift** — every JSON-LD field must match visible on-page content; generate from the same data the page renders.
- **Server-render primary content** — if content/links/schema are injected client-side only, that's a critical fix (JS-blind AI crawlers miss it).
- **Don't write content that fakes first-hand experience.** Flag where original data, screenshots, author bylines, or expert input are needed — those require the user/human, not invented prose.
- Keep authoring and review in separate passes; verify in Phase 4 with fresh eyes.

### Phase 4 — Verify

After changes, **re-measure** — don't claim a fix works, prove it:
- Re-run `seo-check.mjs` on the changed pages and show the before→after score/check delta.
- Re-run `render-diff.mjs` to confirm content + JSON-LD are now in the **raw server HTML**.
- If CWV fixes were made and Chrome is available, re-run `measure-vitals` and compare.
- Validate structured data shape (required fields, `@id`, no drift) — and point the user to Rich Results Test + validator.schema.org for the official check.
- Report what changed, the measured before/after, what's verified, what still needs human input (real data, off-site campaigns), and the **maintenance cadence** (technical audit every 4–6 weeks; AI-citation/brand-mention audit monthly; cornerstone freshness 7–14 days; full keyword/competitor re-audit quarterly).

## `refresh` mode — keep the standard from decaying

The knowledge base is a snapshot. To regenerate it with current facts, run the bundled research workflow **`workflows/research.js`** (via the Workflow tool, passing `args: { asOfDate: "<today>" }`) — six parallel dimension researchers → adversarial freshness-check → synthesis. If the user hasn't opted into Workflow/multi-agent, run the same six searches as sequential subagents instead. Then **overwrite `reference/knowledge-base.md`** with the returned `synthesis` (keep the section structure), update the "compiled on" date at the top, and tell the user what materially changed since the last version. The original knowledge base was built with exactly this workflow.

## Guardrails

- **GEO is additive, not a replacement** for SEO. Fix fundamentals (rendering, intent match, crawlability) first — they serve both audiences.
- **Off-site authority is mostly human work** (digital PR, earned media, Reddit/Wikipedia/review presence). Deliver these as a concrete roadmap, not code, and never recommend spam (PBNs, paid links, fake reviews, Reddit spam — SpamBrain devalues them in real time).
- **Skip the snake oil.** Don't oversell `llms.txt` (near-zero impact for major LLM crawlers), don't add deprecated FAQ/HowTo markup for rich results, don't write to word-count targets.
- **Be honest about scale.** SEO/AEO results are site-level and take weeks to months; quick wins exist but ranking is not instant. Say so.

## Output

Default to a clear written report (scorecard + action plan). If the user wants artifacts (robots.txt, sitemap, JSON-LD blocks, a content brief, a keyword map), generate them from `reference/snippets.md` patterns with the site's real values. Offer to save a copy of the plan to the repo (e.g. `SEO-AEO-PLAN.md`) when useful.
