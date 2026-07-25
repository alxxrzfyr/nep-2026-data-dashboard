const puppeteer = require('puppeteer');

const BASE_URL = 'http://localhost:4173';

const VIEWPORTS = [
  { name: '360px (mobile)', width: 360, height: 800 },
  { name: '768px (tablet)', width: 768, height: 1024 },
  { name: '1024px (small desktop)', width: 1024, height: 768 },
  { name: '1280px (desktop)', width: 1280, height: 900 },
  { name: '1440px (large desktop)', width: 1440, height: 900 },
];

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

  const results = [];
  let overflowCount = 0;
  let touchIssueCount = 0;

  for (const vp of VIEWPORTS) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height });

    for (const route of ROUTES) {
      try {
        await page.goto(BASE_URL + route, { waitUntil: 'domcontentloaded', timeout: 10000 });
        // Wait a bit for React to render
        await new Promise((r) => setTimeout(r, 1500));
      } catch {
        // Continue even if timeout
      }

      const check = await page.evaluate(() => {
        const docEl = document.documentElement;
        const hasOverflow = docEl.scrollWidth > docEl.clientWidth;
        const mainEl = document.querySelector('main');

        // Check interactive element sizes (only visible ones)
        const interactives = [
          ...document.querySelectorAll('button'),
          ...document.querySelectorAll('a[href]'),
          ...document.querySelectorAll('input'),
          ...document.querySelectorAll('select'),
        ];
        const visibleSmall = interactives.filter((el) => {
          const rect = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0)
            return false;
          return rect.width < 44 || rect.height < 44;
        });

        return {
          scrollWidth: docEl.scrollWidth,
          clientWidth: docEl.clientWidth,
          hasHorizontalOverflow: hasOverflow,
          hasMainLandmark: !!mainEl,
          smallTouchTargetCount: visibleSmall.length,
          smallTargetSamples: visibleSmall.slice(0, 3).map((el) => ({
            tag: el.tagName.toLowerCase(),
            text: (el.textContent || '').slice(0, 40).trim(),
            width: Math.round(el.getBoundingClientRect().width),
            height: Math.round(el.getBoundingClientRect().height),
          })),
        };
      });

      if (check.hasHorizontalOverflow) overflowCount++;
      if (check.smallTouchTargetCount > 0 && vp.width <= 768)
        touchIssueCount += check.smallTouchTargetCount;

      results.push({ viewport: vp.name, route, ...check });
    }

    await page.close();
  }

  await browser.close();

  // Summary
  console.log('=== RESPONSIVE VERIFICATION RESULTS ===\n');
  console.log(
    `Total checks: ${results.length} (${VIEWPORTS.length} viewports x ${ROUTES.length} routes)`,
  );
  console.log(`Horizontal overflow issues: ${overflowCount}`);
  console.log(`Touch target issues (<=768px): ${touchIssueCount}`);
  console.log('');

  // Detail overflow issues
  const overflows = results.filter((r) => r.hasHorizontalOverflow);
  if (overflows.length > 0) {
    console.log('--- Horizontal Overflow ---');
    overflows.forEach((r) => {
      console.log(
        `  ${r.viewport} | ${r.route}: scrollWidth=${r.scrollWidth} > clientWidth=${r.clientWidth}`,
      );
    });
    console.log('');
  }

  // Detail touch targets on mobile/tablet
  const touchIssues = results.filter(
    (r) =>
      r.smallTouchTargetCount > 0 && (r.viewport.includes('360') || r.viewport.includes('768')),
  );
  if (touchIssues.length > 0) {
    console.log('--- Small Touch Targets (mobile/tablet) ---');
    touchIssues.forEach((r) => {
      console.log(`  ${r.viewport} | ${r.route}: ${r.smallTouchTargetCount} elements`);
      r.smallTargetSamples.forEach((s) => {
        console.log(`    <${s.tag}> "${s.text}" (${s.width}x${s.height}px)`);
      });
    });
    console.log('');
  }

  // Main landmark check
  const noMain = results.filter((r) => !r.hasMainLandmark);
  if (noMain.length > 0) {
    console.log('--- Missing Main Landmark ---');
    noMain.forEach((r) => console.log(`  ${r.viewport} | ${r.route}`));
  } else {
    console.log('Main landmark: Present on all pages/viewports');
  }

  console.log('\n=== RESPONSIVE CHECK COMPLETE ===');
  process.exit(overflowCount > 0 ? 1 : 0);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
