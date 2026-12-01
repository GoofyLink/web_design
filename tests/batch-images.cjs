/**
 * @file 本地批量图片处理的浏览器回归，检查格式和尺寸输出。
 */
const { chromium, expect } = require(process.env.PLAYWRIGHT_MODULE ||
  'playwright/test');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1100 },
    acceptDownloads: true,
  });
  await page.goto(
    process.env.BATCH_URL
      ? new URL(process.env.BATCH_URL).origin
      : 'http://localhost:5174/tools/batch',
  );
  if (process.env.BATCH_URL) {
    await page.waitForSelector('.studio-shell, .studio-page, a', {
      timeout: 30000,
    });
    await page.evaluate(() => {
      history.pushState({}, '', '/tools/batch');
      dispatchEvent(new PopStateEvent('popstate'));
    });
  }
  await expect(
    page.getByRole('heading', { name: '批量图片处理', exact: true }),
  ).toBeVisible();
  const data = await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = 120;
    c.height = 60;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(0, 0, 60, 60);
    ctx.fillStyle = '#0000ff';
    ctx.fillRect(60, 0, 60, 60);
    return c.toDataURL().split(',')[1];
  });
  await page.locator('input[type=file]').setInputFiles([
    {
      name: 'sample.png',
      mimeType: 'image/png',
      buffer: Buffer.from(data, 'base64'),
    },
  ]);
  await page.getByLabel('输出格式', { exact: true }).click();
  await page.getByText('AVIF', { exact: true }).click();
  await page.getByRole('button', { name: /开始批量处理/ }).click();
  await expect(page.getByRole('status')).toContainText('1 张成功', {
    timeout: 60000,
  });
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: '下载', exact: true }).click();
  const download = await pending;
  const fs = require('node:fs');
  const buf = fs.readFileSync(await download.path());
  assert(buf.includes(Buffer.from('ftypavif')), 'AVIF file signature');
  await page.screenshot({ path: 'batch-desktop-preview.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    'mobile overflow',
  );
  await page.screenshot({ path: 'batch-mobile-preview.png', fullPage: true });
  if (!process.env.BATCH_URL) {
    const checks = await page.evaluate(async () => {
      const { default: WorkerClass } = await import(
        '/src/views/Studio/batchImages.worker.ts?worker'
      );
      const c = document.createElement('canvas');
      c.width = 120;
      c.height = 60;
      const ctx = c.getContext('2d');
      ctx.fillStyle = 'red';
      ctx.fillRect(0, 0, 120, 60);
      const file = new File(
        [await new Promise((r) => c.toBlob(r))],
        'sample.png',
        { type: 'image/png' },
      );
      const base = {
        mode: 'original',
        width: 80,
        height: 80,
        percent: 50,
        upscale: false,
        format: 'png',
        quality: 90,
        background: '#ffffff',
        transparent: true,
      };
      async function run(o = {}, f = file) {
        const w = new WorkerClass();
        return await new Promise((res, rej) => {
          w.onmessage = (e) => {
            w.terminate();
            res(e.data);
          };
          w.onerror = (e) => {
            w.terminate();
            rej(Error(e.message));
          };
          w.postMessage({ file: f, options: { ...base, ...o } });
        });
      }
      const out = [];
      for (const mode of [
        'original',
        'longest',
        'width',
        'height',
        'percent',
        'contain',
        'cover',
        'stretch',
      ]) {
        const r = await run({ mode });
        if (r.error) throw Error(r.error);
        out.push([mode, r.width, r.height]);
      }
      for (const format of ['jpg', 'png', 'webp', 'avif', 'bmp', 'tiff']) {
        const r = await run({ format });
        if (r.error) throw Error(r.error);
        const bytes = new Uint8Array(await r.blob.arrayBuffer());
        if (format === 'bmp' && (bytes[0] !== 66 || bytes[1] !== 77))
          throw Error('BMP signature');
        if (format === 'tiff') {
          if (bytes[0] !== 77 && bytes[0] !== 73) throw Error('TIFF signature');
          const round = await run({}, new File([r.blob], 'round.tiff'));
          if (round.error || round.width !== 120 || round.height !== 60)
            throw Error('TIFF roundtrip');
        } else {
          const image = await createImageBitmap(r.blob);
          if (image.width !== 120 || image.height !== 60)
            throw Error('output dimensions');
          image.close();
        }
        out.push([format, r.blob.size]);
      }
      const pad = await run({ mode: 'contain' });
      const image = await createImageBitmap(pad.blob);
      const target = document.createElement('canvas');
      target.width = 80;
      target.height = 80;
      target.getContext('2d').drawImage(image, 0, 0);
      if (target.getContext('2d').getImageData(0, 0, 1, 1).data[3] !== 0)
        throw Error('transparent padding');
      const invalid = await run({}, new File(['invalid'], 'broken.png'));
      if (!invalid.error) throw Error('invalid input accepted');
      const oversize = await run({
        mode: 'stretch',
        width: 8192,
        height: 8192,
      });
      if (!oversize.error) throw Error('pixel limit');
      return out;
    });
    assert.deepEqual(checks.slice(0, 8), [
      ['original', 120, 60],
      ['longest', 80, 40],
      ['width', 80, 40],
      ['height', 120, 60],
      ['percent', 60, 30],
      ['contain', 80, 80],
      ['cover', 80, 80],
      ['stretch', 80, 80],
    ]);
    console.log(checks);
  }

  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.getByLabel('输出格式', { exact: true }).click();
  await page.getByText('PNG', { exact: true }).click();
  await page.locator('input[type=file]').setInputFiles([
    {
      name: 'valid.png',
      mimeType: 'image/png',
      buffer: Buffer.from(data, 'base64'),
    },
    {
      name: 'broken.png',
      mimeType: 'image/png',
      buffer: Buffer.from('invalid'),
    },
  ]);
  await page.getByRole('button', { name: /开始批量处理/ }).click();
  await expect(page.getByRole('status')).toContainText('1 张成功，1 张失败');
  const zipPending = page.waitForEvent('download');
  await page.getByRole('button', { name: /打包下载/ }).click();
  const zipDownload = await zipPending;
  const JSZip = require('../node_modules/jszip');
  const zip = await JSZip.loadAsync(fs.readFileSync(await zipDownload.path()));
  assert.equal(Object.keys(zip.files).length, 1);
  await page.locator('input[type=file]').setInputFiles(
    Array.from({ length: 30 }, (_, i) => ({
      name: i + '.png',
      mimeType: 'image/png',
      buffer: Buffer.from(data, 'base64'),
    })),
  );
  await page.getByLabel('输出格式', { exact: true }).click();
  await page.getByText('AVIF', { exact: true }).click();
  await page.getByRole('button', { name: /开始批量处理/ }).click();
  await page
    .getByRole('button', { name: '取消处理，保留已完成结果', exact: true })
    .click();
  await expect(page.getByRole('status')).toContainText('已取消');
  await expect(
    page.getByRole('button', { name: /开始批量处理/ }),
  ).toBeEnabled();
  await browser.close();
  console.log('Batch image checks passed');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
