import { test, expect, type Page } from '@playwright/test';

const url = process.env.APP_URL ?? 'http://127.0.0.1:5029/';
const STEP_DELAY_MS = 1200;

test.use({
  viewport: { width: 1920, height: 1080 },
  video: {
    mode: 'on',
    size: { width: 1920, height: 1080 }
  }
});

const pause = async () => {
  await new Promise((resolve) => setTimeout(resolve, STEP_DELAY_MS));
};

const addTodo = async (page: Page, title: string, notes: string, swissDate: string) => {
  await page.getByTestId('todo-title').fill(title);
  await pause();
  await page.getByTestId('todo-notes').fill(notes);
  await pause();
  await page.getByTestId('todo-day').fill(swissDate);
  await pause();
  await page.getByTestId('submit-todo').click();
  await pause();
};

test('demo recording: add, filter, clear filter, remove', async ({ page }) => {
  const firstTitle = `demo todo ${Date.now()} a`;
  const secondTitle = `demo todo ${Date.now()} b`;
  const firstDate = '22.04.2026';
  const secondDate = '23.04.2026';

  await page.goto(url);
  await expect(page).toHaveURL(url);
  await pause();

  await addTodo(page, firstTitle, 'demo flow first todo', firstDate);
  await addTodo(page, secondTitle, 'demo flow second todo', secondDate);

  const firstCard = page.locator('.todo-card').filter({ hasText: firstTitle });
  const secondCard = page.locator('.todo-card').filter({ hasText: secondTitle });

  await expect(secondCard).toBeVisible();
  await expect(firstCard).not.toBeVisible();
  await pause();

  await page.getByRole('button', { name: new RegExp(firstDate) }).first().click();
  await pause();
  await expect(firstCard).toBeVisible();
  await expect(secondCard).not.toBeVisible();
  await pause();

  await page.getByRole('button', { name: new RegExp(firstDate) }).first().click();
  await pause();
  await expect(firstCard).toBeVisible();
  await expect(secondCard).toBeVisible();
  await pause();

  await firstCard.getByRole('button', { name: 'Remove' }).click();
  await pause();
  await expect(firstCard).toHaveCount(0);
  await expect(secondCard).toBeVisible();
});