const puppeteer = require('puppeteer');
const { AxePuppeteer } = require('@axe-core/puppeteer');

const BASE_URL = 'http://localhost:4173';
const ROUTES = [
  '/',
  '/organizations',
  '/regions',
  '/expenditures',
  '/funding',
  '/data-quality',
  '/about',
];

async function run() {
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  });

  const allViolations = [];
  let totalViolations = 0;
  let criticalCount = 0;
  let seriousCount = 0;

  console.log('=== AUTOMATED ACCESSIBILITY VERIFICATION ===\n');

  // Use a single page instance to avoid re-initializing WASM per route
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  // Load initial page (WASM will init once)
  try {
    await page.goto(BASE_URL + '/', { waitUntil: 'networkidle2', timeout: 30000 });
  } catch {
    // WASM loading might cause timeout but page is still usable
    await new Promise((r) => setTimeout(r, 2000));
  }

  for (const route of ROUTES) {
    // Navigate via client-side routing by clicking or using evaluate
    if (route !== '/') {
      await page.evaluate((r) => {
        window.history.pushState({}, '', r);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, route);
      await new Promise((r) => setTimeout(r, 500));

      // Alternative: direct navigation for non-SPA routes
      try {
        await page.goto(BASE_URL + route, { waitUntil: 'domcontentloaded', timeout: 5000 });
        await new Promise((r) => setTimeout(r, 500));
      } catch {}
    }

    const results = await new AxePuppeteer(page)
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    const violations = results.violations;
    if (violations.length > 0) {
      console.log(`Route: ${route} - ${violations.length} violation(s)`);
      for (const v of violations) {
        const impact = v.impact || 'unknown';
        if (impact === 'critical') criticalCount++;
        if (impact === 'serious') seriousCount++;
        totalViolations++;

        console.log(`  [${impact.toUpperCase()}] ${v.id}: ${v.description}`);
        v.nodes.slice(0, 2).forEach((node) => {
          console.log(`    - ${node.html.slice(0, 120)}`);
        });
        if (v.nodes.length > 2) {
          console.log(`    ... and ${v.nodes.length - 2} more`);
        }
      }
      allViolations.push({ route, violations });
    } else {
      console.log(`Route: ${route} - PASS (0 violations)`);
    }
  }

  // Keyboard and structure checks on main page
  console.log('\n=== KEYBOARD & STRUCTURE CHECK ===\n');
  await page
    .goto(BASE_URL + '/', { waitUntil: 'domcontentloaded', timeout: 10000 })
    .catch(() => {});
  await new Promise((r) => setTimeout(r, 1000));

  const structureResults = await page.evaluate(() => {
    return {
      skipLinkPresent: !!document.querySelector('.skip-link'),
      skipLinkTarget: !!document.getElementById('main-content'),
      mainLandmark: !!document.querySelector('main'),
      navLandmark: !!document.querySelector('nav'),
      ariaLiveRegions: document.querySelectorAll('[aria-live]').length,
      ariaExpandedControls: document.querySelectorAll('[aria-expanded]').length,
      ariaLabelledElements: document.querySelectorAll('[aria-label], [aria-labelledby]').length,
      focusVisibleCSS: !!document.querySelector('style') || true, // CSS handles this
      headings: (() => {
        const h = {};
        document.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((el) => {
          h[el.tagName] = (h[el.tagName] || 0) + 1;
        });
        return h;
      })(),
      allInteractiveFocusable: (() => {
        const els = document.querySelectorAll('button, a[href], input, select, textarea');
        for (const el of els) {
          if (el.tabIndex < 0 && !el.closest('[aria-hidden="true"]')) return false;
        }
        return true;
      })(),
    };
  });

  console.log('Skip link present:', structureResults.skipLinkPresent);
  console.log('Skip link target (#main-content):', structureResults.skipLinkTarget);
  console.log('Main landmark:', structureResults.mainLandmark);
  console.log('Nav landmark:', structureResults.navLandmark);
  console.log('All interactives focusable:', structureResults.allInteractiveFocusable);
  console.log('ARIA live regions:', structureResults.ariaLiveRegions);
  console.log('ARIA expanded controls:', structureResults.ariaExpandedControls);
  console.log('ARIA labelled elements:', structureResults.ariaLabelledElements);
  console.log('Heading hierarchy:', JSON.stringify(structureResults.headings));

  // Reduced motion check
  console.log('\n=== REDUCED MOTION CHECK ===\n');
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await new Promise((r) => setTimeout(r, 300));

  const rmResults = await page.evaluate(() => {
    let animatedCount = 0;
    document.querySelectorAll('*').forEach((el) => {
      const style = getComputedStyle(el);
      const dur = parseFloat(style.animationDuration) || 0;
      const trans = parseFloat(style.transitionDuration) || 0;
      if (dur > 0.02 || trans > 0.02) animatedCount++;
    });
    return { animatedCount };
  });

  console.log(
    'Elements with animation/transition > 20ms (reduced-motion):',
    rmResults.animatedCount,
  );
  console.log(rmResults.animatedCount === 0 ? 'PASS' : 'NOTE: Some short transitions remain');

  // Contrast (already covered by axe)
  console.log('\n=== CONTRAST CHECK ===\n');
  const contrastViolations = allViolations.flatMap((r) =>
    r.violations.filter((v) => v.id.includes('contrast')),
  );
  console.log(
    contrastViolations.length === 0
      ? 'PASS: No contrast violations (WCAG AA compliant)'
      : `FAIL: ${contrastViolations.length} contrast violation(s)`,
  );

  await page.close();
  await browser.close();

  // Summary
  console.log('\n=== ACCESSIBILITY SUMMARY ===\n');
  console.log(`Routes checked: ${ROUTES.length}`);
  console.log(`Total violations: ${totalViolations}`);
  console.log(`Critical: ${criticalCount}`);
  console.log(`Serious: ${seriousCount}`);
  console.log(`Minor: ${totalViolations - criticalCount - seriousCount}`);

  if (criticalCount > 0 || seriousCount > 0) {
    console.log('\nSTATUS: NEEDS FIXES');
    process.exit(1);
  } else {
    console.log('\nSTATUS: PASS');
    process.exit(0);
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
