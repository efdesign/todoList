import { test, expect } from '@playwright/test';

const url = "http://127.0.0.1:4200";

test('has title', async ({ page }) => {
  await page.goto(url);

  // Expect a title "to contain" a substring.
  await expect(page).toHaveURL(url);
});

test('grid', async ({ page }) => {
  await page.goto(url);
  await expect(page.getByTestId("grid")).toHaveClass("grid");
})

// test('get started link', async ({ page }) => {
//   await page.goto(url);

//   // Click the get started link.
//   await page.getByRole('link', { name: 'Get started' }).click();

//   // Expects page to have a heading with the name of Installation.
//   await expect(page.getByRole('heading', { name: 'Installation' })).toBeVisible();
// });

test('add todo', async ({ page }) => {
  const todoHeader = `test add todo ${Date.now()}`;
  await page.goto('http://localhost:4200/');
  await page.getByTestId('todo-title').fill(todoHeader);
  await page.getByTestId('todo-notes').fill('this is the notes for the test add todo');
  await page.getByTestId('todo-day').fill('19.04.2026');
  await page.getByTestId('submit-todo').click();

  const card = page.locator('.todo-card').filter({ hasText: todoHeader });
  await expect(card).toBeVisible();
  await expect(card).toContainText(todoHeader);

});