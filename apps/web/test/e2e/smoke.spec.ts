import { expect, test } from '@playwright/test';

test('initial route responds HTTP 200 and renders the Dr. Device application shell', async ({
  page,
}) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', (error) => {
    pageErrors.push(error);
  });

  const response = await page.goto('/');

  expect(response).not.toBeNull();
  expect(response?.status()).toBe(200);

  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
  await expect(page.getByRole('main')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Dr. Device' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  expect(pageErrors).toEqual([]);
});

test('mobile viewport opens and closes the native dialog navigation drawer', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');

  await page.getByRole('button', { name: 'Abrir menú' }).click();

  const dialog = page.getByRole('dialog', { name: 'Dr. Device' });
  await expect(dialog).toBeVisible();

  await dialog.getByRole('button', { name: 'Cerrar menú' }).click();
  await expect(dialog).toBeHidden();
});
