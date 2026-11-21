import { test, expect, type Page } from '@playwright/test';

// Langues définies dans frontend/src/i18n/config.ts, préfixe toujours présent (/fr, /ar, /en)
const LOCALES = ['fr', 'ar', 'en'] as const;
const API_URL = process.env.API_URL || 'http://localhost:8000';

// Renvoie le sélecteur de langue de la NavBar (desktop, ou mobile après ouverture du menu)
async function languageSelect(page: Page) {
  const header = page.locator('header');
  if ((await header.locator('select:visible').count()) === 0) {
    await header.locator('button:visible').first().click(); // bouton burger
  }
  return header.locator('select:visible').first();
}

test.describe('Routage des langues', () => {
  test('la racine redirige vers une langue', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/(fr|ar|en)(\/|$)/);
  });

  for (const locale of LOCALES) {
    test(`/${locale} : chargement, lang et direction`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));

      const response = await page.goto(`/${locale}`);
      expect(response?.ok()).toBeTruthy();

      const html = page.locator('html');
      await expect(html).toHaveAttribute('lang', locale);
      await expect(html).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
      await expect(page).toHaveTitle(/.+/);
      expect(errors, errors.join('\n')).toHaveLength(0);
    });

    test(`/${locale} : pas de défilement horizontal sur mobile`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`/${locale}`);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow).toBeFalsy();
    });
  }
});

test.describe('Changement de langue (NavBar)', () => {
  test('passer de FR à AR met la page en RTL', async ({ page }) => {
    await page.goto('/fr');
    const select = await languageSelect(page);
    await select.selectOption('ar');

    await expect(page).toHaveURL(/\/ar\/?$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  });

  test('le changement de langue conserve la page courante', async ({ page }) => {
    await page.goto('/fr/programs');
    const select = await languageSelect(page);
    await select.selectOption('en');

    await expect(page).toHaveURL(/\/en\/programs\/?$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});

test.describe('Robustesse et accessibilité de base', () => {
  test('les images ont un texte alternatif', async ({ page }) => {
    await page.goto('/fr');
    expect(await page.locator('img:not([alt])').count()).toBe(0);
  });

  test('une page inconnue ne renvoie pas d’erreur serveur', async ({ page }) => {
    const response = await page.goto('/fr/cette-page-nexiste-pas');
    expect(response?.status()).toBeLessThan(500);
  });
});

test.describe('Backend FastAPI', () => {
  test('l’API répond et expose son schéma OpenAPI', async ({ request }) => {
    const response = await request.get(`${API_URL}/openapi.json`);
    test.skip(response.status() === 404, 'OpenAPI désactivé sur ce backend');
    expect(response.ok()).toBeTruthy();
    const schema = await response.json();
    expect(Object.keys(schema.paths ?? {}).length).toBeGreaterThan(0);
  });
});