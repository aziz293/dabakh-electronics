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

async function withProduct(run) {
  const admin = await login();
  const [category] = (await call('/categories')).data;
  const body = { name: 'Produit de test', brand: 'Test', description: 'Test', price: 10000, oldPrice: null, available: true, condition: 'new', warrantyMonths: null, categoryId: category.id, specs: [], images: [], featured: false, active: true };
  const created = await call('/admin/products', { method: 'POST', body, cookie: admin });
  assert.equal(created.status, 201);
  try {
    await run({ admin, product: created.data, body });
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

test('commande : le serveur calcule les prix, une seule annulation passe', () =>
  withProduct(async ({ admin, product }) => {
    const order = await call('/orders', { method: 'POST', body: { ...customer, items: [{ productId: product.id, quantity: 2, unitPrice: 1 }], total: 1 } });
    assert.equal(order.status, 201);
    assert.equal(order.data.total, 20000);
    assert.equal(order.data.phone, '+221771234567');

    const patch = (status) => call(`/admin/orders/${order.data.id}`, { method: 'PATCH', body: { status }, cookie: admin });
    assert.equal((await patch('pending')).status, 400);
    const results = await Promise.all([patch('cancelled'), patch('cancelled')]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
  }));

test('disponibilité : un produit indisponible reste visible mais ne se commande pas', () =>
  withProduct(async ({ admin, product }) => {
    const order = (quantity = 1, lines = 1) => call('/orders', { method: 'POST', body: { ...customer, items: Array.from({ length: lines }, () => ({ productId: product.id, quantity })) } });
    const set = (available, cookie = admin) => call(`/admin/products/${product.id}/availability`, { method: 'PATCH', body: { available }, cookie });
    const found = async (query) => (await call(`/products?q=Produit de test&limit=48${query}`)).data.items.some(({ id }) => id === product.id);
    // Aucune quantité limitée, sauf le maximum par article.
    assert.equal((await order(20)).status, 201);
    assert.equal((await order(20)).status, 201);
    assert.equal((await order(20, 2)).status, 400);

    assert.equal((await set(false, null)).status, 401);
    assert.equal((await set('non')).status, 400);
    assert.equal((await set(false)).status, 200);
    assert.equal((await order()).status, 409);
    assert.equal((await call(`/products/${product.slug}`)).data.product.available, false);
    assert.deepEqual([await found(''), await found('&available=1')], [true, false]);
    assert.ok((await call('/admin/stats', { cookie: admin })).data.unavailable.some(({ id }) => id === product.id));
    await set(true);
    assert.equal(await found('&available=1'), true);
    assert.equal((await order()).status, 201);
  }));

test('commande : données invalides refusées en français', () =>
  withProduct(async ({ product }) => {
    const items = [{ productId: product.id, quantity: 1 }];
    for (const bad of [{ phone: '123' }, { items: [] }, { items: [{ productId: product.id, quantity: -1 }] }, { customerName: '' }]) {
      const result = await call('/orders', { method: 'POST', body: { ...customer, items, ...bad } });
      assert.equal(result.status, 400);
      assert.equal(typeof result.data.message, 'string');
    }
  }));

test('commande vendue : compte dans les ventes et ne peut plus changer', () =>
  withProduct(async ({ admin, product }) => {
    const stats = async () => (await call('/admin/stats', { cookie: admin })).data;
    const before = await stats();
    const { id } = (await call('/orders', { method: 'POST', body: { ...customer, items: [{ productId: product.id, quantity: 1 }] } })).data;
    const patch = (status) => call(`/admin/orders/${id}`, { method: 'PATCH', body: { status }, cookie: admin });
    assert.equal((await patch('sold')).data.status, 'sold');
    assert.equal((await patch('cancelled')).status, 400);
    assert.equal((await stats()).revenue, before.revenue + 10000);
  }));

test('comptes : inscription, session et historique privé', () =>
  withProduct(async ({ product }) => {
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
  withProduct(async ({ admin, product, body }) => {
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
  withProduct(async ({ admin, product, body }) => {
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
  withProduct(async ({ admin, product }) => {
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

test('vente hors site : reçu immédiat, dates et annulation', () =>
  withProduct(async ({ admin, product }) => {
    const today = new Date().toISOString().slice(0, 10);
    const sell = (extra, cookie = admin) => call('/admin/sales', { method: 'POST', cookie, body: { customerName: 'Client Boutique', soldOn: today, items: [{ productId: product.id, name: `${product.name}, IMEI 123`, unitPrice: 9000, quantity: 2 }, { name: 'Réparation', unitPrice: 5000, quantity: 1 }], ...extra } });
    assert.equal((await sell({}, null)).status, 401);
    const sale = await sell({});
    assert.equal(sale.status, 201);
    assert.equal(sale.data.total, 23000);
    assert.equal(sale.data.phone, null);
    const receipt = () => fetch(`${base}/receipts/${sale.data.id}`);
    assert.equal((await receipt()).status, 200);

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
    assert.ok(found.products.length <= 4 && found.products.every((p) => p.category.slug === 'telephones' && p.available));
    assert.equal(await listed(), true);
    await save({ published: false });
    assert.equal(await listed(), false);
  } finally {
    assert.equal((await call(`/admin/posts/${post.id}`, { method: 'DELETE', cookie: admin })).status, 204);
  }
});

test('état et garantie : fiche, filtre et reçu figé à la vente', () =>
  withProduct(async ({ admin, product, body }) => {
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

test('couleurs : disponibilité séparée, choix obligatoire et identifiants stables', () =>
  withProduct(async ({ admin, product, body }) => {
    const save = (colors, extra) => call(`/admin/products/${product.id}`, { method: 'PUT', cookie: admin, body: { ...body, colors, ...extra } });
    const color = (name, available, id) => ({ id, name, hex: '#112233', available, images: [] });
    assert.equal((await save([color('Noir', true), color('noir', true)])).status, 400);
    assert.equal((await save([{ ...color('Noir', true), hex: 'red;}' }])).status, 400);
    assert.equal((await save([color('Noir', false)])).status, 400);
    const [black, blue] = (await save([color('Noir', true), color('Bleu nuit', false)])).data.colors;
    const order = (ids) => call('/orders', { method: 'POST', body: { ...customer, items: ids.map((colorId) => ({ productId: product.id, colorId, quantity: 1 })) } });

    assert.equal((await order([undefined])).status, 400);
    assert.equal((await order([crypto.randomUUID()])).status, 400);
    // Une ligne impossible annule toute la commande.
    assert.equal((await order([black.id, blue.id])).status, 409);
    const { data } = await order([black.id]);
    assert.equal(data.items[0].name, 'Produit de test, Noir');

    // Les couleurs gardent leur identifiant quand on modifie le produit, et restent si on ne les envoie pas.
    assert.equal((await save([color('Noir intense', true, black.id), color('Bleu nuit', true, blue.id)])).data.colors[0].id, black.id);
    assert.equal((await save(undefined)).data.colors.length, 2);
    assert.ok((await call('/products?q=test intense')).data.items.some(({ id }) => id === product.id));
    assert.equal((await order([black.id, blue.id])).data.total, 20000);
  }));

test('capacités : prix propre et couleurs proposées', () =>
  withProduct(async ({ admin, product, body }) => {
    const [black, blue, small, large] = Array.from({ length: 4 }, () => crypto.randomUUID());
    const color = (id, name) => ({ id, name, hex: '#112233', available: true, images: [] });
    const capacity = (id, name, price, without, extra) => ({ id, name, price, available: true, without, ...extra });
    const save = (capacities, colors, extra) => call(`/admin/products/${product.id}`, { method: 'PUT', cookie: admin, body: { ...body, capacities, colors, ...extra } });
    const colors = [color(black, 'Noir'), color(blue, 'Bleu')];
    const good = [capacity(large, '256 Go', 20000, [blue], { oldPrice: 25000 }), capacity(small, '128 Go', 15000, [])];

    assert.equal((await save([good[0], { ...good[1], name: '256 GO' }], colors)).status, 400);
    assert.equal((await save([{ ...good[0], oldPrice: 10 }], colors)).status, 400);
    assert.equal((await save([{ ...good[0], without: ['x'] }], colors)).status, 400);
    assert.equal((await save([{ ...good[0], without: [black, blue] }], colors)).status, 400);
    const saved = (await save(good, colors, { price: 1, specs: [{ label: 'Stockage', value: '128 Go' }] })).data;
    assert.deepEqual([saved.price, saved.oldPrice], [15000, null]);
    const { sheet } = (await call(`/products/${product.slug}`)).data;
    assert.deepEqual(sheet.find(({ title }) => title === 'Au choix').specs.map(({ value }) => value), ['256 Go, 128 Go', 'Noir, Bleu']);
    assert.ok(!JSON.stringify(sheet).includes('Stockage'));

    const order = (items) => call('/orders', { method: 'POST', body: { ...customer, items: items.map(([capacityId, colorId, quantity]) => ({ productId: product.id, capacityId, colorId, quantity })) } });
    assert.equal((await order([[undefined, black, 1]])).status, 400);
    assert.equal((await order([[small, undefined, 1]])).status, 400);
    assert.equal((await order([[large, blue, 1]])).status, 409);
    const { data } = await order([[large, black, 1], [small, blue, 2]]);
    assert.equal(data.total, 50000);
    assert.deepEqual(data.items.map(({ name }) => name).sort(), ['Produit de test, 128 Go, Bleu', 'Produit de test, 256 Go, Noir']);

    // Une couleur supprimée ne reste pas dans les exclusions, puis une capacité devient indisponible.
    assert.deepEqual((await save([{ ...good[0], available: false }, good[1]], [colors[0]])).data.capacities[0].without, []);
    assert.equal((await order([[large, black, 1]])).status, 409);
    assert.equal((await order([[small, black, 1]])).status, 201);
    assert.equal((await save([], [], { price: 9000 })).data.price, 9000);
    assert.equal((await order([[undefined, undefined, 1]])).data.total, 9000);
  }));
