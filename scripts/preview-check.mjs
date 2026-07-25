import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const PORT = 4174;

async function main() {
  console.log('Starting preview server on port', PORT);

  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
    cwd: new URL('../dashboard', import.meta.url).pathname,
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  let serverOutput = '';
  server.stdout.on('data', (d) => {
    serverOutput += d.toString();
  });
  server.stderr.on('data', (d) => {
    serverOutput += d.toString();
  });

  // Wait for server to start
  await sleep(3000);

  let passed = true;
  const checks = [];

  try {
    // Check that the server is responding
    const res = await fetch(`http://localhost:${PORT}/`);
    if (res.ok) {
      checks.push({ name: 'Index page loads', status: 'PASS' });
    } else {
      checks.push({ name: 'Index page loads', status: `FAIL (${res.status})` });
      passed = false;
    }

    // Check that static assets are served
    const dataRes = await fetch(`http://localhost:${PORT}/data/data_quality_report.json`);
    if (dataRes.ok) {
      checks.push({ name: 'Static data assets served', status: 'PASS' });
    } else {
      checks.push({ name: 'Static data assets served', status: `FAIL (${dataRes.status})` });
      passed = false;
    }

    // Check that Parquet file is accessible
    const parquetRes = await fetch(`http://localhost:${PORT}/data/cleaned_dataset.parquet`, {
      method: 'HEAD',
    });
    if (parquetRes.ok) {
      checks.push({ name: 'Parquet file accessible', status: 'PASS' });
    } else {
      checks.push({
        name: 'Parquet file accessible',
        status: `FAIL (${parquetRes.status})`,
      });
      passed = false;
    }

    // Check HTML structure
    const html = await (await fetch(`http://localhost:${PORT}/`)).text();
    if (html.includes('<!doctype html>') && html.includes('<div id="root">')) {
      checks.push({ name: 'HTML structure valid', status: 'PASS' });
    } else {
      checks.push({ name: 'HTML structure valid', status: 'FAIL' });
      passed = false;
    }

    // Check SPA fallback (non-root route should return index.html)
    const routeRes = await fetch(`http://localhost:${PORT}/organizations`);
    const routeHtml = await routeRes.text();
    if (routeRes.ok && routeHtml.includes('<div id="root">')) {
      checks.push({ name: 'SPA route fallback works', status: 'PASS' });
    } else {
      checks.push({ name: 'SPA route fallback works', status: `FAIL (${routeRes.status})` });
      passed = false;
    }
  } catch (err) {
    checks.push({ name: 'Server connectivity', status: `FAIL (${err.message})` });
    passed = false;
  }

  // Kill server
  server.kill('SIGTERM');

  // Report
  console.log('\n=== PREVIEW CHECK RESULTS ===\n');
  for (const c of checks) {
    console.log(`  ${c.status === 'PASS' ? 'PASS' : 'FAIL'}: ${c.name}`);
  }
  console.log(`\nOverall: ${passed ? 'PASS' : 'FAIL'}`);

  process.exit(passed ? 0 : 1);
}

main();
