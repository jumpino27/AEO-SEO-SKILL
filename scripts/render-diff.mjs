#!/usr/bin/env node
// render-diff.mjs — prove whether content is server-rendered or client-only.
// No deps, no network. Node >=18.
//
// JS-blind AI crawlers (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Bytespider)
// fetch RAW HTML only and never run JS. Googlebot defers JS to a delayed 2nd wave.
// So anything present only after JS runs is invisible (or late) to them.
//
// The caller supplies two snapshots of the SAME url:
//   --raw  <file|->   RAW server HTML        (from WebFetch / curl — no JS)
//   --dom  <file|->   RENDERED DOM outerHTML (from Chrome via mcp__claude-in-chrome__read_page
//                                             or javascript_tool: document.documentElement.outerHTML)
//
// Usage:
//   node render-diff.mjs --raw raw.html --dom rendered.html
//   node render-diff.mjs --raw raw.html --dom rendered.html --json
//
// Output: human summary (default) or JSON (--json) reporting what exists ONLY after JS:
//   text volume delta, JSON-LD blocks, <a href> links, headings, <title>, meta description.

import fs from 'node:fs'

const stripComments = (h) => h.replace(/<!--[\s\S]*?-->/g, '')
const visibleText = (h) => {
  let t = h.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
  t = t.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
  t = t.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ')
  return t.replace(/\s+/g, ' ').trim()
}
const words = (h) => { const v = visibleText(h); return v ? v.split(/\s+/).length : 0 }
const jsonLdCount = (h) => (h.match(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>/gi) || []).length
const linkHrefs = (h) => {
  const out = new Set()
  const re = /<a\b[^>]*\bhref\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi
  let m
  while ((m = re.exec(h))) { const href = m[2] ?? m[3] ?? m[4]; if (href && !href.startsWith('#')) out.add(href) }
  return out
}
const headings = (h) => (h.match(/<h[1-6]\b/gi) || []).length
const title = (h) => { const m = h.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i); return m ? m[1].trim() : null }
const metaDesc = (h) => /<meta\b[^>]*name\s*=\s*["']description["']/i.test(h)

function parseArgs(argv) {
  const o = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--raw') o.raw = argv[++i]
    else if (a === '--dom') o.dom = argv[++i]
    else if (a === '--json') o.json = true
  }
  return o
}
const read = (p) => (p === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(p, 'utf8'))

function main() {
  const o = parseArgs(process.argv.slice(2))
  if (!o.raw || !o.dom) {
    console.error('Usage: node render-diff.mjs --raw <raw.html|-> --dom <rendered.html|-> [--json]')
    process.exit(1)
  }
  const raw = stripComments(read(o.raw))
  const dom = stripComments(read(o.dom))

  const rW = words(raw), dW = words(dom)
  const rawLinks = linkHrefs(raw), domLinks = linkHrefs(dom)
  const linksOnlyInDom = [...domLinks].filter((l) => !rawLinks.has(l))

  const textDeltaPct = dW === 0 ? 0 : Math.round(((dW - rW) / Math.max(dW, 1)) * 100)
  const jsonRaw = jsonLdCount(raw), jsonDom = jsonLdCount(dom)

  const findings = []
  // The headline check: is the bulk of content missing from raw HTML?
  if (rW < 50 && dW >= 100) {
    findings.push({ severity: 'critical', id: 'csr.body', msg: `RAW HTML has only ${rW} words but rendered DOM has ${dW}. Primary content is client-rendered and INVISIBLE to JS-blind AI crawlers.` })
  } else if (textDeltaPct >= 40) {
    findings.push({ severity: 'high', id: 'csr.partial', msg: `${textDeltaPct}% of visible text appears only after JS (raw ${rW} → rendered ${dW} words). Move key content into server HTML.` })
  } else {
    findings.push({ severity: 'ok', id: 'ssr.text', msg: `Server HTML contains the bulk of content (raw ${rW} / rendered ${dW} words, +${textDeltaPct}%).` })
  }
  if (jsonRaw === 0 && jsonDom > 0) {
    findings.push({ severity: 'high', id: 'csr.jsonld', msg: `${jsonDom} JSON-LD block(s) are injected by JS and absent from raw HTML — JS-blind AI crawlers won't see your structured data.` })
  } else if (jsonDom > 0) {
    findings.push({ severity: 'ok', id: 'ssr.jsonld', msg: `JSON-LD present in raw HTML (${jsonRaw} block(s)).` })
  }
  if (!title(raw) && title(dom)) findings.push({ severity: 'high', id: 'csr.title', msg: 'Title is set by JS — missing from raw HTML.' })
  if (!metaDesc(raw) && metaDesc(dom)) findings.push({ severity: 'high', id: 'csr.meta', msg: 'Meta description is set by JS — missing from raw HTML.' })
  if (linksOnlyInDom.length > 5) findings.push({ severity: 'medium', id: 'csr.links', msg: `${linksOnlyInDom.length} internal/outbound links exist only after JS — crawlers may not discover them. Use real <a href> in server HTML.` })
  if (headings(raw) === 0 && headings(dom) > 0) findings.push({ severity: 'high', id: 'csr.headings', msg: 'All headings are JS-injected — no document outline in raw HTML.' })

  const summary = {
    raw_words: rW, dom_words: dW, text_only_in_js_pct: textDeltaPct,
    jsonld_raw: jsonRaw, jsonld_dom: jsonDom,
    links_only_in_dom: linksOnlyInDom.length,
    verdict: findings.some((f) => f.severity === 'critical') ? 'CLIENT-RENDERED (critical)' :
      findings.some((f) => f.severity === 'high') ? 'PARTIALLY CLIENT-RENDERED' : 'SERVER-RENDERED',
    findings,
  }

  if (o.json) { console.log(JSON.stringify(summary, null, 2)); return }
  console.log(`Render verdict: ${summary.verdict}`)
  console.log(`  raw HTML: ${rW} words, ${jsonRaw} JSON-LD | rendered DOM: ${dW} words, ${jsonDom} JSON-LD`)
  for (const f of findings) console.log(`  [${f.severity.toUpperCase()}] ${f.msg}`)
}
main()
