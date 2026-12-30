// Tests de bout en bout contre une API démarrée (API_URL, http://localhost:4000 par défaut).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import sharp from 'sharp';

const base = `${process.env.API_URL ?? 'http://localhost:4000'}/api`;
let ip = 1;

async function call(path, { method = 'GET', body, cookie } = {}) {
  const form = body instanceof FormData;
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(body && !form && { 'content-type': 'application/json' }),
      ...(cookie && { cookie }),
      // Une adresse par appel : les tests ne doivent pas atteindre la limite de débit.
      'x-forwarded-for': `10.0.${ip >> 8}.${ip++ & 255}`,
    },
    body: form ? body : body && JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, data: text ? JSON.parse(text) : null, cookie: response.headers.get('set-cookie')?.split(';')[0] };
}

const login = async () =>
  (await call('/auth/login', { method: 'POST', body: { email: process.env.ADMIN_EMAIL ?? 'admin@dabakh.local', password: process.env.ADMIN_PASSWORD ?? 'dabakh-admin' } })).cookie;

const customer = { customerName: 'Client Test', phone: '77 123 45 67' };

async function withProduct(stock, run) {
  const admin = await login();
  const [category] = (await call('/categories')).data;
  const body = { name: 'Produit de test', brand: 'Test', description: 'Test', price: 10000, oldPrice: null, stock, condition: 'new', warrantyMonths: null, categoryId: category.id, specs: [], images: [], featured: false, active: true };
  const created = await call('/admin/products', { method: 'POST', body, cookie: admin });
  assert.equal(created.status, 201);
  const readStock = async () => (await call(`/admin/products/${created.data.id}`, { cookie: admin })).data.stock;
  try {
    await run({ admin, product: created.data, body, readStock });
  } finally {
    assert.equal((await call(`/admin/products/${created.data.id}`, { method: 'DELETE', cookie: admin })).status, 204);
  }
}

test('catalogue : recherche, filtres et entrées invalides', async () => {
  const phones = (await call('/products?category=telephones&sort=price_asc&limit=48')).data;
  assert.ok(phones.items.every((p) => p.category.slug === 'telephones'));
  assert.deepEqual(phones.items.map((p) => p.price), phones.items.map((p) => p.price).toSorted((a, b) => a - b));
  const samsung = (await call('/products?q=galaxy&brand=Samsung&max=200000')).data;
  assert.ok(samsung.total > 0 && samsung.items.every((p) => p.brand === 'Samsung' && p.price <= 200000));
  const totals = await Promise.all(['telephone', 'téléphone', 'TÉLÉPHONE'].map(async (q) => (await call(`/products?q=${encodeURIComponent(q)}`)).data.total));
  assert.ok(totals[0] >= phones.total && new Set(totals).size === 1);
  assert.ok((await call('/products?q=ECOUTE')).data.total > 0);
  assert.equal((await call('/products?q=%25')).data.total, 0);
  assert.equal((await call('/products?limit=9999')).status, 400);
  assert.equal((await call('/products/inexistant')).status, 404);
});

test('commande : le serveur calcule les prix, décrémente le stock et le rend si on annule', () =>
  withProduct(5, async ({ admin, product, readStock }) => {
    const order = await call('/orders', { method: 'POST', body: { ...customer, items: [{ productId: product.id, quantity: 2, unitPrice: 1 }], total: 1 } });
    assert.equal(order.status, 201);
    assert.equal(order.data.total, 20000);
    assert.equal(order.data.phone, '+221771234567');
    assert.equal(await readStock(), 3);

    const { id } = order.data;
    const patch = (status) => call(`/admin/orders/${id}`, { method: 'PATCH', body: { status }, cookie: admin });
    assert.equal((await patch('pending')).status, 400);
    const results = await Promise.all([patch('cancelled'), patch('cancelled')]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
    assert.equal(await readStock(), 5);
  }));

test('commande : pas de survente quand plusieurs clients achètent en même temps', () =>
  withProduct(3, async ({ product, readStock }) => {
    const results = await Promise.all(
      Array.from({ length: 10 }, () => call('/orders', { method: 'POST', body: { ...customer, items: [{ productId: product.id, quantity: 1 }] } })),
    );
    assert.equal(results.filter((r) => r.status === 201).length, 3);
    assert.equal(results.filter((r) => r.status === 409).length, 7);
    assert.equal(await readStock(), 0);
  }));

test('commande : données invalides refusées en français', () =>
  withProduct(1, async ({ product, readStock }) => {
    const items = [{ productId: product.id, quantity: 1 }];
    for (const bad of [{ phone: '123' }, { items: [] }, { items: [{ productId: product.id, quantity: -1 }] }, { customerName: '' }]) {
      const result = await call('/orders', { method: 'POST', body: { ...customer, items, ...bad } });
      assert.equal(result.status, 400);
      assert.equal(typeof result.data.message, 'string');
    }
    assert.equal(await readStock(), 1);
  }));

test('commande vendue : compte dans les ventes et ne peut plus changer', () =>
  withProduct(2, async ({ admin, product, readStock }) => {
    const stats = async () => (await call('/admin/stats', { cookie: admin })).data;
    const before = await stats();
    const { id } = (await call('/orders', { method: 'POST', body: { ...customer, items: [{ productId: product.id, quantity: 1 }] } })).data;
    const patch = (status) => call(`/admin/orders/${id}`, { method: 'PATCH', body: { status }, cookie: admin });
    assert.equal((await patch('sold')).data.status, 'sold');
    assert.equal((await patch('cancelled')).status, 400);
    assert.equal(await readStock(), 1);
    assert.equal((await stats()).revenue, before.revenue + 10000);
  }));

test('comptes : inscription, session et historique privé', () =>
  withProduct(2, async ({ product }) => {
    const email = `test-${crypto.randomUUID()}@exemple.sn`;
    const body = { name: 'Awa Test', email, password: 'motdepasse1', role: 'admin' };
    const registered = await call('/auth/register', { method: 'POST', body });
    assert.equal(registered.status, 201);
    assert.equal(registered.data.user.role, 'client');
    assert.equal(registered.data.user.passwordHash, undefined);
    assert.equal((await call('/auth/register', { method: 'POST', body })).status, 409);
    assert.equal((await call('/auth/login', { method: 'POST', body: { email, password: 'faux' } })).status, 401);

    const { cookie } = registered;
    await call('/orders', { method: 'POST', cookie, body: { ...customer, items: [{ productId: product.id, quantity: 1 }] } });
    assert.equal((await call('/orders/mine', { cookie })).data.length, 1);
    assert.equal((await call('/orders/mine')).status, 401);
    assert.equal((await call('/admin/orders', { cookie })).status, 403);
    assert.equal((await call('/admin/orders')).status, 401);
    assert.equal((await call('/auth/me')).data.user, null);
  }));

test('administration : produit masqué, prix barré et photos', () =>
  withProduct(1, async ({ admin, product, body }) => {
    assert.equal((await call(`/admin/products/${product.id}`, { method: 'PUT', cookie: admin, body: { ...body, oldPrice: 5000 } })).status, 400);
    assert.equal((await call(`/admin/products/${product.id}`, { method: 'PUT', cookie: admin, body: { ...body, active: false } })).status, 200);
    assert.equal((await call(`/products/${product.slug}`)).status, 404);

    const upload = (bytes, name, cookie) => {
      const form = new FormData();
      form.append('file', new Blob([bytes]), name);
      return call('/admin/uploads', { method: 'POST', body: form, cookie });
    };
    // Photo prise téléphone tourné, avec position GPS.
    const photo = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#888' } })
      .withExif({ IFD0: { Model: 'Appareil secret' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '14/1 41/1 0/1' } }).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    assert.ok((await sharp(photo).metadata()).orientation === 6 && photo.includes('Appareil secret'));
    const { url } = (await upload(photo, 'x.png', admin)).data;
    assert.match(url, /^\/api\/uploads\/.+\.jpg$/);
    const saved = Buffer.from(await (await fetch(base.replace(/\/api$/, url))).arrayBuffer());
    const info = await sharp(saved).metadata();
    assert.deepEqual([info.format, info.width, info.height, info.exif, info.orientation], ['jpeg', 1067, 1600, undefined, undefined]);
    assert.ok(!saved.includes('Appareil secret'));

    // Fond transparent : blanc, pas noir.
    const clear = await sharp({ create: { width: 20, height: 20, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();
    const white = await (await fetch(base.replace(/\/api$/, (await upload(clear, 'x.png', admin)).data.url))).arrayBuffer();
    assert.ok((await sharp(Buffer.from(white)).stats()).channels.every(({ min }) => min > 250));

    assert.equal((await upload('<svg onload=alert(1)>', 'x.png', admin)).status, 400);
    assert.equal((await upload('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>', 'x.png', admin)).status, 400);
    assert.equal((await upload(photo.subarray(0, 400), 'x.jpg', admin)).status, 400);
    assert.match((await upload('\0\0\0\x18ftypheic', 'x.jpg', admin)).data.message, /HEIC/);
    assert.equal((await upload(Buffer.alloc(21 * 1024 * 1024), 'x.jpg', admin)).status, 413);
    assert.equal((await upload(clear, 'x.png')).status, 401);
  }));

test('fiches techniques : modèle, rubriques et PDF', () =>
  withProduct(1, async ({ admin, product, body }) => {
    const templates = (await call('/spec-templates')).data;
    assert.ok((await call('/categories')).data.every(({ slug }) => templates[slug]));
    const [category] = (await call('/categories')).data;
    const specs = [{ label: 'Poids', value: '1 kg' }, { label: 'Taille d\'écran', value: '6 pouces' }, { label: 'Emballage', value: 'Carton' }];
    await call(`/admin/products/${product.id}`, { method: 'PUT', cookie: admin, body: { ...body, categoryId: category.id, specs } });
    const { sheet } = (await call(`/products/${product.slug}`)).data;
    assert.deepEqual(sheet.map((group) => group.title), ['État et garantie', 'Écran', 'Boîtier', 'Autres informations']);
    const pdf = await fetch(`${base}/products/${product.slug}/fiche.pdf`);
    assert.equal(pdf.headers.get('content-type'), 'application/pdf');
    assert.equal(Buffer.from(await pdf.arrayBuffer()).toString('latin1', 0, 5), '%PDF-');
    assert.equal((await fetch(`${base}/products/inexistant/fiche.pdf`)).status, 404);
  }));

test('reçu : seulement pour une commande vendue', () =>
  withProduct(1, async ({ admin, product }) => {
    const { id } = (await call('/orders', { method: 'POST', body: { ...customer, items: [{ productId: product.id, quantity: 1 }] } })).data;
    const receipt = () => fetch(`${base}/receipts/${id}`);
    assert.equal((await receipt()).status, 404);
    const sold = await call(`/admin/orders/${id}`, { method: 'PATCH', body: { status: 'sold' }, cookie: admin });
    assert.ok(sold.data.soldAt);
    const response = await receipt();
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control'), /no-store/);
    assert.match(response.headers.get('x-robots-tag') ?? '', /noindex/);
    assert.equal((await fetch(`${base}/receipts/${crypto.randomUUID()}`)).status, 404);
  }));

test('vente hors site : reçu immédiat, stock, dates et annulation', () =>
  withProduct(3, async ({ admin, product, readStock }) => {
    const today = new Date().toISOString().slice(0, 10);
    const sell = (extra, cookie = admin) => call('/admin/sales', { method: 'POST', cookie, body: { customerName: 'Client Boutique', soldOn: today, items: [{ productId: product.id, name: `${product.name}, IMEI 123`, unitPrice: 9000, quantity: 2 }, { name: 'Réparation', unitPrice: 5000, quantity: 1 }], ...extra } });
    assert.equal((await sell({}, null)).status, 401);
    const sale = await sell({});
    assert.equal(sale.status, 201);
    assert.equal(sale.data.total, 23000);
    assert.equal(sale.data.phone, null);
    assert.equal(await readStock(), 1);
    const receipt = () => fetch(`${base}/receipts/${sale.data.id}`);
    assert.equal((await receipt()).status, 200);

    assert.equal((await sell({})).status, 409);
    assert.equal(await readStock(), 1);
    assert.equal((await sell({ soldOn: '2999-01-01' })).status, 400);
    assert.equal((await sell({ soldOn: '2025-02-31' })).status, 400);
    assert.equal((await sell({ phone: '12' })).status, 400);
    assert.equal((await sell({ items: [] })).status, 400);
    const past = await sell({ soldOn: '2025-03-04', phone: '77 123 45 67', items: [{ name: 'Ancien article', unitPrice: 1000, quantity: 1 }] });
    assert.equal(past.data.soldAt.slice(0, 10), '2025-03-04');
    assert.equal(past.data.phone, '+221771234567');

    const cancel = (id) => call(`/admin/orders/${id}`, { method: 'PATCH', body: { status: 'cancelled' }, cookie: admin });
    assert.equal((await cancel(sale.data.id)).status, 200);
    assert.equal((await cancel(sale.data.id)).status, 400);
    assert.equal(await readStock(), 3);
    assert.equal((await receipt()).status, 404);
    await cancel(past.data.id);

    // Une commande du site, elle, ne s'annule plus une fois vendue.
    const { id } = (await call('/orders', { method: 'POST', body: { ...customer, items: [{ productId: product.id, quantity: 1 }] } })).data;
    await call(`/admin/orders/${id}`, { method: 'PATCH', body: { status: 'sold' }, cookie: admin });
    assert.equal((await cancel(id)).status, 400);
  }));

test('guides : un brouillon reste privé, puis se publie et se retire', async () => {
  const admin = await login();
  const body = { title: 'Guide de test', summary: 'Un résumé de test.', body: 'Un texte assez long pour être accepté.', image: null, categorySlug: 'telephones', published: false };
  assert.equal((await call('/admin/posts', { method: 'POST', body })).status, 401);
  assert.equal((await call('/admin/posts', { method: 'POST', body: { ...body, categorySlug: 'inconnue' }, cookie: admin })).status, 400);
  const { status, data: post } = await call('/admin/posts', { method: 'POST', body, cookie: admin });
  assert.equal(status, 201);
  const save = (extra) => call(`/admin/posts/${post.id}`, { method: 'PUT', body: { ...body, ...extra }, cookie: admin });
  const listed = async () => (await call('/posts')).data.some(({ id }) => id === post.id);
  try {
    assert.equal((await call(`/posts/${post.slug}`)).status, 404);
    assert.equal(await listed(), false);
    const first = (await save({ published: true })).data.publishedAt;
    const again = (await save({ published: true, title: 'Un autre titre' })).data;
    assert.equal(again.publishedAt, first);
    assert.equal(again.slug, post.slug);
    const found = (await call(`/posts/${post.slug}`)).data;
    assert.ok(found.products.length <= 4 && found.products.every((p) => p.category.slug === 'telephones' && p.stock > 0));
    assert.equal(await listed(), true);
    await save({ published: false });
    assert.equal(await listed(), false);
  } finally {
    assert.equal((await call(`/admin/posts/${post.id}`, { method: 'DELETE', cookie: admin })).status, 204);
  }
});

test('état et garantie : fiche, filtre et reçu figé à la vente', () =>
  withProduct(2, async ({ admin, product, body }) => {
    const save = (extra) => call(`/admin/products/${product.id}`, { method: 'PUT', cookie: admin, body: { ...body, ...extra } });
    assert.equal((await save({ condition: 'cassé' })).status, 400);
    assert.equal((await save({ condition: undefined })).status, 400);
    assert.equal((await save({ warrantyMonths: -1 })).status, 400);
    assert.equal((await save({ condition: 'used', warrantyMonths: 3 })).data.warrantyMonths, 3);
    const { sheet } = (await call(`/products/${product.slug}`)).data;
    assert.deepEqual(sheet[0], { title: 'État et garantie', specs: [{ label: 'État', value: 'Occasion' }, { label: 'Garantie', value: '3 mois' }] });

    const search = async (query) => (await call(`/products?q=Produit de test&limit=48${query}`)).data;
    assert.ok((await search('&condition=used')).items.some(({ id }) => id === product.id));
    assert.ok(!(await search('&condition=new,refurbished')).items.some(({ id }) => id === product.id));
    assert.ok((await search('')).conditions.some(({ name }) => name === 'used'));
    assert.equal((await call('/products?condition=autre')).status, 400);

    const order = (await call('/orders', { method: 'POST', body: { ...customer, items: [{ productId: product.id, quantity: 1 }] } })).data;
    await save({ condition: 'new', warrantyMonths: 0 });
    const sold = (await call(`/admin/orders/${order.id}`, { method: 'PATCH', body: { status: 'sold' }, cookie: admin })).data;
    assert.deepEqual([sold.items[0].condition, sold.items[0].warrantyMonths], ['used', 3]);
  }));

test('garantie : dernier jour, même en fin de mois', async () => {
  const { warrantyEnd } = await import('../dist/catalog/condition.js');
  const end = (from, months) => warrantyEnd(new Date(`${from}T12:00:00Z`), months).toISOString().slice(0, 10);
  assert.equal(end('2026-12-29', 12), '2027-12-29');
  assert.equal(end('2026-08-31', 6), '2027-02-28');
  assert.equal(end('2026-11-15', 3), '2027-02-15');
});

test('couleurs : stock séparé, pas de survente, annulation et total', () =>
  withProduct(1, async ({ admin, product, body }) => {
    const save = (colors, extra) => call(`/admin/products/${product.id}`, { method: 'PUT', cookie: admin, body: { ...body, colors, ...extra } });
    const color = (name, stock, id) => ({ id, name, hex: '#112233', stock, images: [] });
    assert.equal((await save([color('Noir', 1), color('noir', 1)])).status, 400);
    assert.equal((await save([{ ...color('Noir', 1), hex: 'red;}' }])).status, 400);
    const saved = (await save([color('Noir', 3), color('Bleu nuit', 1)], { stock: 99 })).data;
    assert.equal(saved.stock, 4);
    const [black, blue] = saved.colors;
    const read = async () => { const p = (await call(`/admin/products/${product.id}`, { cookie: admin })).data; return [p.stock, ...p.colors.map(({ stock }) => stock)]; };
    const order = (items) => call('/orders', { method: 'POST', body: { ...customer, items: items.map(([colorId, quantity]) => ({ productId: product.id, colorId, quantity })) } });

    assert.equal((await order([[undefined, 1]])).status, 400);
    assert.equal((await order([[crypto.randomUUID(), 1]])).status, 400);
    assert.equal((await order([[blue.id, 2]])).status, 409);
    // Une ligne impossible annule toute la commande.
    assert.equal((await order([[black.id, 1], [blue.id, 2]])).status, 409);
    assert.deepEqual(await read(), [4, 3, 1]);

    const race = await Promise.all(Array.from({ length: 8 }, () => order([[black.id, 1]])));
    assert.equal(race.filter(({ status }) => status === 201).length, 3);
    assert.deepEqual(await read(), [1, 0, 1]);

    const last = await order([[blue.id, 1]]);
    assert.equal(last.data.items[0].name, 'Produit de test, Bleu nuit');
    const cancel = (id) => call(`/admin/orders/${id}`, { method: 'PATCH', body: { status: 'cancelled' }, cookie: admin });
    await cancel(last.data.id);
    await cancel(race.find(({ status }) => status === 201).data.id);
    assert.deepEqual(await read(), [2, 1, 1]);

    // Les couleurs gardent leur identifiant quand on modifie le produit, et restent si on ne les envoie pas.
    assert.equal((await save([color('Noir intense', 5, black.id), color('Bleu nuit', 1, blue.id)])).data.colors[0].id, black.id);
    assert.equal((await save(undefined)).data.stock, 6);
    assert.ok((await call('/products?q=test intense')).data.items.some(({ id }) => id === product.id));
    const sale = await call('/admin/sales', { method: 'POST', cookie: admin, body: { customerName: 'Client', soldOn: new Date().toISOString().slice(0, 10), items: [{ productId: product.id, colorId: black.id, name: 'Produit de test, Noir intense', unitPrice: 1, quantity: 2 }] } });
    assert.equal(sale.status, 201);
    assert.deepEqual(await read(), [4, 3, 1]);

    // Couleur supprimée depuis la vente : le total reste juste.
    await save([color('Bleu nuit', 1, blue.id)]);
    await cancel(sale.data.id);
    assert.deepEqual(await read(), [1, 1]);
  }));

test('capacités : prix et stock par combinaison avec les couleurs', () =>
  withProduct(1, async ({ admin, product, body }) => {
    const [black, blue, small, large] = Array.from({ length: 4 }, () => crypto.randomUUID());
    const color = (id, name) => ({ id, name, hex: '#112233', stock: 0, images: [] });
    const capacity = (id, name, price, stocks, extra) => ({ id, name, price, stock: 0, stocks, ...extra });
    const save = (capacities, colors, extra) => call(`/admin/products/${product.id}`, { method: 'PUT', cookie: admin, body: { ...body, capacities, colors, ...extra } });
    const colors = [color(black, 'Noir'), color(blue, 'Bleu')];
    const good = [capacity(large, '256 Go', 20000, { [black]: 1 }, { oldPrice: 25000 }), capacity(small, '128 Go', 15000, { [black]: 2, [blue]: 3 })];

    assert.equal((await save([good[0], { ...good[1], name: '256 GO' }], colors)).status, 400);
    assert.equal((await save([{ ...good[0], oldPrice: 10 }], colors)).status, 400);
    for (const bad of [-1, 1.5, '3', {}]) assert.equal((await save([{ ...good[0], stocks: { [black]: bad } }], colors)).status, 400);
    const saved = (await save(good, colors, { price: 1, stock: 99, specs: [{ label: 'Stockage', value: '128 Go' }] })).data;
    assert.deepEqual([saved.price, saved.oldPrice, saved.stock, saved.colors.map((c) => c.stock)], [15000, null, 6, [3, 3]]);
    const { sheet } = (await call(`/products/${product.slug}`)).data;
    assert.deepEqual(sheet.find(({ title }) => title === 'Au choix').specs.map(({ value }) => value), ['256 Go, 128 Go', 'Noir, Bleu']);
    assert.ok(!JSON.stringify(sheet).includes('Stockage'));

    const order = (items) => call('/orders', { method: 'POST', body: { ...customer, items: items.map(([capacityId, colorId, quantity]) => ({ productId: product.id, capacityId, colorId, quantity })) } });
    assert.equal((await order([[undefined, black, 1]])).status, 400);
    assert.equal((await order([[small, undefined, 1]])).status, 400);
    assert.equal((await order([[large, blue, 1]])).status, 409);
    const race = await Promise.all(Array.from({ length: 6 }, () => order([[large, black, 1], [small, blue, 1]])));
    const won = race.filter(({ status }) => status === 201);
    assert.equal(won.length, 1);
    assert.equal(won[0].data.total, 35000);
    assert.deepEqual(won[0].data.items.map(({ name }) => name).sort(), ['Produit de test, 128 Go, Bleu', 'Produit de test, 256 Go, Noir']);
    const read = async () => { const p = (await call(`/admin/products/${product.id}`, { cookie: admin })).data; return [p.stock, ...p.capacities.map((c) => c.stock), ...p.colors.map((c) => c.stock)]; };
    assert.deepEqual(await read(), [4, 0, 4, 2, 2]);
    await call(`/admin/orders/${won[0].data.id}`, { method: 'PATCH', body: { status: 'cancelled' }, cookie: admin });
    assert.deepEqual(await read(), [6, 1, 5, 3, 3]);

    // Capacités sans couleurs, puis plus rien : le stock saisi reprend la main.
    const plain = (await save([{ ...good[1], stock: 7 }], [])).data;
    assert.deepEqual([plain.stock, plain.capacities[0].stock, plain.price], [7, 7, 15000]);
    assert.equal((await order([[small, undefined, 2]])).status, 201);
    assert.deepEqual(await read(), [5, 5]);
    const none = (await save([], [], { price: 9000, stock: 4 })).data;
    assert.deepEqual([none.stock, none.price], [4, 9000]);
  }));
