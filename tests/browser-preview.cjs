// Tests the exported app served by a local SPA fallback, not public Render routing.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve('dist');
const server = http.createServer((req, res) => {
  let file = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403); res.end(); return; }
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) file = path.join(root, 'index.html');
  const types = { '.html': 'text/html', '.js': 'application/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  res.end(fs.readFileSync(file));
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => { errors.push(error.message); console.error('BROWSER ERROR:', error.stack); });
    page.on('console', message => { if (['error', 'warning'].includes(message.type())) console.error('BROWSER CONSOLE:', message.text()); });
    const go = async route => { const response = await page.goto(base + route); assert.equal(response.status(), 200); };
    const visible = text => page.getByText(text, { exact: true }).filter({ visible: true }).waitFor({ state: 'visible' });
    const body = () => page.locator('body').innerText();
    await go('/memory');
    await page.getByRole('button', { name: 'I CONFIRM I AM OF LEGAL DRINKING AGE', exact: true }).waitFor();
    assert.equal(await page.getByText('Capture the magic.', { exact: true }).isVisible(), false);
    await page.getByRole('link', { name: 'PRIVACY', exact: true }).click();
    await page.waitForURL(base + '/privacy');
    await visible('Privacy Policy');
    await go('/ask');
    await page.getByRole('button', { name: 'I CONFIRM I AM OF LEGAL DRINKING AGE', exact: true }).click();
    await page.getByLabel('Message J.Bink').waitFor();
    console.log('PASS: direct-route age confirmation and policy navigation');
    const questions = [
  "Can you recommend something fruity?",
  "How do I make an Old Fashioned?",
  "What's in the Barchemy House Sour?",
  "Can you suggest something tropical with rum?",
  "How can I make the House Sour less sweet?",
  "What can I make with the ingredients in My Bar?",
  "Can you suggest a zero-proof drink?",
  "When should I shake a cocktail?",
  "When should I stir a cocktail?",
  "How do I use a jigger?"
];
    const replies = ['Honey Lime Margarita uses', 'Classic Old Fashioned uses', 'Barchemy House Sour uses', 'Pineapple Sunset uses', 'start with less syrup', 'Your My Bar is empty', 'For a zero-proof spritz', 'Shake citrus drinks', 'Stir spirit-forward drinks', 'A jigger measures portions'];
    for (let i = 0; i < questions.length; i++) {
      await page.getByRole('button', { name: questions[i], exact: true }).click();
      assert.equal(await page.getByLabel('Message J.Bink').inputValue(), questions[i]);
      await visible(`${10 - i} OF 10 COMPLIMENTARY RESPONSES REMAIN`);
      await page.getByRole('button', { name: 'SEND MESSAGE', exact: false }).click();
      await visible(`${9 - i} OF 10 COMPLIMENTARY RESPONSES REMAIN`);
      assert((await body()).includes(replies[i]), 'guided reply for ' + questions[i]);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'question list horizontal overflow');
    }
    await visible('Good taste deserves an encore.');
    assert.equal(await page.getByLabel('Message J.Bink').count(), 0);
    assert.equal(await page.getByRole('button', { name: questions[0], exact: true }).count(), 0);
    await page.reload();
    await visible('0 OF 10 COMPLIMENTARY RESPONSES REMAIN');
    console.log('PASS: ten responses, input removed at limit, allowance survives reload');
    await go('/my-bar');
    await page.getByPlaceholder('Add an ingredient').fill('QA whiskey');
    await page.getByRole('button', { name: 'ADD TO MY BAR' }).click();
    await visible('QA whiskey');
    await page.reload();
    await visible('QA whiskey');
    console.log('PASS: My Bar persistence');
    await go('/bar-tour');
    for (let i = 1; i <= 6; i++) {
      await visible(`SCENE ${i} OF 6`);
      if (i < 6) await page.getByRole('button', { name: 'CONTINUE' }).click();
    }
    await page.getByRole('link', { name: 'EXPLORE BARCHEMY ACADEMY' }).click();
    await page.waitForURL(base + '/academy');
    await visible('Learn the art of the pour.');
    for (const answer of ['Measuring ingredients', 'Shake with ice', 'A small amount of syrup']) {
      await page.getByRole('button', { name: answer, exact: true }).click();
      if (answer !== 'A small amount of syrup') await page.getByRole('button', { name: 'NEXT LESSON' }).click();
    }
    await visible('All three lessons completed!');
    await page.reload();
    await visible('All three lessons completed!');
    console.log('PASS: six scenes, Academy navigation and lesson persistence');
    for (const [mood, name, ingredient] of [
      ['balanced', 'The Barchemy House Sour', '2 oz whiskey'],
      ['fruity', 'Honey Lime Margarita', '2 oz tequila'],
      ['bold', 'Classic Old Fashioned', '2 oz bourbon or rye'],
      ['surprise', 'Pineapple Sunset', '1 1/2 oz rum']
    ]) {
      await go('/first-pour?mood=' + mood);
      await visible(name);
      assert((await body()).includes(ingredient));
      await page.getByRole('button', { name: 'NEXT STEP' }).click();
      await visible('GUIDED MIXING · STEP 2 OF 6');
      await page.getByRole('button', { name: 'SAVE TO MEMORY WALL', exact: true }).click();
      await page.getByRole('link', { name: 'VIEW SAVED MEMORIES' }).click();
      await page.waitForURL(base + '/memory');
      await visible(name);
      await page.reload();
      await visible(name);
    }
    console.log('PASS: all four guided recipes save matching memories and survive reload');
    for (const [route, expected] of [
      ['/', 'WELCOME TO BARCHEMY PREVIEW'], ['/home', "Welcome to J.Bink's Bar."],
      ['/experience', 'THE BARCHEMY FREE PREVIEW'], ['/terms', 'Terms of Service'],
      ['/privacy', 'Privacy Policy'], ['/refunds', 'Refund Policy'],
      ['/founder-welcome', 'FOUNDER’S ACCESS · COMING SOON']
    ]) {
      await go(route);
      // Route-specific content distinguishes app navigation from a successful fallback response.
      await page.getByText(expected, { exact: true }).first().waitFor();
      assert.equal(await page.locator('a[href*="buy.stripe.com"], a[href*="checkout.stripe.com"]').count(), 0);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'horizontal overflow at ' + route);
    }
    assert((await body()).includes('not currently offered for purchase'));
    assert.deepEqual(errors, []);
    console.log('PASS: route-specific rendered content, preview branding, no exposed checkout links, phone-width layout, no JS page errors');
    await context.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
