import { expect, test } from '@playwright/test';
import { todo } from 'node:test';

test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'One day, multiple lists.' })).toBeVisible();
});

test('creates, edits, filters, completes, hides, and deletes todos', async ({ page }) => {
    const uniqueId = Date.now();
    const initialTitle = `Buy milk ${uniqueId}`;
    const editedTitle = `Buy oat milk ${uniqueId}`;
    const noteText = `Whole milk from the corner shop ${uniqueId}`;

    await page.getByTestId('todo-title').fill(initialTitle);
    await page.getByTestId('todo-notes').fill(noteText);
    await page.getByTestId('todo-day').fill('21.04.2099');
    await page.getByTestId('submit-todo').click();

    await expect(page.getByText(initialTitle)).toBeVisible();
    await expect(page.getByText(noteText)).toBeVisible();
    await expect(page.getByTestId('day-2099-04-21')).toContainText('/');

    await page.locator('[data-testid^="todo-edit-"]').first().click();
    await expect(page.getByTestId('cancel-edit')).toBeVisible();
    await expect(page.getByTestId('todo-day')).toHaveValue('21.04.2099');
    await page.getByTestId('todo-title').fill(editedTitle);
    await page.getByTestId('submit-todo').click();

    await expect(page.locator('[data-testid^="todo-edit-"]').first()).toContainText(editedTitle);
    const dayBadgeBeforeComplete = await page.getByTestId('day-2099-04-21').textContent();

    await page.locator('[data-testid^="todo-toggle-"]').first().check();
    await expect(page.locator('[data-testid^="todo-edit-"]').first().locator('xpath=ancestor::article[1]')).toHaveClass(/done/);
    await expect(page.getByTestId('day-2099-04-21')).not.toHaveText(dayBadgeBeforeComplete ?? '');
    await expect(page.getByTestId('day-2099-04-21')).toContainText('/');

    await page.getByTestId('day-2099-04-21').click();
    await expect(page.getByTestId('todo-day')).toHaveValue('21.04.2099');
    await expect(page.getByTestId('day-2099-04-21')).toContainText('21.04.2099');
    await expect(page.getByText(editedTitle)).toBeVisible();

    await page.getByTestId('day-2099-04-21').click();
    await expect(page.getByTestId('day-2099-04-21')).not.toHaveClass(/active/);
    await expect(page.locator('app-tasks-panel .group-head').filter({ hasText: '21.04.2099' })).toContainText('/');

    await page.locator('[data-testid^="todo-remove-"]').first().click();
    await expect(page.getByText(editedTitle)).toHaveCount(0);
    await expect(page.locator('[data-testid^="todo-edit-"]').filter({ hasText: editedTitle })).toHaveCount(0);
});

test('syncs the composer date from the selected day and validates date input', async ({ page }) => {
    const firstTitle = `Plan trip ${Date.now()}`;
    const secondTitle = `${firstTitle} follow-up`;

    await page.getByTestId('composer-toggle').click();
    await expect(page.getByTestId('todo-title')).toBeHidden();
    await page.getByTestId('composer-toggle').click();

    await page.getByTestId('todo-day').fill('20.04.2099');
    await page.getByTestId('todo-title').fill(firstTitle);
    await page.getByTestId('submit-todo').click();
    await expect(page.getByTestId('day-2099-04-20')).toContainText('/');

    await page.getByTestId('day-2099-04-20').click();
    await expect(page.getByTestId('todo-day')).toHaveValue('20.04.2099');

    await page.getByTestId('todo-title').fill(secondTitle);
    await page.getByTestId('todo-day').fill('1.2.2099');
    await page.getByTestId('submit-todo').click();
    await expect(page.locator('.status-inline.error')).toContainText('Use a Swiss date format like 20.04.2026.');
    await expect(page.getByText(secondTitle)).toHaveCount(0);

    await page.getByTestId('todo-day').fill('21.04.2099');
    await page.getByTestId('submit-todo').click();
    await expect(page.getByTestId('day-2099-04-21')).toContainText('/');
    await expect(page.getByTestId('day-2099-04-20')).toContainText('/');

    await page.getByTestId('day-2099-04-20').click();
    await expect(page.getByTestId('todo-day')).toHaveValue('20.04.2099');

    await page.getByTestId('day-2099-04-21').click();
    await expect(page.getByTestId('todo-day')).toHaveValue('21.04.2099');
});

test('collapses the composer, toggles theme, and keeps all-tasks counters visible', async ({ page }) => {
    const title = `Read docs ${Date.now()}`;

    await page.getByTestId('composer-toggle').click();
    await expect(page.getByTestId('todo-title')).toBeHidden();
    await page.getByTestId('composer-toggle').click();
    await expect(page.getByTestId('todo-title')).toBeVisible();

    await page.getByTestId('todo-title').fill(title);
    await page.getByTestId('todo-day').fill('19.04.2099');
    await page.getByTestId('submit-todo').click();

    await expect(page.getByTestId('day-2099-04-19')).toContainText('/');
    await page.locator('[data-testid^="todo-toggle-"]').first().check();
    await expect(page.locator('[data-testid^="todo-edit-"]').first().locator('xpath=ancestor::article[1]')).toHaveClass(/done/);

    await page.getByTestId('day-2099-04-19').click();
    await expect(page.getByTestId('day-2099-04-19')).not.toHaveClass(/active/);
    await expect(page.locator('app-tasks-panel h2')).toHaveText('Tasks');
    await expect(page.locator('app-tasks-panel .group-head').filter({ hasText: '19.04.2099' })).toContainText('/');

    const hideCompletedToggle = page.getByTestId('toggle-completed');
    await expect(hideCompletedToggle).toBeVisible();
    await hideCompletedToggle.click();
    await expect(page.locator('[data-testid^="todo-edit-"]').filter({ hasText: title })).toHaveCount(0);

    await expect(hideCompletedToggle).toBeVisible();
    await hideCompletedToggle.click();
    await expect(page.locator('[data-testid^="todo-edit-"]').filter({ hasText: title })).toBeVisible();

    const html = page.locator('html');
    const initialClass = await html.getAttribute('class');
    await page.getByTestId('theme-toggle').click();
    await expect(html).not.toHaveAttribute('class', initialClass ?? '');
});


