import { test, expect } from './fixtures.mjs';

test.describe('Website publik', () => {
  test('beranda menampilkan katalog kamar', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Kamar A1').first()).toBeVisible();
  });

  test('nama penghuni tidak tampil di website publik', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Kamar A1').first()).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Dimas Pratama');

    await page.goto('/kamar/3');
    await expect(page.getByRole('heading', { name: 'Kamar A3' })).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Dimas Pratama');
  });

  test('halaman login admin tidak bisa dibuka tanpa kode rahasia', async ({ page }) => {
    await page.goto('/admin/login');
    await expect(page).not.toHaveURL(/\/admin\/login$/);
  });

  test('navbar menghilang ke atas saat digulir ke bawah dan muncul lagi saat digulir ke atas', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Kamar A1').first()).toBeVisible();
    const header = page.locator('.site-header');
    const logo = header.locator('.site-logo');
    await expect(header).not.toHaveClass(/is-hidden/);

    await page.evaluate(() => window.scrollTo(0, 900));
    await expect(header).toHaveClass(/is-hidden/);
    await expect.poll(async () => (await logo.boundingBox()).y + (await logo.boundingBox()).height).toBeLessThanOrEqual(0);

    await page.evaluate(() => window.scrollTo(0, 700));
    await expect(header).not.toHaveClass(/is-hidden/);
    await expect.poll(async () => (await logo.boundingBox()).y).toBeGreaterThan(0);
  });

  test('intro pembuka: logo besar lalu tirai terangkat ke website, hanya sekali per sesi', async ({ page }) => {
    await page.addInitScript(() => { if (!sessionStorage.getItem('intro-test')) { sessionStorage.removeItem('kp_intro_seen'); sessionStorage.setItem('intro-test', '1'); } });
    await page.goto('/');
    const intro = page.locator('.lx-intro');
    await expect(intro).toBeVisible();
    await expect(intro.locator('.lx-intro-mark')).toBeVisible();
    await expect(intro.locator('.lx-intro-name')).toHaveText('Kos Primadona');
    await expect(intro).toBeHidden({ timeout: 5000 }); // tirai terangkat sendiri
    await expect(page.getByText('Kamar A1').first()).toBeVisible();

    // Dibuka lagi di sesi yang sama: langsung ke website.
    await page.reload();
    await expect(page.getByText('Kamar A1').first()).toBeVisible();
    await expect(intro).toHaveCount(0);
  });

  test('membuka website selalu mulai dari halaman utama, bukan dari Daftar kamar', async ({ page }) => {
    // Alamat lama berakhiran #kamar (mis. dari bookmark / riwayat): tetap mulai dari atas.
    await page.goto('/#kamar');
    await expect(page.getByText('Kamar A1').first()).toBeVisible();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page).toHaveURL(/\/$/);

    // Refresh setelah menggulir: tetap mulai dari atas.
    await page.evaluate(() => window.scrollTo(0, 2500));
    await page.reload();
    await expect(page.getByText('Kamar A1').first()).toBeVisible();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // Link "Kembali ke daftar kamar" di halaman detail tetap membawa ke Daftar kamar.
    await page.goto('/kamar/1');
    await page.getByRole('link', { name: 'Kembali ke daftar kamar' }).click();
    await expect.poll(() => page.evaluate(() => document.querySelector('#kamar')?.getBoundingClientRect().top ?? 9999)).toBeLessThan(200);
  });

  test('intro pembuka bisa dilewati dengan sekali ketuk', async ({ page }) => {
    await page.addInitScript(() => sessionStorage.removeItem('kp_intro_seen'));
    await page.goto('/');
    const intro = page.locator('.lx-intro');
    await expect(intro).toBeVisible();
    await expect(intro).not.toHaveClass(/is-out/);
    await intro.click({ position: { x: 20, y: 20 } });
    await expect(intro).toHaveClass(/is-out/, { timeout: 500 }); // tirai langsung terangkat
    await expect(intro).toBeHidden();
  });

  test('kamar yang tidak ada menampilkan pesan, bukan "Memuat" selamanya', async ({ page }) => {
    await page.goto('/kamar/99999');
    await expect(page.getByRole('heading', { name: 'Kamar tidak ditemukan' })).toBeVisible();
    await page.getByRole('link', { name: 'Lihat daftar kamar' }).click();
    await expect(page.getByText('Kamar A1').first()).toBeVisible();
  });

  test('alamat yang salah menampilkan halaman tidak ditemukan', async ({ page }) => {
    await page.goto('/halaman-yang-tidak-ada');
    await expect(page.getByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ke beranda' })).toBeVisible();
  });

  test('beranda tetap menampilkan kamar walau lokasi nomor 1 sudah dihapus', async ({ page }) => {
    // Tiru keadaan setelah admin menghapus "Kos Primadona 1".
    await page.route('**/api/lokasi', async route => {
      const res = await route.fetch();
      route.fulfill({ response: res, json: (await res.json()).filter(l => l.id !== 1) });
    });
    await page.goto('/');
    await expect(page.locator('.loc-tabs [role=tab]')).toHaveCount(1);
    await expect(page.locator('.loc-tabs [role=tab]').first()).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.room-list .rcard').first()).toBeVisible();
    await expect(page.getByText('Kamar B1').first()).toBeVisible();
  });

  test('bandingkan kamar: panel menampilkan foto, harga, status, fasilitas; kamar bisa dihapus & panel ditutup', async ({ page }) => {
    await page.goto('/');
    await page.locator('#kamar').scrollIntoViewIfNeeded();
    const card = name => page.locator('.rcard').filter({ hasText: name }).first();
    await card('Kamar A1').locator('.cmp').click();
    const panel = page.getByRole('complementary', { name: 'Perbandingan kamar' });
    await expect(panel).toBeVisible();
    await expect(panel.locator('.cmp-head small')).toHaveText('1/3');
    await expect(panel.locator('.cmp-empty')).toHaveCount(2);
    await card('Kamar A2').locator('.cmp').click();
    await expect(panel.locator('.cmp-room')).toHaveCount(2);
    await expect(panel.locator('.cmp-room img')).toHaveCount(2);
    await expect(panel.locator('.cmp-best')).toHaveCount(1); // A2 (Rp750.000) lebih murah dari A1
    await expect(panel.locator('.cmp-row').filter({ hasText: 'Harga' }).locator('span').nth(2)).toContainText('Termurah');
    await expect(panel.locator('.cmp-status.yes')).toHaveCount(2);
    await expect(panel.locator('.cmp-chips li').filter({ hasText: 'WiFi' })).toHaveCount(2);
    await panel.getByRole('button', { name: 'Hapus Kamar A1' }).click();
    await expect(panel.locator('.cmp-room')).toHaveCount(1);
    await panel.getByRole('button', { name: 'Tutup perbandingan' }).click();
    await expect(panel).toBeHidden();
  });

  test('foto beranda setinggi layar di laptop, lebih pendek di HP', async ({ page }) => {
    await page.goto('/');
    const vh = page.viewportSize().height;
    const h = await page.locator('.lx-hero-pin').evaluate(el => el.getBoundingClientRect().height);
    if (page.viewportSize().width > 640) expect(Math.round(h)).toBe(vh);
    else expect(h).toBeLessThan(vh * 0.75);
  });

  test('HP: foto melayang & angka langkah tidak menimpa teks saat digulir', async ({ page }) => {
    test.skip(page.viewportSize().width > 640, 'khusus HP');
    await page.goto('/');
    await expect(page.getByText('Kamar A1').first()).toBeVisible();
    const check = () => page.evaluate(() => {
      const hit = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
      const box = e => e.getBoundingClientRect();
      const out = [];
      const text = box(document.querySelector('.lx-statement p'));
      document.querySelectorAll('.lx-drift img').forEach((img, i) => { if (hit(box(img), text)) out.push(`foto ${i + 1}`); });
      document.querySelectorAll('.steps li').forEach((li, i) => {
        const num = box(li.querySelector('span'));
        if (hit(num, box(li.querySelector('h3'))) || hit(num, box(li.querySelector('p')))) out.push(`langkah ${i + 1}`);
      });
      return out;
    });
    for (const sel of ['.lx-statement', '.steps']) {
      const top = await page.locator(sel).evaluate(el => el.getBoundingClientRect().top + scrollY);
      for (const off of [-500, -250, 0, 250]) {
        await page.evaluate(y => window.scrollTo(0, y), Math.max(0, top + off));
        await page.waitForTimeout(250);
        expect(await check()).toEqual([]);
      }
    }
  });

  test('HP: foto melayang & angka langkah bergerak ke samping tanpa membuat halaman melebar', async ({ page }) => {
    test.skip(page.viewportSize().width > 640, 'khusus HP');
    await page.goto('/');
    await expect(page.getByText('Kamar A1').first()).toBeVisible();
    // Geser translate (x, y) tiap elemen saat bagiannya baru masuk dari bawah dan saat hampir lewat di atas.
    const moves = async (section, items) => {
      const shifts = [];
      const { top, height } = await page.locator(section).evaluate(el => ({ top: el.getBoundingClientRect().top + scrollY, height: el.offsetHeight }));
      for (const y of [top - page.viewportSize().height + 60, top + height - 100]) {
        await page.evaluate(v => window.scrollTo(0, v), Math.max(0, y));
        await page.waitForTimeout(1200);
        shifts.push(await page.locator(items).evaluateAll(els => els.filter(e => getComputedStyle(e).display !== 'none')
          .map(e => { const [x, v] = getComputedStyle(e).translate.split(' ').map(parseFloat); return { x: x || 0, y: v || 0 }; })));
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      }
      return shifts[0].map((a, i) => ({ x: Math.abs(a.x - shifts[1][i].x), y: Math.abs(a.y - shifts[1][i].y) }));
    };
    const photos = await moves('.lx-statement', '.lx-drift img');
    expect(photos).toHaveLength(2);
    for (const m of photos) { expect(m.x).toBeGreaterThan(60); expect(m.y).toBeLessThanOrEqual(30); }
    const numbers = await moves('.steps', '.steps span');
    expect(numbers).toHaveLength(3);
    for (const m of numbers) { expect(m.x).toBeGreaterThan(10); expect(m.y).toBe(0); }
  });

  test('website menyebut bahwa ini kos khusus wanita', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Kos Wanita/);
    await expect(page.locator('.lx-eyebrow')).toHaveText(/Kos wanita/);
    await expect(page.locator('.lx-bar')).toContainText('Kos wanita');
    await expect(page.locator('.site-footer')).toContainText('Kos wanita');
    await page.goto('/kamar/1');
    await expect(page.locator('.dhead .dtag')).toHaveText('Khusus wanita');
    await expect(page.locator('.dhead .avail')).toBeVisible();
  });

  test('detail kamar menampilkan beberapa foto yang bisa digeser', async ({ page }) => {
    await page.goto('/kamar/1');
    await expect(page.getByRole('heading', { name: 'Kamar A1' })).toBeVisible();
    const thumbs = page.locator('.dthumbs button');
    expect(await thumbs.count()).toBeGreaterThanOrEqual(3);
    await expect(page.locator('.dg-count')).toHaveText(`1 / ${await thumbs.count()}`);
    await page.getByRole('button', { name: 'Foto berikutnya' }).click();
    await expect(page.locator('.dg-count')).toHaveText(`2 / ${await thumbs.count()}`);
    await thumbs.nth(2).click();
    await expect(page.locator('.dg-count')).toHaveText(`3 / ${await thumbs.count()}`);
    await expect(page.locator('.dg-img')).toHaveAttribute('alt', 'Kamar A1, foto 3');
  });
});
