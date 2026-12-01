/**
 * @file 使用内存 API 验证单图格式导出、预检、保存失败与导出结果上报。
 */
// Browser test with in-memory APIs: never writes company data.
const {
  chromium,
  expect,
} = require('E:/go/vue-vben-admin-main/node_modules/playwright/test');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage();
    await page.goto('http://localhost:5174');
    const image = Buffer.from(
      await page.evaluate(() => {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 64;
        c.getContext('2d').fillRect(0, 0, 64, 64);
        return c.toDataURL().split(',')[1];
      }),
      'base64',
    );
    let version = 1,
      failSave = false;
    const checks = [],
      events = [];
    await page.addInitScript(() =>
      sessionStorage.setItem('design-user-token', 'fixture'),
    );
    await page.route('**/api/**', async (route) => {
      const req = route.request(),
        path = new URL(req.url()).pathname;
      if (!path.startsWith('/api/')) return route.continue();
      let data = {};
      if (path === '/api/v1/me')
        data = { id: '1', username: 'fixture', status: 'active' };
      else if (path.endsWith('/canvas-presets')) data = { items: [] };
      else if (path.endsWith('/editor-settings'))
        data = {
          disabledFilters: ['fresh'],
          disabledLayouts: ['card'],
          suggestions: [],
        };
      else if (path === '/api/v1/designs/photo-fixture')
        data = {
          id: 'photo-fixture',
          version,
          title: 'export fixture',
          content: {
            width: 64,
            height: 64,
            engine: 'fabric',
            engineVersion: '6.7.1',
            schemaVersion: 1,
            document: {
              editorMode: 'photo',
              objects: [{ type: 'Image', assetId: '1' }],
            },
          },
        };
      else if (path.endsWith('/access-url'))
        data = { url: '/api/v1/image-fixture' };
      else if (path === '/api/v1/image-fixture')
        return route.fulfill({ contentType: 'image/png', body: image });
      else if (path === '/api/v1/assets') data = { id: '1' };
      else if (path.endsWith('/document')) {
        if (failSave)
          return route.fulfill({
            status: 409,
            contentType: 'application/json',
            body: JSON.stringify({ code: 40900, message: '保存冲突' }),
          });
        assert.equal(req.postDataJSON().version, version);
        data = { version: ++version };
      } else if (path.endsWith('/export-check')) {
        const body = req.postDataJSON();
        assert.equal(body.version, version);
        checks.push(body);
        data = { checkId: 'a'.repeat(64) };
      } else if (path.endsWith('/export-events'))
        events.push(req.postDataJSON());
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ code: 0, data }),
      });
    });
    await page.goto('http://localhost:5174/photo/photo-fixture');
    await expect(
      page.getByRole('button', { name: '保存作品', exact: true }),
    ).toBeEnabled();
    await page.getByRole('button', { name: '滤镜', exact: true }).click();
    await expect(
      page.getByRole('button', { name: '鲜明', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: '清新', exact: true }),
    ).toHaveCount(0);
    await page.getByRole('button', { name: '模板', exact: true }).click();
    await expect(
      page.getByRole('button', { name: '留白纪念', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: '品牌卡片', exact: true }),
    ).toHaveCount(0);
    await page.getByRole('button', { name: '下载图片', exact: true }).click();
    for (const [format, label] of [
      ['png', 'PNG · 保留透明背景'],
      ['jpeg', 'JPG · 白色底图'],
      ['webp', 'WebP · 体积更小'],
    ]) {
      await page.locator('.n-modal .n-select').click();
      await page.getByText(label, { exact: true }).last().click();
      const download = page.waitForEvent('download');
      await page
        .getByRole('button', { name: '导出并下载', exact: true })
        .click();
      await download;
      await expect.poll(() => events.length).toBe(checks.length);
      assert.equal(checks.at(-1).format, format);
      assert.equal(events.at(-1).status, 'succeeded');
      await expect(
        page.getByRole('button', { name: '导出并下载', exact: true }),
      ).toBeEnabled();
    }
    failSave = true;
    await page.getByRole('button', { name: '导出并下载', exact: true }).click();
    await expect(page.getByText('保存冲突', { exact: true })).toBeVisible();
    assert.equal(checks.length, 3);
    assert.equal(events.length, 3);
    console.log(
      'PASS: PNG/JPEG/WebP persist latest version and report exports; save conflict prevents export',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
