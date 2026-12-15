import { expect, test, type APIRequestContext, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { euro, type Product } from '../src/lib/api';
import type { Order } from '../src/lib/orders';

const baseURL = process.env.E2E_BASE_URL || 'http://localhost:3000';
const customer = { id: '111111111111111111111111', name: 'Test Driver', email: 'driver@example.invalid', role: 'customer' };
const sample: Product = {
  _id: '222222222222222222222222',
  name: 'Touring',
  brand: 'Example',
  category: 'Sedan',
  price: 2450000,
  description: 'A vehicle used only in browser tests.',
  image: '/showroom.jpg',
  stock: 3,
  year: 2024,
  fuel: 'hybrid',
  mileage: 12000,
};
const order: Order = {
  _id: '333333333333333333333333',
  user: customer,
  items: [{ product: sample._id, name: `${sample.brand} ${sample.name}`, price: sample.price, quantity: 1 }],
  total: sample.price,
  status: 'pending',
  createdAt: '2026-10-20T12:00:00.000Z',
};

test.use({ baseURL, viewport: { width: 1440, height: 1000 }, actionTimeout: 10000 });
test.setTimeout(60000);

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (route) => ['GET', 'HEAD'].includes(route.request().method()) ? route.fallback() : route.abort('blockedbyclient'));
  await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401, json: { success: false } }));
  await page.route('https://images.unsplash.com/**', (route) => route.fulfill({ path: 'public/showroom.jpg', contentType: 'image/jpeg' }));
});

async function mockSession(page: Page, context: BrowserContext, role = 'customer') {
  await context.addCookies([
    { url: baseURL, name: 'token', value: 'e2e-mocked-session', httpOnly: true, sameSite: 'Lax' },
    { url: baseURL, name: 'role', value: role, sameSite: 'Lax' },
  ]);
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: { success: true, user: { ...customer, role } } }));
}

async function seedCart(page: Page, product: Product = sample, quantity = 1) {
  await page.addInitScript(({ product, quantity }) => {
    if (sessionStorage.getItem('e2e-cart-seeded')) return;
    localStorage.setItem('cart-v1', JSON.stringify([{
      productId: product._id,
      name: `${product.brand} ${product.name}`,
      price: product.price,
      image: product.image,
      stock: product.stock,
      quantity,
    }]));
    sessionStorage.setItem('e2e-cart-seeded', 'true');
  }, { product, quantity });
}

let catalogue: Product[] | undefined;
async function liveProducts(request: APIRequestContext) {
  if (!catalogue) {
    const response = await request.get('/api/products?limit=50');
    expect(response.ok()).toBeTruthy();
    catalogue = (await response.json()).items as Product[];
  }
  expect(catalogue.length).toBeGreaterThan(0);
  return catalogue;
}

async function mockInventory(page: Page, products: Product[] = [sample]) {
  await page.route('**/api/products?**', (route) => route.fulfill({
    json: { success: true, items: products, page: 1, limit: 50, total: products.length, totalPages: 1 },
  }));
  await page.route('**/api/admin/orders', (route) => route.fulfill({ json: { success: true, orders: [order] } }));
}

async function expectAccessible(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const result = await new AxeBuilder({ page }).exclude('nextjs-portal').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(result.violations.map((violation) => ({
    rule: violation.id,
    impact: violation.impact,
    targets: violation.nodes.map((node) => node.target),
  })), `Accessibility at ${page.url()}`).toEqual([]);
}

test('catalogue keeps the active filters visible', async ({ page }) => {
  await page.goto('/products?category=SUV&minPrice=20000&maxPrice=60000&inStock=true');
  const form = page.getByRole('form', { name: 'Filter cars' });
  await expect(form.locator('select[name="category"]')).toHaveValue('SUV');
  await expect(form.locator('input[name="minPrice"]')).toHaveValue('20000');
  await expect(form.locator('input[name="maxPrice"]')).toHaveValue('60000');
  await expect(form.locator('input[name="inStock"]')).toBeChecked();
  await page.getByRole('link', { name: 'Remove filter: SUV', exact: true }).click();
  await expect(page.getByRole('form', { name: 'Filter cars' }).locator('select[name="category"]')).toHaveValue('');
  await expect(page.getByRole('form', { name: 'Filter cars' }).locator('input[name="minPrice"]')).toHaveValue('20000');
});

test('cars can be sorted by price', async ({ page }) => {
  await page.goto('/products');
  const form = page.getByRole('form', { name: 'Filter cars' });
  await form.locator('select[name="sort"]').selectOption('price_asc');
  await form.getByRole('button', { name: 'Show results' }).click();
  await expect(page).toHaveURL(/sort=price_asc/);
  const prices = (await page.locator('.product-price').allTextContents()).map((price) => Number(price.replace(/[^\d.]/g, '')));
  expect(prices.length).toBeGreaterThan(1);
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
});

test('phone filters stay folded until they are needed', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/products');
  const category = page.locator('select[name="category"]');
  await expect(category).toBeHidden();
  await page.getByRole('button', { name: 'More filters' }).click();
  await expect(category).toBeVisible();
});

test('empty cart offers a way back to the catalogue', async ({ page }) => {
  await page.goto('/cart');
  await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('link', { name: 'Browse cars' })).toHaveAttribute('href', '/products');
});

test('home has complete guidance and a working search', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Life moves. Find your drive.' })).toBeVisible();
  await page.getByText('Will I be charged at checkout?', { exact: true }).click();
  await expect(page.getByText(/You pay the order total in euros on a secure page hosted by Stripe/)).toBeVisible();
  const search = page.getByRole('search', { name: 'Find your next car' });
  await search.locator('select[name="category"]').selectOption('SUV');
  await search.locator('select[name="maxPrice"]').selectOption('60000');
  await search.getByRole('button', { name: 'Find my car' }).click();
  await expect(page).toHaveURL(/\/products\?.*category=SUV.*maxPrice=60000/);
  await expect(page.getByRole('form', { name: 'Filter cars' }).locator('select[name="category"]')).toHaveValue('SUV');
  await expect(page.getByRole('article').first()).toBeVisible();
});

test('empty searches and invalid price ranges are recoverable', async ({ page }) => {
  await page.goto('/products?search=zzzzunknownmodelzz');
  await expect(page.getByRole('heading', { name: 'No cars found. More possibilities ahead.' })).toBeVisible();
  await page.getByRole('link', { name: 'Clear all filters', exact: true }).click();
  await expect(page.getByRole('article').first()).toBeVisible();
  await page.goto('/products?minPrice=60000&maxPrice=10000');
  await expect(page.getByRole('heading', { name: 'Let’s check that price range' })).toBeVisible();
  await expect(page.getByRole('form', { name: 'Filter cars' }).locator('input[name="maxPrice"]')).toHaveValue('10000');
});

test('a vehicle can be added and its cart persists with stock limits', async ({ page, request }) => {
  const product = (await liveProducts(request)).find((item) => item.stock > 1)!;
  expect(product).toBeTruthy();
  await page.goto(`/products/${product._id}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(product.name);
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Added to cart', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Cart, 1 car', exact: true }).click();
  const quantity = page.getByRole('spinbutton', { name: `Quantity of ${product.brand} ${product.name}`, exact: true });
  await expect(quantity).toHaveValue('1');
  await expect(page.locator('output:visible')).toHaveText(euro(product.price));
  await quantity.fill('9999');
  await expect(quantity).toHaveValue(String(product.stock));
  await expect(page.getByRole('button', { name: `Increase quantity of ${product.brand} ${product.name}` })).toBeDisabled();
  await expect(page.locator('output:visible')).toHaveText(euro(product.price * product.stock));
  await page.reload();
  await expect(page.getByRole('spinbutton', { name: /^Quantity of/ })).toHaveValue(String(product.stock));
  await page.getByRole('button', { name: `Remove ${product.brand} ${product.name}`, exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: /^Quantity of/ })).toHaveValue(String(product.stock));
  await page.goto(`/products/${product._id}`);
  await expect(page.getByRole('button', { name: 'All available cars in cart' })).toBeDisabled();
});

test('corrupt stored carts do not crash the storefront', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('cart-v1', '{"invalid":"cart"}'));
  await page.goto('/cart');
  await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('unavailable vehicle photos have an accessible fallback', async ({ page, request }) => {
  const product = (await liveProducts(request))[0];
  await page.route('https://images.unsplash.com/**', (route) => route.abort());
  await page.goto(`/products/${product._id}`);
  await expect(page.getByRole('img', { name: 'Vehicle photo unavailable' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to cart', exact: true })).toBeEnabled();
});

test('guest checkout preserves the cart destination across account forms', async ({ page }) => {
  await seedCart(page);
  await page.goto('/cart');
  await page.getByRole('button', { name: 'Sign in to continue' }).click();
  await expect(page).toHaveURL(/\/login\?next=\/cart/);
  await page.getByRole('main').getByRole('link', { name: 'Create an account', exact: true }).click();
  await expect(page).toHaveURL(/\/register\?next=%2Fcart/);
  await page.getByLabel('Full name').fill('Test Driver');
  await page.getByLabel('Email address').fill(customer.email);
  await page.getByLabel('Password', { exact: true }).fill('example-password');
  await page.getByLabel('Confirm password').fill('does-not-match');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Your passwords don’t match. Please try again.');
});

test('sign-in failures retain inputs and passwords can be shown', async ({ page }) => {
  await page.route('**/api/auth/login', (route) => route.fulfill({ status: 401, json: { success: false, message: 'Invalid email or password' } }));
  await page.goto('/login');
  await page.getByLabel('Email address').fill(customer.email);
  await page.getByLabel('Password', { exact: true }).fill('example-password');
  await page.getByRole('button', { name: 'Show password', exact: true }).click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Invalid email or password');
  await expect(page.getByLabel('Email address')).toHaveValue(customer.email);
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled();
});

test('sign-in never follows an external return URL', async ({ page }) => {
  await page.route('**/api/auth/login', (route) => route.fulfill({ json: { success: true, user: customer } }));
  await page.goto('/login?next=%2F%2Fexample.invalid');
  await page.getByLabel('Email address').fill(customer.email);
  await page.getByLabel('Password', { exact: true }).fill('example-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(`${baseURL}/products`);
});

test('registration returns to the original checkout destination', async ({ page }) => {
  let submitted: Record<string, string> | undefined;
  await page.route('**/api/auth/register', (route) => {
    submitted = route.request().postDataJSON();
    return route.fulfill({ json: { success: true, user: customer } });
  });
  await seedCart(page);
  await page.goto('/register?next=%2Fcart');
  await page.getByLabel('Full name').fill('  Test Driver  ');
  await page.getByLabel('Email address').fill(customer.email);
  await page.getByLabel('Password', { exact: true }).fill('example-password');
  await page.getByLabel('Confirm password').fill('example-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL(`${baseURL}/cart`);
  expect(submitted).toEqual({ name: 'Test Driver', email: customer.email, password: 'example-password' });
  await expect(page.getByRole('spinbutton', { name: /^Quantity of/ })).toHaveValue('1');
});

test('checkout confirms the order and clears the cart without sending prices', async ({ page, context }) => {
  await mockSession(page, context);
  await seedCart(page);
  let sent = false;
  let reads = 0;
  await page.route('**/api/orders', (route) => {
    if (route.request().method() === 'POST') {
      expect(route.request().postDataJSON()).toEqual({ items: [{ productId: sample._id, quantity: 1 }] });
      sent = true;
      return route.fulfill({ status: 201, json: { success: true, order, checkoutUrl: 'https://checkout.stripe.com/c/pay/test' } });
    }
    const status = reads++ ? 'paid' : 'pending';
    return route.fulfill({ json: { success: true, orders: [{ ...order, status }] } });
  });
  await page.route('https://checkout.stripe.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<h1>Stripe</h1>' }));
  await page.goto('/cart');
  await expect(page.getByRole('button', { name: 'Continue to payment', exact: true })).toBeDisabled();
  await page.getByRole('checkbox', { name: 'I have reviewed the vehicles and order total.' }).check();
  await page.getByRole('button', { name: 'Continue to payment', exact: true }).click();
  await expect(page).toHaveURL('https://checkout.stripe.com/c/pay/test');
  await page.goto(`/orders?placed=${order._id}`);
  await expect(page.getByText('We’re confirming your payment.', { exact: true })).toBeVisible();
  await expect(page.getByText('Payment received. Here’s to what’s next.', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Order #33333333' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('cart-v1'))).toBe('[]');
  expect(sent).toBe(true);
});

test('leaving the payment page cancels the order and keeps the cart', async ({ page, context }) => {
  await mockSession(page, context);
  await seedCart(page);
  let cancelled = false;
  await page.route(`**/api/orders/${order._id}/cancel`, (route) => {
    cancelled = true;
    return route.fulfill({ json: { success: true, order: { ...order, status: 'cancelled' } } });
  });
  await page.goto(`/cart?cancelled=${order._id}`);
  await expect(page.getByText(/Payment cancelled\. You have not been charged/)).toBeVisible();
  await expect(page.getByRole('spinbutton', { name: /^Quantity of/ })).toHaveValue('1');
  await expect(page).toHaveURL(`${baseURL}/cart`);
  expect(cancelled).toBe(true);
});

test('stock conflicts preserve the cart and expose a useful error', async ({ page, context }) => {
  await mockSession(page, context);
  await seedCart(page);
  await page.route('**/api/orders', (route) => route.fulfill({ status: 409, json: { success: false, message: 'This car no longer has enough stock. Please update your cart.' } }));
  await page.goto('/cart');
  await page.getByRole('checkbox', { name: 'I have reviewed the vehicles and order total.' }).check();
  await page.getByRole('button', { name: 'Continue to payment', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('no longer has enough stock');
  await expect(page.getByRole('spinbutton', { name: /^Quantity of/ })).toHaveValue('1');
  await expect(page.locator('output:visible')).toHaveText(euro(sample.price));
});

test('expired checkout sessions lead to a usable sign-in form', async ({ page, context }) => {
  await mockSession(page, context);
  await seedCart(page);
  let expired = false;
  await page.route('**/api/auth/me', (route) => route.fulfill({ status: expired ? 401 : 200, json: expired ? { success: false } : { success: true, user: customer } }));
  await page.route('**/api/orders', (route) => {
    expired = true;
    return route.fulfill({ status: 401, json: { success: false, message: 'Session expired' } });
  });
  await page.goto('/cart');
  await page.getByRole('checkbox', { name: 'I have reviewed the vehicles and order total.' }).check();
  await page.getByRole('button', { name: 'Continue to payment', exact: true }).click();
  await expect(page).toHaveURL(/\/login\?next=\/cart/);
  await expect(page.getByLabel('Email address')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeEnabled();
});

test('order history retries failed requests and filters statuses', async ({ page, context }) => {
  await mockSession(page, context);
  let unavailable = true;
  await page.route('**/api/orders', (route) => route.fulfill({
    status: unavailable ? 503 : 200,
    json: unavailable ? { success: false, message: 'Orders are temporarily unavailable.' } : { success: true, orders: [order] },
  }));
  await page.goto('/orders');
  await expect(page.getByRole('heading', { name: 'Your orders are taking a moment' })).toBeVisible();
  unavailable = false;
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Order #33333333' })).toBeVisible();
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Nothing here just yet.' })).toBeVisible();
  await page.getByRole('button', { name: 'Show all orders' }).click();
  await expect(page.getByRole('heading', { name: 'Order #33333333' })).toBeVisible();
});

test('admin filters inventory and requires confirmation before deleting', async ({ page, context }) => {
  await mockSession(page, context, 'admin');
  await mockInventory(page, [sample, { ...sample, _id: '444444444444444444444444', name: 'City', stock: 0 }]);
  let deleted = 0;
  await page.route('**/api/admin/products/*', (route) => {
    expect(route.request().method()).toBe('DELETE');
    deleted++;
    return route.fulfill({ status: 204, body: '' });
  });
  await page.goto('/admin');
  await page.getByRole('combobox', { name: 'Stock status' }).selectOption('out');
  await expect(page.getByRole('link', { name: /City Example/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete Touring', exact: true })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Stock status' }).selectOption('all');
  await page.getByRole('button', { name: 'Delete Touring', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Keep listing', exact: true }).click();
  expect(deleted).toBe(0);
  await page.getByRole('button', { name: 'Delete Touring', exact: true }).click();
  await page.getByRole('button', { name: 'Delete listing', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete Touring', exact: true })).toHaveCount(0);
  expect(deleted).toBe(1);
});

test('admin order changes recover from errors and report success', async ({ page, context }) => {
  await mockSession(page, context, 'admin');
  await mockInventory(page);
  let unavailable = true;
  await page.route('**/api/admin/orders/*', (route) => route.fulfill({
    status: unavailable ? 503 : 200,
    json: unavailable ? { success: false, message: 'Order update failed. Please try again.' } : { success: true, order: { ...order, status: 'paid' } },
  }));
  await page.goto('/admin');
  await page.getByRole('button', { name: /^Customer orders/ }).click();
  const status = page.getByRole('combobox', { name: 'Status for order 33333333', exact: true });
  await status.selectOption('paid');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Order update failed');
  await expect(status).toHaveValue('pending');
  unavailable = false;
  await status.selectOption('paid');
  await expect(status).toHaveValue('paid');
  await expect(page.getByRole('status')).toContainText('updated to paid');
});

test('admin forms publish prices in cents and preserve data on failure', async ({ page, context }) => {
  await mockSession(page, context, 'admin');
  await mockInventory(page);
  let unavailable = true;
  let submitted: Record<string, unknown> | undefined;
  await page.route('**/api/admin/products', (route) => {
    submitted = route.request().postDataJSON();
    return route.fulfill({
      status: unavailable ? 503 : 201,
      json: unavailable ? { success: false, message: 'Could not save the listing.' } : { success: true, product: sample },
    });
  });
  await page.goto('/admin/add-product');
  await page.getByLabel('Model name *', { exact: true }).fill('Touring');
  await page.getByLabel('Make *', { exact: true }).fill('Example');
  await page.getByLabel('Body style *', { exact: true }).fill('Sedan');
  await page.getByLabel('Price (EUR) *', { exact: false }).fill('24500.99');
  await page.getByLabel('Available stock *', { exact: false }).fill('3');
  await page.getByLabel('Image URL *', { exact: false }).fill(`${baseURL}/showroom.jpg`);
  await page.getByLabel('Description *', { exact: false }).fill(sample.description);
  await page.getByRole('button', { name: 'Publish listing', exact: true }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Could not save');
  await expect(page.getByLabel('Model name *', { exact: true })).toHaveValue('Touring');
  unavailable = false;
  await page.getByRole('button', { name: 'Publish listing', exact: true }).click();
  await expect(page).toHaveURL(`${baseURL}/admin?notice=created`);
  expect(submitted?.price).toBe(2450099);
  expect(submitted?.stock).toBe(3);
  await expect(page.getByRole('status')).toContainText('Listing created successfully');
});

test('mobile navigation supports Escape and closes after navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open menu', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Browse cars' }).click();
  await expect(page.getByRole('heading', { name: 'Find your next car.', exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toHaveCount(0);
});

test('admin loads inventory beyond the API page-size limit', async ({ page, context }) => {
  await mockSession(page, context, 'admin');
  await mockInventory(page);
  const products = Array.from({ length: 51 }, (_, i) => ({ ...sample, _id: (i + 1).toString(16).padStart(24, '0'), name: `Touring ${i + 1}` }));
  await page.route('**/api/products?**', (route) => {
    const current = Number(new URL(route.request().url()).searchParams.get('page') || 1);
    return route.fulfill({ json: { success: true, items: products.slice((current - 1) * 50, current * 50), page: current, total: 51, totalPages: 2, limit: 50 } });
  });
  await page.goto('/admin');
  await page.getByRole('searchbox', { name: 'Search inventory' }).fill('Touring 51');
  await expect(page.getByRole('button', { name: 'Edit Touring 51' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Edit Touring 51' })).toBeVisible();
});

test('admin edit forms load existing details and submit changes without touching inventory', async ({ page, context, request }) => {
  const product = (await liveProducts(request))[0];
  await mockSession(page, context, 'admin');
  await mockInventory(page, [product]);
  let submitted: Record<string, unknown> | undefined;
  await page.route(`**/api/admin/products/${product._id}`, (route) => {
    expect(route.request().method()).toBe('PUT');
    submitted = route.request().postDataJSON();
    return route.fulfill({ json: { success: true, product: { ...product, ...submitted } } });
  });
  await page.goto(`/admin/edit-product/${product._id}`);
  await expect(page.getByLabel('Model name *', { exact: true })).toHaveValue(product.name);
  await expect(page.getByLabel('Make *', { exact: true })).toHaveValue(product.brand);
  await page.getByLabel('Price (EUR) *', { exact: false }).fill('30000.50');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page).toHaveURL(`${baseURL}/admin?notice=updated`);
  expect(submitted?.price).toBe(3000050);
  expect(submitted?.name).toBe(product.name);
  await expect(page.getByRole('status')).toContainText('Listing updated successfully');
});

test('public pages pass accessibility checks and fit narrow screens', async ({ page, request }) => {
  test.setTimeout(180000);
  const product = (await liveProducts(request))[0];
  for (const path of ['/', '/products', `/products/${product._id}`, '/cart', '/login', '/register', '/missing-page']) {
    await page.goto(path);
    await expect(page.getByRole('banner').getByRole('link', { name: 'Sign in', exact: false })).toBeVisible();
    if (path === '/login' || path === '/register') await expect(page.getByLabel('Email address')).toBeVisible();
    await expectAccessible(page);
    await page.setViewportSize({ width: 320, height: 780 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow on ${path}`).toBe(true);
    await expectAccessible(page);
    await page.setViewportSize({ width: 1440, height: 1000 });
  }
});

test('authenticated cart, order and admin pages are accessible and responsive', async ({ page, context }) => {
  test.setTimeout(180000);
  await mockSession(page, context, 'admin');
  await seedCart(page);
  await mockInventory(page);
  await page.route('**/api/orders', (route) => route.fulfill({ json: { success: true, orders: [order] } }));
  for (const path of ['/cart', '/orders', '/admin', '/admin/add-product']) {
    await page.goto(path);
    if (path === '/cart') await expect(page.getByRole('button', { name: 'Continue to payment', exact: true })).toBeVisible();
    if (path === '/orders') await expect(page.getByRole('heading', { name: 'Order #33333333' })).toBeVisible();
    if (path === '/admin') await expect(page.getByRole('button', { name: 'Delete Touring', exact: true })).toBeVisible();
    await expectAccessible(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow on ${path}`).toBe(true);
    await expectAccessible(page);
    await page.setViewportSize({ width: 1440, height: 1000 });
  }
});
