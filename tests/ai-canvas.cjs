/**
 * @file AI 画布浏览器回归，使用内存 API 数据验证创建、编辑、保存重开及窄屏展示。
 */
// Browser integration with isolated in-memory API fixtures. No company data is touched.
const {
  chromium,
  expect,
} = require('E:/go/vue-vben-admin-main/node_modules/playwright/test');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({
        viewport: { width: 1600, height: 1000 },
      }),
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() =>
      sessionStorage.setItem('design-user-token', 'fixture'),
    );
    let design, asset;
    await page.route('**/api/**', async (route) => {
      const req = route.request(),
        path = new URL(req.url()).pathname;
      if (!path.startsWith('/api/')) {
        await route.continue();
        return;
      }
      let data = {};
      if (path === '/api/v1/me')
        data = {
          id: 'user',
          username: 'fixture',
          nickname: '画布测试',
          status: 'active',
        };
      else if (path === '/api/v1/canvas-presets') data = { items: [] };
      else if (path === '/api/v1/job-capabilities') data = { providers: [] };
      else if (path === '/api/v1/editor-settings')
        data = {
          disabledFilters: [],
          disabledLayouts: [],
          suggestions: [
            { title: '公司快捷描述', prompt: '标题“团队展示”', layout: 'card' },
          ],
        };
      else if (path === '/api/v1/designs' && req.method() === 'POST') {
        const body = req.postDataJSON();
        design = {
          id: 'fixture-board',
          version: 1,
          title: body.title,
          content: body.content,
        };
        data = { id: design.id, version: 1 };
      } else if (path === '/api/v1/designs/fixture-board/document') {
        const body = req.postDataJSON();
        assert.equal(body.version, design.version);
        design = {
          ...design,
          content: body.content,
          version: design.version + 1,
        };
        data = { version: design.version };
      } else if (path === '/api/v1/designs/fixture-board') data = design;
      else if (path === '/api/v1/assets' && req.method() === 'POST')
        data = { id: '987654321' };
      else if (path === '/api/v1/assets/987654321/access-url')
        data = { url: '/api/v1/987654321' };
      else if (path === '/api/v1/987654321') {
        await route.fulfill({
          status: 200,
          contentType: 'image/png',
          body: asset,
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 0, data }),
      });
    });
    await page.goto('http://localhost:5174/tools/create');
    await expect(
      page.getByRole('button', { name: 'AI画布', exact: true }),
    ).toBeVisible({ timeout: 30000 });
    await page.getByRole('button', { name: '创建', exact: true }).click();
    await page.waitForURL('**/ai-canvas/fixture-board');
    await expect(
      page.getByRole('button', { name: '保存作品', exact: true }),
    ).toBeEnabled();
    await page
      .getByRole('textbox', { name: '创作描述', exact: true })
      .fill('蓝色科技海报，标题“让创意发生”，展示团队作品。');
    await expect(
      page.getByRole('button', { name: '公司快捷描述', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: '做一张宣传海报', exact: true }),
    ).toHaveCount(0);
    await page.getByRole('button', { name: '本地生成', exact: true }).click();
    await expect(page.getByText('本地排版已完成', { exact: true })).toBeVisible(
      { timeout: 30000 },
    );
    await page
      .getByRole('textbox', { name: '画布文字', exact: true })
      .fill('团队创意展');
    await page.getByRole('button', { name: '添加矩形', exact: true }).click();
    const png = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 300;
      c.height = 200;
      const x = c.getContext('2d');
      x.fillStyle = '#dca861';
      x.fillRect(0, 0, 300, 200);
      x.fillStyle = '#263b55';
      x.fillRect(80, 30, 140, 140);
      return c.toDataURL().split(',')[1];
    });
    asset = Buffer.from(png, 'base64');
    await page.locator('input[type=file]').setInputFiles({
      name: '产品.png',
      mimeType: 'image/png',
      buffer: asset,
    });
    await expect(
      page.getByRole('button', { name: '保存作品', exact: true }),
    ).toBeEnabled();
    await page.getByRole('button', { name: '保存作品', exact: true }).click();
    await expect(page.locator('.ai-board-saved')).toHaveText('已保存');
    assert.equal(design.content.document.editorMode, 'ai-canvas');
    assert(
      design.content.document.objects.some((o) => o.text === '团队创意展'),
    );
    assert.equal(
      design.content.document.objects.filter((o) => o.type === 'Image').length,
      1,
    );
    const count = design.content.document.objects.length;
    await page.getByRole('button', { name: '本地生成', exact: true }).click();
    await page.getByRole('button', { name: '保存作品', exact: true }).click();
    await expect(page.locator('.ai-board-saved')).toHaveText('已保存');
    assert.equal(
      design.content.document.objects.filter((o) => o.type === 'Image').length,
      1,
    );
    assert(
      design.content.document.objects.some(
        (o) => o.type === 'Rect' && !o.editorName,
      ),
    );
    await page.getByRole('button', { name: '撤销', exact: true }).click();
    await page.getByRole('button', { name: '保存作品', exact: true }).click();
    await expect(page.locator('.ai-board-saved')).toHaveText('已保存');
    assert.equal(design.content.document.objects.length, count);
    await page.reload();
    await expect(
      page.getByRole('button', { name: '保存作品', exact: true }),
    ).toBeEnabled();
    await page
      .getByRole('button', { name: '本地排版 · 让创意发生', exact: true })
      .click();
    await expect(
      page.getByRole('textbox', { name: '画布文字', exact: true }),
    ).toHaveValue('团队创意展');
    await page.screenshot({ path: 'ai-canvas-preview.png', fullPage: true });
    require('node:fs').writeFileSync(
      require('node:path').join(
        require('node:os').tmpdir(),
        'design-ai-canvas-content.json',
      ),
      JSON.stringify(design.content),
    );
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name: '导出图片', exact: true }).click();
    const download = await pending;
    assert((await download.suggestedFilename()).endsWith('.png'));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: 'ai-canvas-mobile.png', fullPage: true });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    assert.deepEqual(errors, []);
    console.log(
      'PASS: create entry, no-provider local generation, edit, image upload, preserve manual objects, undo, save/reopen, export and mobile',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
