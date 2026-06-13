#!/usr/bin/env node
// seo-check.mjs — dependency-free deterministic SEO/AEO static analyzer.
// No npm deps, no network. Node >=18.
//
// Usage:
//   node seo-check.mjs <file.html> [--robots robots.txt] [--sitemap sitemap.xml] [--base https://example.com]
//   node seo-check.mjs --html <file.html> [...]
//   node seo-check.mjs --dir <dir>            # analyze every *.html under dir
//   cat page.html | node seo-check.mjs        # read HTML from stdin
//   node seo-check.mjs --self-test            # run built-in fixture assertions
//
// Output: JSON { target, score, dimensions, checks:[{id,dimension,label,status,detail,evidence}], counts }
// status: pass | fail | warn | info
// Exit code: 0 normally; 2 if --self-test fails.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// ---------- tiny HTML helpers (regex-based; sufficient for SEO surface) ----------
const stripComments = (h) => h.replace(/<!--[\s\S]*?-->/g, '')
const between = (h, tag) => {
  const m = h.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'))
  return m ? m[1].trim() : null
}
const allBetween = (h, tag) => {
  const out = []
  const re = new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)<\\/${tag}>`, 'gi')
  let m
  while ((m = re.exec(h))) out.push({ attrs: m[1], inner: m[2] })
  return out
}
const allSelfClosing = (h, tag) => {
  const out = []
  const re = new RegExp(`<${tag}\\b([^>]*?)\\/?>`, 'gi')
  let m
  while ((m = re.exec(h))) out.push(m[1])
  return out
}
const attr = (attrs, name) => {
  const m = attrs.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))
  return m ? (m[2] ?? m[3] ?? m[4] ?? '') : null
}
const visibleText = (h) => {
  let t = h.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
  t = t.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
  t = t.replace(/<[^>]+>/g, ' ')
  t = t.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z]+;/gi, ' ')
  return t.replace(/\s+/g, ' ').trim()
}

// ---------- check accumulator ----------
function makeChecks() {
  const checks = []
  const add = (dimension, status, id, label, detail = '', evidence = '') =>
    checks.push({ id, dimension, label, status, detail, evidence })
  return { checks, add }
}

// ---------- JSON-LD ----------
const REQUIRED_PROPS = {
  Organization: ['name', 'url'],
  Person: ['name'],
  Article: ['headline', 'author', 'datePublished'],
  NewsArticle: ['headline', 'author', 'datePublished'],
  BlogPosting: ['headline', 'author', 'datePublished'],
  Product: ['name'],
  BreadcrumbList: ['itemListElement'],
  LocalBusiness: ['name', 'address'],
  WebSite: ['name', 'url'],
  Review: ['reviewRating', 'author'],
  FAQPage: ['mainEntity'],
}
const DRIFT_KEYS = ['price', 'headline', 'name', 'ratingValue', 'reviewCount', 'datePublished', 'dateModified', 'telephone']

function collectLiterals(obj, keys, acc) {
  if (obj == null) return
  if (Array.isArray(obj)) return obj.forEach((o) => collectLiterals(o, keys, acc))
  if (typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (keys.includes(k) && (typeof v === 'string' || typeof v === 'number')) {
        acc.push({ key: k, value: String(v) })
      }
      collectLiterals(v, keys, acc)
    }
  }
}
function collectTypes(obj, acc) {
  if (obj == null) return
  if (Array.isArray(obj)) return obj.forEach((o) => collectTypes(o, acc))
  if (typeof obj === 'object') {
    if (obj['@type']) acc.push(...[].concat(obj['@type']))
    for (const v of Object.values(obj)) collectTypes(v, acc)
  }
}
function hasIdSomewhere(obj) {
  if (obj == null || typeof obj !== 'object') return false
  if (Array.isArray(obj)) return obj.some(hasIdSomewhere)
  if (obj['@id']) return true
  return Object.values(obj).some(hasIdSomewhere)
}
function findSameAs(obj, acc) {
  if (obj == null || typeof obj !== 'object') return
  if (Array.isArray(obj)) return obj.forEach((o) => findSameAs(o, acc))
  if (obj.sameAs) acc.push(...[].concat(obj.sameAs))
  Object.values(obj).forEach((v) => findSameAs(v, acc))
}

function analyzeJsonLd(html, vis, add) {
  const blocks = allBetween(html, 'script').filter((b) => /type\s*=\s*["']application\/ld\+json["']/i.test(b.attrs))
  if (blocks.length === 0) {
    add('schema', 'fail', 'jsonld.present', 'No JSON-LD structured data found', 'AI engines and Google use JSON-LD to disambiguate entities. Add Organization + content-type schema.')
    return
  }
  add('schema', 'pass', 'jsonld.present', `${blocks.length} JSON-LD block(s) found`)
  const allTypes = new Set()
  let parsedOk = 0
  let hasOrg = false, hasPerson = false
  blocks.forEach((b, i) => {
    let data
    try {
      data = JSON.parse(b.inner.trim())
      parsedOk++
    } catch (e) {
      add('schema', 'fail', `jsonld.parse.${i}`, `JSON-LD block #${i + 1} is invalid JSON`, String(e.message))
      return
    }
    const types = []
    collectTypes(data, types)
    types.forEach((t) => allTypes.add(t))
    if (types.includes('Organization')) hasOrg = true
    if (types.includes('Person')) hasPerson = true

    // required props per type
    for (const t of new Set(types)) {
      const req = REQUIRED_PROPS[t]
      if (!req) continue
      const flat = JSON.stringify(data)
      const missing = req.filter((p) => !new RegExp(`"${p}"\\s*:`).test(flat))
      if (missing.length) {
        add('schema', 'warn', `jsonld.req.${t}.${i}`, `${t} missing recommended properties: ${missing.join(', ')}`)
      }
    }

    // @id presence (entity linking)
    if (/Organization|Person|Product|Article|WebSite/.test(types.join(','))) {
      add('schema', hasIdSomewhere(data) ? 'pass' : 'warn', `jsonld.id.${i}`,
        hasIdSomewhere(data) ? `Block #${i + 1} uses @id (entity linking)` : `Block #${i + 1} has no @id — add stable @id for cross-page entity linking`)
    }

    // sameAs richness for Organization/Person
    if (types.includes('Organization') || types.includes('Person')) {
      const sa = []
      findSameAs(data, sa)
      add('schema', sa.length >= 3 ? 'pass' : 'warn', `jsonld.sameas.${i}`,
        sa.length >= 3 ? `${sa.length} sameAs links (good entity grounding)` : `Only ${sa.length} sameAs link(s) — add Wikipedia/Wikidata/LinkedIn/Crunchbase for AI entity grounding`)
    }

    // schema-drift: literal values should appear in visible text
    const lits = []
    collectLiterals(data, DRIFT_KEYS, lits)
    const visLower = vis.toLowerCase()
    for (const { key, value } of lits) {
      if (value.length < 2) continue
      if (key === 'datePublished' || key === 'dateModified') continue // dates rarely rendered verbatim
      const needle = key === 'price' ? value.replace(/\.00$/, '') : value
      if (!visLower.includes(needle.toLowerCase().slice(0, 60))) {
        add('schema', 'warn', `jsonld.drift.${key}.${i}`,
          `Possible schema drift: ${key}="${value}" not found in visible page text`,
          'Schema must match what users see — Google & AI engines penalize mismatch.', value)
      }
    }
  })
  // Entity foundation: Organization (businesses) OR Person (personal brands) satisfies it.
  const entity = hasOrg ? 'Organization' : hasPerson ? 'Person' : null
  add('schema', entity ? 'pass' : 'fail', 'jsonld.org',
    entity ? `Entity foundation present (${[hasOrg && 'Organization', hasPerson && 'Person'].filter(Boolean).join(' + ')})`
           : 'No Organization/Person entity schema — add the entity foundation site-wide')
  add('aeo', entity ? 'pass' : 'warn', 'jsonld.entity', entity ? `${entity} entity present for AI grounding` : 'No Organization/Person entity for AI engines to ground on')
  return { types: [...allTypes], blocks: blocks.length, parsedOk }
}

// ---------- robots.txt ----------
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Googlebot']
function parseRobots(txt) {
  const groups = []
  let cur = null
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim()
    if (!line) continue
    const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i)
    if (!m) continue
    const field = m[1].toLowerCase()
    const val = m[2].trim()
    if (field === 'user-agent') {
      if (!cur || cur._rulesStarted) {
        cur = { agents: [val], allow: [], disallow: [], _rulesStarted: false }
        groups.push(cur)
      } else {
        cur.agents.push(val)
      }
    } else if (field === 'disallow' && cur) {
      cur._rulesStarted = true
      cur.disallow.push(val)
    } else if (field === 'allow' && cur) {
      cur._rulesStarted = true
      cur.allow.push(val)
    }
  }
  return groups
}
function botBlocked(groups, bot) {
  const named = groups.find((g) => g.agents.some((a) => a.toLowerCase() === bot.toLowerCase()))
  const star = groups.find((g) => g.agents.includes('*'))
  const g = named || star
  if (!g) return false // no rule = allowed
  // blocked from root if Disallow: / and no Allow: / overriding
  const blocksRoot = g.disallow.includes('/')
  const allowsRoot = g.allow.includes('/')
  return blocksRoot && !allowsRoot
}
function analyzeRobots(txt, add) {
  const groups = parseRobots(txt)
  for (const bot of AI_BOTS) {
    const blocked = botBlocked(groups, bot)
    const isSearch = bot === 'Googlebot'
    add(isSearch ? 'technical' : 'aeo', blocked ? (isSearch ? 'fail' : 'warn') : 'pass',
      `robots.${bot}`,
      blocked ? `${bot} is BLOCKED in robots.txt` : `${bot} is allowed`,
      blocked && bot === 'Google-Extended' ? 'Note: blocking Google-Extended only affects Gemini/AI-Overview grounding, not normal indexing.' : '')
  }
  // blocked CSS/JS
  const star = groups.find((g) => g.agents.includes('*'))
  if (star) {
    const blocksAssets = star.disallow.some((d) => /\.(css|js)|\/assets|\/static|\/_next/i.test(d))
    add('technical', blocksAssets ? 'fail' : 'pass', 'robots.assets',
      blocksAssets ? 'robots.txt may block render-critical CSS/JS' : 'CSS/JS not obviously blocked')
  }
  const hasSitemap = /sitemap\s*:/i.test(txt)
  add('technical', hasSitemap ? 'pass' : 'warn', 'robots.sitemap', hasSitemap ? 'Sitemap declared in robots.txt' : 'No Sitemap directive in robots.txt')
}

// ---------- core HTML analysis ----------
function analyzeHtml(html, opts = {}) {
  const { add, checks } = makeChecks()
  html = stripComments(html)
  const vis = visibleText(html)
  const wordCount = vis ? vis.split(/\s+/).length : 0

  // title
  const title = between(html, 'title')
  if (!title) add('content', 'fail', 'title.present', 'Missing <title>')
  else {
    add('content', 'pass', 'title.present', 'Title present', '', title)
    const len = title.length
    add('content', len > 0 && len <= 60 ? 'pass' : 'warn', 'title.length',
      `Title length ${len} chars`, len > 60 ? 'Keep <60 chars so it is not truncated in SERPs/AI citations.' : '')
  }

  // meta description
  const metas = allSelfClosing(html, 'meta')
  const descMeta = metas.find((a) => /name\s*=\s*["']description["']/i.test(a))
  if (!descMeta) add('content', 'fail', 'meta.desc', 'Missing meta description')
  else {
    const c = attr(descMeta, 'content') || ''
    add('content', c.length >= 120 && c.length <= 158 ? 'pass' : 'warn', 'meta.desc',
      `Meta description ${c.length} chars`, (c.length < 120 || c.length > 158) ? 'Aim for 120–158 chars; doubles as AI-citation supporting text.' : '', c)
  }

  // viewport / charset / lang
  add('technical', metas.some((a) => /name\s*=\s*["']viewport["']/i.test(a)) ? 'pass' : 'warn', 'meta.viewport', 'Viewport meta (mobile-first)')
  add('technical', /<meta\b[^>]*charset/i.test(html) ? 'pass' : 'warn', 'meta.charset', 'Charset declared')
  const htmlTag = html.match(/<html\b([^>]*)>/i)
  add('technical', htmlTag && attr(htmlTag[1], 'lang') ? 'pass' : 'warn', 'html.lang', htmlTag && attr(htmlTag[1], 'lang') ? `lang="${attr(htmlTag[1], 'lang')}"` : 'Missing <html lang>')

  // canonical
  const links = allSelfClosing(html, 'link')
  const canon = links.find((a) => /rel\s*=\s*["']canonical["']/i.test(a))
  if (!canon) add('technical', 'warn', 'canonical', 'No canonical link — add a self-referencing absolute canonical')
  else {
    const href = attr(canon, 'href') || ''
    const abs = /^https?:\/\//i.test(href)
    add('technical', abs ? 'pass' : 'warn', 'canonical', `Canonical: ${href}`, abs ? '' : 'Use an absolute URL.', href)
    if (abs) add('technical', href.startsWith('https') ? 'pass' : 'warn', 'canonical.https', href.startsWith('https') ? 'Canonical is HTTPS' : 'Canonical not HTTPS')
  }

  // headings
  const h1s = allBetween(html, 'h1')
  add('content', h1s.length === 1 ? 'pass' : 'fail', 'h1.count', `${h1s.length} <h1> (want exactly 1)`)
  const levels = []
  const hRe = /<h([1-6])\b[^>]*>/gi
  let hm
  while ((hm = hRe.exec(html))) levels.push(Number(hm[1]))
  let skip = false
  for (let i = 1; i < levels.length; i++) if (levels[i] - levels[i - 1] > 1) skip = true
  add('content', skip ? 'warn' : 'pass', 'heading.hierarchy', skip ? 'Heading levels skip (e.g. H2→H4)' : 'Heading hierarchy is sequential', '', levels.join('>'))

  // images alt
  const imgs = allSelfClosing(html, 'img')
  const withAlt = imgs.filter((a) => attr(a, 'alt') != null && (attr(a, 'alt') || '').trim() !== '')
  if (imgs.length) {
    const pct = Math.round((withAlt.length / imgs.length) * 100)
    add('content', pct >= 90 ? 'pass' : 'warn', 'img.alt', `${pct}% of ${imgs.length} images have alt text`)
  }

  // links / internal-external
  const aTags = allBetween(html, 'a')
  const hrefs = aTags.map((t) => attr(t.attrs, 'href')).filter(Boolean)
  const internal = hrefs.filter((h) => h.startsWith('/') || (opts.base && h.includes(opts.base))).length
  add('content', internal >= 3 ? 'pass' : 'warn', 'links.internal', `${internal} internal link(s)`, internal < 3 ? 'Add internal links (pillar/cluster) — orphan-ish page.' : '')

  // word count / thin content
  add('content', wordCount >= 300 ? 'pass' : 'warn', 'content.words', `${wordCount} words of visible text`, wordCount < 300 ? 'Thin content; ensure it fully satisfies intent.' : '')

  // answer-first heuristic: is there an early self-contained passage under a heading?
  const firstHeadingIdx = html.search(/<h[12]\b/i)
  const earlyText = firstHeadingIdx >= 0 ? visibleText(html.slice(firstHeadingIdx, firstHeadingIdx + 1500)) : ''
  add('aeo', earlyText.length > 80 ? 'pass' : 'warn', 'aeo.answerfirst',
    earlyText.length > 80 ? 'Substantive text follows the first heading (extractable)' : 'Little text right after first heading — lead sections with a direct answer')

  // freshness signal
  add('aeo', /last updated|updated on|dateModified/i.test(html) ? 'pass' : 'info', 'aeo.freshness',
    /last updated|updated on|dateModified/i.test(html) ? 'Freshness signal present' : 'No visible "last updated" — add for AI freshness weighting')

  // JSON-LD
  analyzeJsonLd(html, vis, add)

  return { checks, vis, wordCount }
}

// ---------- scoring (rubric) ----------
const DIMS = ['technical', 'content', 'schema', 'aeo']
function score(checks) {
  const dims = {}
  for (const d of DIMS) {
    const cs = checks.filter((c) => c.dimension === d && c.status !== 'info')
    if (!cs.length) { dims[d] = null; continue }
    const pts = cs.reduce((s, c) => s + (c.status === 'pass' ? 1 : c.status === 'warn' ? 0.5 : 0), 0)
    dims[d] = Math.round((pts / cs.length) * 100)
  }
  const vals = Object.values(dims).filter((v) => v != null)
  const overall = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null
  return { dimensions: dims, overall }
}

// ---------- sitemap ----------
function analyzeSitemap(xml, add) {
  const locs = (xml.match(/<loc>/gi) || []).length
  const lastmods = (xml.match(/<lastmod>/gi) || []).length
  add('technical', locs > 0 ? 'pass' : 'fail', 'sitemap.urls', `${locs} URL(s) in sitemap`)
  if (locs > 50000) add('technical', 'warn', 'sitemap.size', 'Sitemap exceeds 50,000 URLs — split it')
  add('technical', lastmods >= locs && locs > 0 ? 'pass' : 'warn', 'sitemap.lastmod', `${lastmods}/${locs} entries have <lastmod>`)
}

// ---------- runner ----------
function run(htmlFile, html, opts) {
  const { checks } = analyzeHtml(html, opts)
  const all = [...checks]
  if (opts.robots) analyzeRobots(opts.robots, (...a) => all.push(toCheck(...a)))
  if (opts.sitemap) analyzeSitemap(opts.sitemap, (...a) => all.push(toCheck(...a)))
  const { dimensions, overall } = score(all)
  return {
    target: htmlFile || '(stdin)',
    score: overall,
    dimensions,
    counts: {
      pass: all.filter((c) => c.status === 'pass').length,
      warn: all.filter((c) => c.status === 'warn').length,
      fail: all.filter((c) => c.status === 'fail').length,
      info: all.filter((c) => c.status === 'info').length,
    },
    checks: all,
  }
}
const toCheck = (dimension, status, id, label, detail = '', evidence = '') => ({ id, dimension, label, status, detail, evidence })

// ---------- CLI ----------
function parseArgs(argv) {
  const o = {}
  const pos = []
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--self-test') o.selfTest = true
    else if (a === '--dir') o.dir = argv[++i]
    else if (a === '--html') o.html = argv[++i]
    else if (a === '--robots') o.robotsFile = argv[++i]
    else if (a === '--sitemap') o.sitemapFile = argv[++i]
    else if (a === '--base') o.base = argv[++i]
    else if (!a.startsWith('--')) pos.push(a)
  }
  if (!o.html && pos[0]) o.html = pos[0]
  return o
}

function readStdin() {
  try { return fs.readFileSync(0, 'utf8') } catch { return '' }
}

function selfTest() {
  const fixture = path.join(__dirname, '__fixtures__', 'sample.html')
  const html = fs.readFileSync(fixture, 'utf8')
  const res = run(fixture, html, {})
  const byId = Object.fromEntries(res.checks.map((c) => [c.id, c]))
  const expect = [
    ['title.present', 'pass'],
    ['meta.desc', 'fail'],          // fixture intentionally omits meta description
    ['h1.count', 'fail'],           // fixture has two H1s
    ['heading.hierarchy', 'warn'],  // fixture skips H2->H4
    ['jsonld.org', 'pass'],         // fixture has Organization
    ['jsonld.drift.price.1', 'warn'], // fixture price in schema not in visible text
  ]
  let ok = true
  const report = []
  for (const [id, want] of expect) {
    const got = byId[id]?.status
    const pass = got === want
    if (!pass) ok = false
    report.push(`${pass ? 'OK ' : 'XX '} ${id}: expected ${want}, got ${got ?? '(absent)'}`)
  }
  console.log(report.join('\n'))
  console.log(ok ? '\nSELF-TEST PASSED' : '\nSELF-TEST FAILED')
  process.exit(ok ? 0 : 2)
}

function main() {
  const o = parseArgs(process.argv.slice(2))
  if (o.selfTest) return selfTest()

  const opts = { base: o.base }
  if (o.robotsFile && fs.existsSync(o.robotsFile)) opts.robots = fs.readFileSync(o.robotsFile, 'utf8')
  if (o.sitemapFile && fs.existsSync(o.sitemapFile)) opts.sitemap = fs.readFileSync(o.sitemapFile, 'utf8')

  if (o.dir) {
    const files = []
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
      const p = path.join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (/\.html?$/i.test(e.name)) files.push(p)
    })
    walk(o.dir)
    const results = files.map((f) => run(f, fs.readFileSync(f, 'utf8'), opts))
    console.log(JSON.stringify({ dir: o.dir, pages: results.length, results }, null, 2))
    return
  }

  const html = o.html ? fs.readFileSync(o.html, 'utf8') : readStdin()
  if (!html.trim()) {
    console.error('No HTML provided. Pass a file, --html <file>, --dir <dir>, or pipe HTML via stdin.')
    process.exit(1)
  }
  console.log(JSON.stringify(run(o.html, html, opts), null, 2))
}

main()
