/*
 * measure-vitals.js — hand-rolled Web Vitals + page-health probe. NO library, NO deps.
 *
 * HOW THE SKILL USES THIS (no Lighthouse, no PageSpeed API):
 *   1. Open the target URL in Chrome via mcp__claude-in-chrome__navigate.
 *   2. Inject the IIFE below with mcp__claude-in-chrome__javascript_tool. It installs
 *      PerformanceObservers and stashes results on window.__AEO_VITALS__.
 *   3. Interact a little (scroll, click a button/link) so INP has real interactions to measure.
 *   4. After ~3–5s, read window.__AEO_VITALS__ back with another javascript_tool call.
 *
 * IMPORTANT HONESTY: these are LAB / single-session synthetic numbers from one device and
 * network, NOT field CrUX data (which needs the PageSpeed Insights/CrUX API). Google ranks
 * on the 75th percentile of FIELD data. Treat these as diagnostic ("is this page roughly
 * fast or clearly broken?"), and say so in the report. Thresholds used for the verdict are
 * Google's: LCP<=2500ms good / <=4000 needs-improvement; INP<=200 good / <=500 ni;
 * CLS<=0.1 good / <=0.25 ni.
 */

// Works whether loaded in Node (as a snippet holder) or pasted in a browser.
const root = typeof window !== 'undefined' ? window : globalThis;

// ---- snippet A: install observers (inject once, right after navigation) ----
root.AEO_INSTALL = `(() => {
  const S = (window.__AEO_VITALS__ = window.__AEO_VITALS__ || {
    lcp: 0, cls: 0, inp: 0, ttfb: 0, longTasks: 0, longTaskTime: 0,
    domNodes: 0, domDepth: 0, renderBlocking: 0, transferKB: 0, started: Date.now()
  });
  try {
    const nav = performance.getEntriesByType('navigation')[0];
    if (nav) { S.ttfb = Math.round(nav.responseStart); S.transferKB = Math.round((nav.transferSize||0)/1024); }
  } catch (e) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) S.lcp = Math.round(e.startTime); })
    .observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) S.cls += e.value; })
    .observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) {
      const d = e.duration; if (d > S.inp) S.inp = Math.round(d); } })
    .observe({ type: 'event', buffered: true, durationThreshold: 16 }); } catch (e) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { S.longTasks++; S.longTaskTime += Math.round(e.duration); } })
    .observe({ type: 'longtask', buffered: true }); } catch (e) {}
  try {
    S.renderBlocking = performance.getEntriesByType('resource')
      .filter(r => (r.renderBlockingStatus === 'blocking') ||
        (/\\.css($|\\?)/.test(r.name) && r.startTime < (S.lcp||3000))).length;
  } catch (e) {}
  const all = document.getElementsByTagName('*');
  S.domNodes = all.length;
  let depth = 0; for (const el of all) { let d = 0, p = el; while ((p = p.parentElement)) d++; if (d > depth) depth = d; }
  S.domDepth = depth;
  return 'AEO vitals observers installed';
})()`;

// ---- snippet B: read results (inject after a few seconds + some interaction) ----
root.AEO_READ = `(() => {
  const S = window.__AEO_VITALS__ || {};
  const grade = (v, good, ni) => v == null ? 'n/a' : v <= good ? 'good' : v <= ni ? 'needs-improvement' : 'poor';
  return {
    lab_note: 'Single-session LAB metrics from this device/network — NOT field CrUX. Diagnostic only.',
    ttfb_ms: S.ttfb, lcp_ms: S.lcp, cls: Math.round((S.cls||0)*1000)/1000, inp_ms: S.inp,
    longTasks: S.longTasks, longTaskTime_ms: S.longTaskTime,
    domNodes: S.domNodes, domDepth: S.domDepth,
    renderBlocking: S.renderBlocking, transferKB: S.transferKB,
    grades: {
      lcp: grade(S.lcp, 2500, 4000),
      inp: S.inp ? grade(S.inp, 200, 500) : 'no-interaction-measured',
      cls: grade(S.cls, 0.1, 0.25),
    },
    flags: [
      S.domNodes > 1500 ? 'DOM > 1500 nodes (hurts INP/rendering)' : null,
      S.domDepth > 32 ? 'DOM depth > 32' : null,
      S.longTaskTime > 500 ? ('Long tasks total ' + S.longTaskTime + 'ms (blocks interactivity → INP)') : null,
      S.ttfb > 800 ? ('TTFB ' + S.ttfb + 'ms is slow (>800ms)') : null,
      S.renderBlocking > 5 ? (S.renderBlocking + ' render-blocking resources') : null,
    ].filter(Boolean)
  };
})()`;

/* Node: export the snippet strings so the skill can read them; print help if run directly. */
if (typeof module !== 'undefined') {
  module.exports = { AEO_INSTALL: root.AEO_INSTALL, AEO_READ: root.AEO_READ };
  if (require.main === module) {
    console.log('This file holds browser-injectable snippets (AEO_INSTALL / AEO_READ).');
    console.log('Inject them via mcp__claude-in-chrome__javascript_tool — see header comment.');
  }
}
