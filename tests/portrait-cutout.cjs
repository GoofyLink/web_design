/**
 * @file 人像抠图浏览器回归，检查工具交互和导出行为。
 */
const { chromium, expect } = require(process.env.PLAYWRIGHT_MODULE ||
  'playwright/test');
const fs = require('node:fs');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1100 },
    acceptDownloads: true,
  });
  page.on('requestfailed', (r) => console.log('FAILED', r.url(), r.failure()));
  page.on('pageerror', (e) => console.log('pageerror', e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text());
  });
  await page.goto(
    process.env.CUTOUT_URL
      ? new URL(process.env.CUTOUT_URL).origin
      : 'http://localhost:5174/tools/cutout',
  );
  if (process.env.CUTOUT_URL) {
    await page.waitForSelector('a');
    await page.evaluate(() => {
      history.pushState({}, '', '/tools/cutout');
      dispatchEvent(new PopStateEvent('popstate'));
    });
  }
  await expect(
    page.getByRole('button', { name: '自动抠人像', exact: true }),
  ).toBeVisible();
  await page
    .locator('input[type=file]')
    .setInputFiles(
      process.env.PORTRAIT_FIXTURE || process.env.TEMP + '/cutout-portrait.jpg',
    );
  await expect(page.getByRole('status')).toContainText('图片已就绪');
  await page.getByRole('button', { name: '自动抠人像', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('自动抠图完成', {
    timeout: 60000,
  });
  const stats = await page
    .getByLabel('人像抠图画布', { exact: true })
    .evaluate((c) => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let clear = 0,
        opaque = 0;
      for (let i = 3; i < d.length; i += 4) {
        if (d[i] < 20) clear++;
        if (d[i] > 240) opaque++;
      }
      return { width: c.width, height: c.height, clear, opaque };
    });
  assert(stats.clear > 1000 && stats.opaque > 1000, JSON.stringify(stats));
  console.log(stats);
  await page.screenshot({ path: 'cutout-desktop-preview.png', fullPage: true });
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  assert(
    (await page
      .getByLabel('人像抠图画布', { exact: true })
      .evaluate((c) => c.getContext('2d').getImageData(0, 0, 1, 1).data[3])) ===
      255,
  );
  await page.getByRole('button', { name: '重做', exact: true }).click();
  let pending = page.waitForEvent('download');
  await page.getByRole('button', { name: '下载透明 PNG', exact: true }).click();
  const file = await pending;
  const bytes = fs.readFileSync(await file.path());
  assert(bytes[0] === 137 && bytes[1] === 80);
  await page.getByRole('button', { name: '蓝色背景', exact: true }).click();
  pending = page.waitForEvent('download');
  await page.getByRole('button', { name: '下载换底图片', exact: true }).click();
  const bg = await pending;
  const b64 = fs.readFileSync(await bg.path()).toString('base64');
  const p = await page.evaluate(async (b64) => {
    const image = await createImageBitmap(
      await (await fetch('data:image/png;base64,' + b64)).blob(),
    );
    const c = document.createElement('canvas');
    c.width = image.width;
    c.height = image.height;
    c.getContext('2d').drawImage(image, 0, 0);
    return [...c.getContext('2d').getImageData(0, 0, 1, 1).data];
  }, b64);
  assert.deepEqual(p, [67, 142, 219, 255]);
  await page.setViewportSize({ width: 390, height: 844 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({ path: 'cutout-mobile-preview.png', fullPage: true });

  await page.setViewportSize({ width: 1440, height: 1100 });
  const solid = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 300;
    c.height = 300;
    const x = c.getContext('2d');
    x.fillStyle = 'red';
    x.fillRect(0, 0, 300, 300);
    return c.toDataURL().split(',')[1];
  });
  await page.locator('input[type=file]').setInputFiles({
    name: 'solid.png',
    mimeType: 'image/png',
    buffer: Buffer.from(solid, 'base64'),
  });
  await expect(page.getByRole('status')).toContainText('图片已就绪');
  const canvas = page.getByLabel('人像抠图画布', { exact: true });
  await canvas.scrollIntoViewIfNeeded();
  const center = async () => {
    const r = await canvas.boundingBox();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  };
  const alpha = () =>
    canvas.evaluate(
      (c) => c.getContext('2d').getImageData(150, 150, 1, 1).data[3],
    );
  let at = await center();
  await page.mouse.click(at.x, at.y);
  assert.equal(await alpha(), 0, 'erase center');
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  assert.equal(await alpha(), 255, 'undo brush');
  await page.getByRole('button', { name: '重做', exact: true }).click();
  assert.equal(await alpha(), 0, 'redo brush');
  await page.getByRole('button', { name: '恢复人物', exact: true }).click();
  await canvas.scrollIntoViewIfNeeded();
  at = await center();
  await page.mouse.click(at.x, at.y);
  assert.equal(await alpha(), 255, 'restore original pixels');
  await page.getByRole('button', { name: '查看原图', exact: true }).click();
  await canvas.scrollIntoViewIfNeeded();
  at = await center();
  await page.mouse.click(at.x, at.y);
  assert.equal(await alpha(), 255, 'original view is read-only');
  await page.getByRole('button', { name: '返回抠图', exact: true }).click();
  await page.route('**/*selfie_segmenter*.tflite', (route) => route.abort());
  await page.getByRole('button', { name: '自动抠人像', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible({ timeout: 50000 });
  await expect(
    page.getByRole('button', { name: '自动抠人像', exact: true }),
  ).toBeEnabled();
  assert.equal(
    await alpha(),
    255,
    'failed recognition preserves existing pixels',
  );
  await browser.close();
  console.log('Cutout checks passed');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
