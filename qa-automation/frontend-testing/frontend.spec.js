const { test, expect } = require('@playwright/test');

const EMAIL = process.env.PVE_TEST_EMAIL;
const PASSWORD = process.env.PVE_TEST_PASSWORD;

async function loginIfConfigured(page) {
    if (!EMAIL || !PASSWORD) {
        return false;
    }

    await page.goto('/login');

    const email = page.locator(
        'input[type="email"], input[name*="email" i], input[placeholder*="email" i]'
    ).first();

    const password = page.locator(
        'input[type="password"], input[name*="password" i]'
    ).first();

    await expect(email).toBeVisible();
    await expect(password).toBeVisible();

    await email.fill(EMAIL);
    await password.fill(PASSWORD);

    await page.locator(
        'button[type="submit"], input[type="submit"]'
    ).first().click();

    await expect(page).not.toHaveURL(/\/login(?:[?#].*)?$/);
    return true;
}

async function openProtectedPage(page, route) {
    await page.goto(route);
    await page.waitForLoadState('domcontentloaded');

    if (/\/login(?:[?#].*)?$/.test(new URL(page.url()).pathname)) {
        if (!EMAIL || !PASSWORD) {
            test.skip(true, 'Set PVE_TEST_EMAIL and PVE_TEST_PASSWORD to run authenticated UI tests.');
        }

        await loginIfConfigured(page);
        await page.goto(route);
    }
}

test.describe('POWER VISION AI - FRONTEND TESTS', () => {

    test('TC-FE-001: Angular application loads', async ({ page }) => {
        const response = await page.goto('/');

        expect(response).not.toBeNull();
        expect(response.status()).toBeLessThan(400);

        await expect(page.locator('body')).not.toBeEmpty();
    });

    test('TC-FE-002: Login page loads', async ({ page }) => {
        const response = await page.goto('/login');

        expect(response).not.toBeNull();
        expect(response.status()).toBeLessThan(400);

        await expect(page.locator('body')).not.toBeEmpty();

        const passwordField = page.locator('input[type="password"]').first();
        await expect(passwordField).toBeVisible();
    });

    test('TC-FE-003: Login form has identifier and password fields', async ({ page }) => {
        await page.goto('/login');

        const passwordField = page.locator(
            'input[type="password"]'
        ).first();

        const identifierField = page.locator(
            'input[type="email"], input[autocomplete="username"], input[name*="email" i], input[placeholder*="email" i], input[type="text"]'
        ).filter({ visible: true }).first();

        await expect(passwordField).toBeVisible();

        if (await identifierField.count() === 0) {
            const availableInputs = await page.locator('input').evaluateAll(inputs =>
                inputs.map(input => ({
                    type: input.type,
                    name: input.name,
                    placeholder: input.placeholder,
                    autocomplete: input.autocomplete
                }))
            );

            throw new Error(
                'Login identifier field not found. Available inputs: ' +
                JSON.stringify(availableInputs)
            );
        }

        await expect(identifierField).toBeVisible();
    });

    test('TC-FE-004: Products route responds', async ({ page }) => {
        const response = await page.goto('/products');

        expect(response).not.toBeNull();
        expect(response.status()).toBeLessThan(400);

        await expect(page.locator('body')).not.toBeEmpty();

        const path = new URL(page.url()).pathname;

        if (path === '/login') {
            console.log('Products route is protected by authentication.');
        } else {
            await expect(page.locator('body')).toContainText(
                /product|catalogue|inventory/i
            );
        }
    });

    test('TC-FE-005: Product Catalogue UI is visible', async ({ page }) => {
        await openProtectedPage(page, '/products');

        await expect(page.locator('body')).toContainText(
            /product|catalogue|inventory/i
        );
    });

    test('TC-FE-006: Product search input is available', async ({ page }) => {
        await openProtectedPage(page, '/products');

        const search = page.locator(
            'input[placeholder*="search" i], input[aria-label*="search" i], input[type="search"]'
        ).first();

        await expect(search).toBeVisible();

        await search.fill('TEST-PRODUCT');

        await expect(search).toHaveValue('TEST-PRODUCT');
    });

    test('TC-FE-007: Product filters are available', async ({ page }) => {
        await openProtectedPage(page, '/products');

        const selects = page.locator('select');

        expect(await selects.count()).toBeGreaterThan(0);
    });

    test('TC-FE-008: Product page has no horizontal overflow on desktop', async ({ page }) => {
        await openProtectedPage(page, '/products');

        const dimensions = await page.evaluate(() => ({
            body: document.body.scrollWidth,
            viewport: document.documentElement.clientWidth
        }));

        expect(
            dimensions.body,
            'Unexpected horizontal overflow on desktop'
        ).toBeLessThanOrEqual(dimensions.viewport + 2);
    });

    test('TC-FE-009: Supplier route responds', async ({ page }) => {
        const response = await page.goto('/suppliers');

        expect(response).not.toBeNull();
        expect(response.status()).toBeLessThan(400);

        await expect(page.locator('body')).not.toBeEmpty();

        const path = new URL(page.url()).pathname;

        if (path !== '/login') {
            await expect(page.locator('body')).toContainText(
                /supplier/i
            );
        }
    });

    test('TC-FE-010: Supplier Management UI is visible', async ({ page }) => {
        await openProtectedPage(page, '/suppliers');

        await expect(page.locator('body')).toContainText(/supplier/i);
    });

    test('TC-FE-011: Product page works on tablet viewport', async ({ page }) => {
        await page.setViewportSize({ width: 768, height: 1024 });

        await openProtectedPage(page, '/products');

        await expect(page.locator('body')).not.toBeEmpty();
    });

    test('TC-FE-012: Product page works on mobile viewport', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });

        await openProtectedPage(page, '/products');

        await expect(page.locator('body')).not.toBeEmpty();
    });

    test('TC-FE-013: Supplier page works on mobile viewport', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });

        await openProtectedPage(page, '/suppliers');

        await expect(page.locator('body')).not.toBeEmpty();
    });

    test('TC-FE-014: No uncaught JavaScript errors on login page', async ({ page }) => {
        const errors = [];

        page.on('pageerror', error => errors.push(error.message));

        await page.goto('/login');
        await page.waitForTimeout(1000);

        expect(errors).toEqual([]);
    });

    test('TC-FE-015: Product page has no uncaught JavaScript errors', async ({ page }) => {
        const errors = [];

        page.on('pageerror', error => errors.push(error.message));

        await openProtectedPage(page, '/products');
        await page.waitForTimeout(1000);

        expect(errors).toEqual([]);
    });

});
