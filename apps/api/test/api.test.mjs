// Tests de bout en bout contre une API démarrée (API_URL, http://localhost:4000 par défaut).
import assert from 'node:assert/strict';
import { test } from 'node:test';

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

const customer = { customerName: 'Client Test', phone: '77 123 45 67', zone: 'dakar', address: 'Médina, rue 11', paymentMethod: 'wave' };

async function withProduct(stock, run) {
  const admin = await login();
  const [category] = (await call('/categories')).data;
  const body = { name: 'Produit de test', brand: 'Test', description: 'Test', price: 10000, oldPrice: null, stock, categoryId: category.id, specs: [], images: [], featured: false, active: true };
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
    assert.equal(order.data.total, 22000);
    assert.equal(order.data.phone, '+221771234567');
    assert.equal(await readStock(), 3);

    const { number, id } = order.data;
    assert.equal((await call('/orders/track', { method: 'POST', body: { number: number.toLowerCase(), phone: '771234567' } })).status, 200);
    assert.equal((await call('/orders/track', { method: 'POST', body: { number, phone: '770000000' } })).status, 404);

    const patch = (status) => call(`/admin/orders/${id}`, { method: 'PATCH', body: { status }, cookie: admin });
    assert.equal((await patch('delivered')).status, 400);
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
    for (const bad of [{ phone: '123' }, { zone: 'mars' }, { items: [] }, { items: [{ productId: product.id, quantity: -1 }] }, { address: '' }, { paymentMethod: 'troc' }, { paymentMethod: 'on_site' }]) {
      const result = await call('/orders', { method: 'POST', body: { ...customer, items, ...bad } });
      assert.equal(result.status, 400);
      assert.equal(typeof result.data.message, 'string');
    }
    assert.equal(await readStock(), 1);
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
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
    assert.match((await upload(png, 'x.png', admin)).data.url, /^\/api\/uploads\/.+\.png$/);
    assert.equal((await upload('<svg onload=alert(1)>', 'x.png', admin)).status, 400);
    assert.equal((await upload(png, 'x.png')).status, 401);
  }));

test('paiement : une livraison part payée, un retrait se règle sur place', () =>
  withProduct(9, async ({ admin, product }) => {
    const items = [{ productId: product.id, quantity: 9 }];
    const patch = (id, path, body) => call(`/admin/orders/${id}${path}`, { method: 'PATCH', body, cookie: admin });
    const isBest = async () => (await call('/products/best')).data.some((p) => p.id === product.id && p.best);

    const delivery = (await call('/orders', { method: 'POST', body: { ...customer, items: [{ ...items[0], quantity: 4 }] } })).data;
    await patch(delivery.id, '', { status: 'confirmed' });
    assert.equal((await patch(delivery.id, '', { status: 'shipped' })).status, 400);
    assert.equal(await isBest(), false);
    assert.equal((await call(`/admin/orders/${delivery.id}/paid`, { method: 'PATCH', body: { paid: true } })).status, 401);
    assert.deepEqual((await patch(delivery.id, '/paid', { paid: true })).data.next, ['shipped', 'cancelled']);
    assert.equal(await isBest(), true);
    assert.equal((await patch(delivery.id, '', { status: 'shipped' })).status, 200);
    assert.equal((await patch(delivery.id, '/paid', { paid: false })).status, 400);
    await patch(delivery.id, '', { status: 'cancelled' });
    assert.equal(await isBest(), false);

    const { address, ...noAddress } = customer;
    const pickup = await call('/orders', { method: 'POST', body: { ...noAddress, zone: 'retrait', paymentMethod: 'on_site', items: [{ ...items[0], quantity: 1 }] } });
    assert.equal(pickup.status, 201);
    assert.equal(pickup.data.total, 10000);
    const { id } = pickup.data;
    await patch(id, '', { status: 'confirmed' });
    assert.equal((await patch(id, '', { status: 'shipped' })).status, 200);
    assert.equal((await patch(id, '', { status: 'delivered' })).status, 400);
    await patch(id, '/paid', { paid: true });
    assert.equal((await patch(id, '', { status: 'delivered' })).status, 200);
  }));
