/**
 * @file 单图编辑浏览器集成回归，依赖脚本指定的隔离 API 服务，不应连接公司业务库。
 */
// Run against the isolated API proxy, never the production database.
const {
  chromium,
  expect,
} = require('E:/go/vue-vben-admin-main/node_modules/playwright/test');
const assert = require('node:assert/strict');
const base = 'http://localhost:18889';
async function api(path, body, token) {
  const r = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json();
  assert(r.ok, path + ': ' + j.message);
  return j.data;
}
(async () => {
  const admin = await api('/api/admin/v1/auth/login', {
    username: 'binary_admin',
    password: 'Temporary-admin-test-123',
  });
  const username = 'photo_' + Date.now();
  await api(
    '/api/admin/v1/users',
    { username, password: 'Temporary-user-test-123', nickname: '单图测试' },
    admin.accessToken,
  );
  const login = await api('/api/v1/auth/login', {
    username,
    password: 'Temporary-user-test-123',
  });
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 960 },
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base);
    await page.evaluate(
      (t) => sessionStorage.setItem('design-user-token', t),
      login.accessToken,
    );
    await page.goto(base + '/tools/edit');
    const png = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 800;
      c.height = 600;
      const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 800, 600);
      g.addColorStop(0, '#41bfb1');
      g.addColorStop(1, '#0e304a');
      x.fillStyle = g;
      x.fillRect(0, 0, 800, 600);
      x.fillStyle = '#e6b87d';
      x.beginPath();
      x.arc(520, 260, 130, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = '#ffffff';
      x.font = 'bold 40px sans-serif';
      x.fillText('PHOTO STUDIO', 45, 510);
      return c.toDataURL().split(',')[1];
    });
    await page.locator('input[type=file]').setInputFiles({
      name: '单图体验.png',
      mimeType: 'image/png',
      buffer: Buffer.from(png, 'base64'),
    });
    await page
      .getByRole('button', { name: '进入图片编辑器', exact: true })
      .click();
    await page.waitForURL('**/photo/*');
    await expect(
      page.getByRole('button', { name: '保存作品', exact: true }),
    ).toBeEnabled();
    const id = page.url().split('/').pop();
    const get = () => api('/api/v1/designs/' + id, null, login.accessToken);
    const save = async () => {
      await page.getByRole('button', { name: '保存作品', exact: true }).click();
      await expect(
        page.getByText('已保存到我的作品', { exact: true }),
      ).toBeVisible({ timeout: 30000 });
      return await get();
    };
    await expect(page.locator('.photo-rail button')).toHaveCount(4);
    await page.screenshot({ path: 'photo-adjust-preview.png', fullPage: true });
    await page.getByRole('button', { name: '裁剪图片', exact: true }).click();
    await page.locator('.photo-crop-card .n-select').click();
    await page.getByText('1:1', { exact: true }).click();
    await page.getByRole('button', { name: '应用裁剪', exact: true }).click();
    await expect(page.getByRole('textbox', { name: /图片宽度/ })).toHaveValue(
      '600',
    );
    await page.getByRole('button', { name: '水平翻转', exact: true }).click();
    await page.getByRole('button', { name: '应用调整', exact: true }).click();
    await page.getByRole('button', { name: '滤镜', exact: true }).click();
    await expect(page.locator('.photo-presets img')).toHaveCount(12);
    await page.getByRole('button', { name: '黑白', exact: true }).click();
    await page.getByRole('button', { name: '应用滤镜', exact: true }).click();
    let d = await save();
    assert.equal(d.content.width, 600);
    assert.equal(d.content.height, 600);
    assert.equal(d.content.document.photoSettings.filter, 'mono');
    assert.equal(d.content.document.objects[0].visible, false);
    const pixels = await page.evaluate(
      async ({ id, token }) => {
        const t = await fetch('/api/v1/assets/' + id + '/access-url', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + token },
        }).then((r) => r.json());
        const b = await createImageBitmap(
          await fetch(t.data.url).then((r) => r.blob()),
        );
        const c = document.createElement('canvas');
        c.width = b.width;
        c.height = b.height;
        const x = c.getContext('2d');
        x.drawImage(b, 0, 0);
        b.close();
        return Array.from(x.getImageData(10, 10, 1, 1).data);
      },
      { id: d.content.document.objects[1].assetId, token: login.accessToken },
    );
    assert.equal(pixels[0], pixels[1]);
    assert.equal(pixels[1], pixels[2]);
    assert.equal(pixels[3], 255);
    await page.getByRole('button', { name: '调整', exact: true }).click();
    await page.getByRole('textbox', { name: /图片宽度/ }).fill('300');
    await page.getByRole('textbox', { name: /图片宽度/ }).press('Tab');
    await expect(page.getByRole('textbox', { name: /图片高度/ })).toHaveValue(
      '300',
    );
    await page.getByRole('button', { name: '取消调整', exact: true }).click();
    await expect(page.getByRole('textbox', { name: /图片宽度/ })).toHaveValue(
      '600',
    );
    await page.getByRole('button', { name: '裁剪图片', exact: true }).click();
    const corner = await page
      .getByRole('button', { name: '裁剪角 se', exact: true })
      .boundingBox();
    await page.mouse.move(
      corner.x + corner.width / 2,
      corner.y + corner.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(corner.x - 50, corner.y - 50, { steps: 5 });
    await page.mouse.up();
    const cropped = await page
      .locator('.photo-crop-card footer > span')
      .innerText();
    assert.notEqual(cropped, '600 × 600 px');
    await page.getByRole('button', { name: '取消', exact: true }).click();
    await page.getByRole('button', { name: '模板', exact: true }).click();
    await page.getByRole('button', { name: '留白纪念', exact: true }).click();
    await page.getByRole('button', { name: '文字', exact: true }).click();
    await page.getByRole('textbox', { name: '文字内容' }).fill('我的摄影日记');
    d = await save();
    assert.equal(
      d.content.document.objects.filter((o) => o.type === 'Textbox').length,
      1,
    );
    assert.equal(
      d.content.document.objects.find((o) => o.type === 'Textbox').text,
      '我的摄影日记',
    );
    await page.reload();
    await expect(
      page.getByRole('button', { name: '保存作品', exact: true }),
    ).toBeEnabled();
    await page.getByRole('button', { name: '模板', exact: true }).click();
    await page.getByRole('button', { name: '品牌卡片', exact: true }).click();
    d = await save();
    assert.equal(
      d.content.document.objects.filter((o) => o.type === 'Textbox').length,
      1,
    );
    await page.getByRole('button', { name: '撤销', exact: true }).click();
    d = await save();
    assert.equal(d.content.document.photoSettings.layout, 'polaroid');
    await page.getByRole('button', { name: '重做', exact: true }).click();
    d = await save();
    assert.equal(d.content.document.photoSettings.layout, 'card');
    await page.screenshot({ path: 'photo-editor-preview.png', fullPage: true });
    await page.getByRole('button', { name: '下载图片', exact: true }).click();
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name: '导出并下载', exact: true }).click();
    const download = await pending;
    const path = await download.path();
    const size = await page.evaluate(async (bytes) => {
      const blob = new Blob([new Uint8Array(bytes)]);
      const b = await createImageBitmap(blob);
      const r = { w: b.width, h: b.height };
      b.close();
      return r;
    }, Array.from(require('node:fs').readFileSync(path)));
    assert.deepEqual(size, { w: 600, h: 600 });
    for (const format of ['JPG · 白色底图', 'WebP · 体积更小']) {
      await page.locator('.photo-export .n-select').click();
      await page.getByText(format, { exact: true }).click();
      const next = page.waitForEvent('download');
      await page
        .getByRole('button', { name: '导出并下载', exact: true })
        .click();
      const file = await next;
      const bytes = require('node:fs').readFileSync(await file.path());
      if (format.startsWith('JPG'))
        assert.equal(bytes.subarray(0, 2).toString('hex'), 'ffd8');
      else assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
      const dimensions = await page.evaluate(async (data) => {
        const image = await createImageBitmap(new Blob([new Uint8Array(data)]));
        const result = [image.width, image.height];
        image.close();
        return result;
      }, Array.from(bytes));
      assert.deepEqual(dimensions, [600, 600]);
    }
    await page.getByRole('button', { name: '关闭', exact: true }).click();
    await page.goto(base + '/design/' + id);
    await expect(page).toHaveURL(new RegExp('/photo/' + id + '$'));
    await expect(
      page.getByRole('button', { name: '保存作品', exact: true }),
    ).toBeEnabled();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: 'photo-editor-mobile.png', fullPage: true });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    assert.deepEqual(errors, []);
    console.log(
      'PASS: upload, crop, filter, save/reopen, editable templates, undo/redo, export dimensions, route and mobile',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
