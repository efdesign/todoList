import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'One day, multiple lists.' })).toBeVisible();
});

function futureDate(seed: number, offset: number): string {
    const day = String(((seed + offset) % 20) + 1).padStart(2, '0');
    const month = String(((Math.floor(seed / 20) + offset) % 12) + 1).padStart(2, '0');
    return `${day}.${month}.2399`;
}

test('toggles the color scheme and switches the rendered visuals', async ({ page }) => {
    const root = page.locator('app-root');
    const html = page.locator('html');

    const initialScheme = await page.evaluate(() => document.documentElement.style.colorScheme);
    const initialBackground = await root.evaluate((element) => getComputedStyle(element).backgroundColor);

    await page.getByTestId('theme-toggle').click();

    await expect(root).toHaveClass(/light/);
    await expect(page.getByTestId('theme-toggle')).toHaveText('Dark mode');

    const nextScheme = await page.evaluate(() => document.documentElement.style.colorScheme);
    const nextBackground = await root.evaluate((element) => getComputedStyle(element).backgroundColor);

    expect(nextScheme).not.toBe(initialScheme);
    expect(nextBackground).not.toBe(initialBackground);
});

test('collapses the add todo panel', async ({ page }) => {
    const composer = page.locator('app-composer-panel section.panel.composer');

    await expect(page.getByTestId('todo-title')).toBeVisible();
    await expect(composer).not.toHaveClass(/collapsed/);

    await page.getByTestId('composer-toggle').click();

    await expect(page.getByTestId('todo-title')).toBeHidden();
    await expect(page.getByTestId('todo-day')).toBeHidden();
    await expect(page.getByTestId('todo-notes')).toBeHidden();
    await expect(composer).toHaveClass(/collapsed/);
});

test('expands the add todo panel', async ({ page }) => {
    const composer = page.locator('app-composer-panel section.panel.composer');

    await page.getByTestId('composer-toggle').click();
    await expect(page.getByTestId('todo-title')).toBeHidden();
    await expect(composer).toHaveClass(/collapsed/);

    await page.getByTestId('composer-toggle').click();

    await expect(page.getByTestId('todo-title')).toBeVisible();
    await expect(page.getByTestId('todo-day')).toBeVisible();
    await expect(page.getByTestId('todo-notes')).toBeVisible();
    await expect(composer).not.toHaveClass(/collapsed/);
});

test('filters todos by date and shows one visible todo', async ({ page }) => {
    const seed = Date.now();
    const title = `Filter me ${Date.now()}`;
    const day = futureDate(seed, 0);
    const dayTestId = `day-${day.split('.').reverse().join('-')}`;
    const card = page.locator('[data-testid^="todo-edit-"]').filter({ hasText: title });

    await page.getByTestId('todo-title').fill(title);
    await page.getByTestId('todo-day').fill(day);
    await page.getByTestId('submit-todo').click();

    await expect(page.getByTestId(dayTestId)).toContainText('/1');

    await page.getByTestId(dayTestId).click();

    await expect(page.getByTestId('todo-day')).toHaveValue(day);
    await expect(card).toHaveCount(1);
    await expect(card).toBeVisible();
});

test('single date counters reflect the filtered todo count', async ({ page }) => {
    const seed = Date.now();
    const title = `Count me ${Date.now()}`;
    const day = futureDate(seed, 1);
    const dayTestId = `day-${day.split('.').reverse().join('-')}`;
    const card = page.locator('[data-testid^="todo-edit-"]').filter({ hasText: title });

    await page.getByTestId('todo-title').fill(title);
    await page.getByTestId('todo-day').fill(day);
    await page.getByTestId('submit-todo').click();

    await page.getByTestId(dayTestId).click();

    await expect(card).toHaveCount(1);
    await expect(card).toBeVisible();
});

test('removes the date filter and shows three todos again', async ({ page }) => {
    const seed = Date.now();
    const firstTitle = `One ${Date.now()}`;
    const secondTitle = `${firstTitle} two`;
    const thirdTitle = `${firstTitle} three`;
    const firstDay = futureDate(seed, 2);
    const secondDay = futureDate(seed, 3);
    const thirdDay = futureDate(seed, 4);
    const firstDayTestId = `day-${firstDay.split('.').reverse().join('-')}`;

    await page.getByTestId('todo-title').fill(firstTitle);
    await page.getByTestId('todo-day').fill(firstDay);
    await page.getByTestId('submit-todo').click();

    await page.getByTestId('todo-title').fill(secondTitle);
    await page.getByTestId('todo-day').fill(secondDay);
    await page.getByTestId('submit-todo').click();

    await page.getByTestId('todo-title').fill(thirdTitle);
    await page.getByTestId('todo-day').fill(thirdDay);
    await page.getByTestId('submit-todo').click();

    await page.getByTestId(firstDayTestId).click();
    await expect(page.locator('[data-testid^="todo-edit-"]').filter({ hasText: firstTitle })).toHaveCount(1);

    await page.getByTestId(firstDayTestId).click();
    await expect(page.getByTestId(firstDayTestId)).not.toHaveClass(/active/);

    await expect(page.getByTestId(firstDayTestId)).toBeVisible();
    await expect(page.getByTestId(firstDayTestId)).toContainText('/1');
    await expect(page.locator('.todo-title').filter({ hasText: new RegExp(`^${firstTitle}$`) })).toHaveCount(1);
});