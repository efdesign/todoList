import { test, expect, type Page } from '@playwright/test';

const url = process.env.APP_URL ?? 'http://127.0.0.1:5029/';
const STEP_DELAY_MS = 1000;

test.use({
  video: 'on'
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

test('record add/filter/remove todo flow', async ({ page }) => {
  const firstTitle = `video todo ${Date.now()} a`;
  const secondTitle = `video todo ${Date.now()} b`;
  const firstDate = '22.04.2026';
  const secondDate = '23.04.2026';

  await page.goto(url);
  await expect(page).toHaveURL(url);
  await pause();

  await addTodo(page, firstTitle, 'first todo created from video flow', firstDate);
  await addTodo(page, secondTitle, 'second todo with different date', secondDate);

  const firstCard = page.locator('.todo-card').filter({ hasText: firstTitle });
  const secondCard = page.locator('.todo-card').filter({ hasText: secondTitle });
  await expect(secondCard).toBeVisible();
  await expect(firstCard).not.toBeVisible();

  // Filter by date: switch to all tasks, then choose the first date from the day list.
  await page.getByRole('button', { name: new RegExp(firstDate) }).first().click();
  await pause();
  await expect(firstCard).toBeVisible();
  await expect(secondCard).not.toBeVisible();

  // Remove filter: click the active day again.
  await page.getByRole('button', { name: new RegExp(firstDate) }).first().click();
  await pause();
  await expect(firstCard).toBeVisible();
  await expect(secondCard).toBeVisible();

  // Remove one todo.
  const removeFirstButton = firstCard.getByRole('button', { name: 'Remove' });
  await removeFirstButton.click();
  await pause();
  await expect(firstCard).toHaveCount(0);
});