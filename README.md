# AEO — rank on Google *and* in AI search

A [Claude Code](https://claude.com/claude-code) **skill** that audits and optimizes any website to rank on **Google** *and* get cited by **AI answer engines** — Google AI Overviews / AI Mode, ChatGPT, Perplexity, Gemini, Claude, and Copilot.

Most "SEO" tooling optimizes for 2024. This skill is built on **2026** ranking reality: passage-level extraction, query fan-out, entity authority, and the fact that most AI crawlers **don't run JavaScript**. It doesn't just *reason* about your site — it **measures** it with dependency-free tools (no Lighthouse, no paid APIs) and refuses to invent numbers.

```
/aeo audit https://yoursite.com      # scorecard + prioritized, fix-ready plan
/aeo optimize ./                     # audit, then apply fixes to the codebase + verify
/aeo keywords                        # keyword/intent + AI-prompt map for your product
/aeo schema                          # structured-data audit + correct JSON-LD
/aeo refresh                         # re-research the 2026 standard so it never goes stale
```

---

## Why this exists

In 2026 every site serves two audiences with different rules:

| | Google classic | AI / answer engines |
|---|---|---|
| Output | 10 blue links | one synthesized answer + a few citations |
| Unit of value | the ranking page | the extractable **passage** |
| JS rendering | yes (delayed 2nd wave) | mostly **no** — raw HTML only |
| Strongest off-site signal | backlinks | **brand mentions** (linked + unlinked) |
| Winning content | comprehensive, intent-matched | self-contained answer-first passages + original data |

Optimizing for one and ignoring the other leaves visibility on the table. This skill targets both with a single, evidence-backed workflow.

## What makes it trustworthy: **measure, don't guess**

Three small, dependency-free tools gather ground truth, which is fed into the audit as facts (not vibes). Anything that can't be measured is reported as `n/a` — never fabricated.

| Tool | Measures | Notes |
|---|---|---|
| [`scripts/seo-check.mjs`](scripts/seo-check.mjs) | Title/meta lengths, single H1, heading hierarchy, canonical/HTTPS/lang, **JSON-LD validity + required props + `@id` + `sameAs`**, **schema-drift** (markup vs visible text), robots.txt AI-crawler allow/block, sitemap, alt %, internal links → JSON + reproducible per-dimension scores | Pure Node, no deps. Has a self-test. |
| [`scripts/render-diff.mjs`](scripts/render-diff.mjs) | Diffs **raw server HTML vs rendered DOM** to prove whether content/JSON-LD/links are server-rendered or client-only — the single most important AEO signal (JS-blind AI crawlers see only raw HTML) | Pure Node, no deps. |
| [`scripts/measure-vitals.js`](scripts/measure-vitals.js) | Real **lab Web Vitals** via injected `PerformanceObserver`: LCP, CLS, INP, TTFB, long tasks, DOM size, render-blocking count | Runs in Chrome via Claude-in-Chrome. Labeled lab/diagnostic — **not** field CrUX. |

Scores are computed from these checks by an explicit, reproducible [scoring rubric](reference/scoring-rubric.md) — run the analyzer twice, get the same number.

## Try the tools directly (no Claude Code required)

```bash
# Audit a saved page + its robots.txt + sitemap
node scripts/seo-check.mjs page.html --robots robots.txt --sitemap sitemap.xml

# Or pipe a live page's raw HTML straight in
curl -sSL https://example.com | node scripts/seo-check.mjs

# Prove server-rendered vs client-only (you supply both snapshots)
node scripts/render-diff.mjs --raw raw.html --dom rendered.html

# Verify the analyzer itself
node scripts/seo-check.mjs --self-test
```

`seo-check.mjs` emits JSON: `{ score, dimensions, counts, checks:[{id,dimension,label,status,detail,evidence}] }`.

## Repository layout

```
.
├── SKILL.md                      # the skill: dynamic audit → plan → apply → verify workflow
├── reference/
│   ├── knowledge-base.md         # the 2026 SEO+AEO standard (research-backed, freshness-checked)
│   ├── snippets.md               # copy-paste JSON-LD, robots.txt, llms.txt, title/meta, answer blocks
│   └── scoring-rubric.md         # how scores are computed from evidence
├── scripts/
│   ├── seo-check.mjs             # deterministic static analyzer (+ self-test)
│   ├── render-diff.mjs           # SSR vs CSR prover
│   ├── measure-vitals.js         # browser-injectable Web Vitals probe
│   └── __fixtures__/sample.html  # seeded fixture for the self-test
└── workflows/
    ├── audit.js                  # fan-out: recon + 5 dimension auditors + synthesis
    └── research.js               # `refresh` mode: re-research the 2026 standard
```

## Install as a Claude Code skill

Clone the repo into your Claude Code skills directory as `aeo`:

```bash
# macOS / Linux
git clone https://github.com/jumpino27/AEO-SEO-SKILL.git ~/.claude/skills/aeo
```

```powershell
# Windows (PowerShell)
git clone https://github.com/jumpino27/AEO-SEO-SKILL.git "$env:USERPROFILE\.claude\skills\aeo"
```

### …or just ask your AI agent to install it

Don't want to touch the terminal? Paste this to Claude Code (or any LLM coding agent with shell access):

> Install the **aeo** skill globally from https://github.com/jumpino27/AEO-SEO-SKILL — clone the repo into my Claude Code skills directory as `aeo` (`~/.claude/skills/aeo`, or `%USERPROFILE%\.claude\skills\aeo` on Windows), then run its self-test (`node scripts/seo-check.mjs --self-test`) and confirm the `/aeo` skill is available.

Then in Claude Code, run `/aeo` (or just ask it to "audit my site for SEO and AI search"). Requires [Node.js](https://nodejs.org) 18+ for the analyzers. The live Web-Vitals / render-diff step uses the [Claude in Chrome](https://claude.ai/chrome) extension; without it, the skill degrades gracefully to raw-HTML + static analysis and marks unavailable metrics `n/a`.

## Modes

| Mode | Does |
|---|---|
| `audit` *(default)* | Full audit → scorecard + prioritized action plan. No code changes unless approved. |
| `optimize` | Audit, then apply approved fixes and **re-measure** to prove they worked. |
| `keywords` | Keyword + intent + real AI-prompt research and a pillar/cluster topic map. |
| `schema` | Structured-data audit + correct, drift-free JSON-LD. |
| `aeo` | AEO/GEO focus — get cited by AI answer engines. |
| `monitor` | Set up GSC, GA4 AI-Assistant channel + custom grouping, citation tracking, cadence. |
| `refresh` | Re-run the research workflow and rewrite the knowledge base with current facts. |

## Honest limitations

- **Lab ≠ field.** The Web-Vitals probe is single-session/synthetic. Google ranks on 75th-percentile **field** data (CrUX) — that needs the PageSpeed Insights API, intentionally out of scope here.
- **Off-page is partial.** Real backlink profiles and AI citation-share need paid data (Ahrefs/Profound/etc.). The skill verifies what it can (do your `sameAs` profiles resolve? is the entity grounded?) and delivers the rest as a **human roadmap** — never a fabricated score.
- **No snake oil.** It won't oversell `llms.txt`, add deprecated FAQ/HowTo markup for rich results, recommend PBNs/paid links, or write content that fakes first-hand experience. SEO/AEO results are site-level and take weeks to months — the skill says so.

## How the knowledge base was built

Not from a single model's priors. The standard in [`reference/knowledge-base.md`](reference/knowledge-base.md) was produced by a multi-agent research workflow — six parallel web-search agents (technical SEO, content/E-E-A-T, AEO/GEO, structured data, keyword research, off-page/brand) → an **adversarial freshness-check pass** that corrected stale advice → synthesis. `/aeo refresh` re-runs this so the skill self-heals as the landscape shifts.

## License

[MIT](LICENSE) © 2026 Jumpino (Gabriel Stancuta)

---

*Built with [Claude Code](https://claude.com/claude-code).*
