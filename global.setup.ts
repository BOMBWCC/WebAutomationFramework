import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium, type FullConfig, type Page } from '@playwright/test';
import { env } from './config/env';
import { AdminLoginPage } from './pages/admin/admin-login.page';
import { MallLoginPage } from './pages/mall/mall-login.page';

const isHeaded = process.env.PW_HEADED === '1';
const useChromeChannel = process.env.PW_CHROME === '1';

async function ensureAuthDir(): Promise<void> {
  await fs.mkdir(path.resolve('auth'), { recursive: true });
  await fs.writeFile(path.resolve('auth/.gitkeep'), '', { flag: 'a' });
}


async function loginMall(page: Page): Promise<void> {
  const loginPage = new MallLoginPage(page);
  await loginPage.goto();

  if (await loginPage.hasCaptcha()) {
    await loginPage.fillCredentials(env.mallUser.username, env.mallUser.password);
    await loginPage.focusCaptcha();

    if (!isHeaded) {
      throw new Error(
        '前台登录页需要验证码，当前无法在无头模式自动完成。请改用 `npm run auth:chrome` 手动输入验证码后完成登录。',
      );
    }

    console.log('前台登录页检测到验证码，已自动填入账号密码。请在打开的 Chrome 中手动输入验证码并完成登录。');
    await page.waitForURL(/(index|home|mall|\/$)/, { timeout: 180_000 });
  } else {
    await loginPage.login(env.mallUser.username, env.mallUser.password);
  }

  await loginPage.expectLoginSuccess();
  await page.context().storageState({ path: path.resolve('auth/mall-user.storageState.json') });
}

async function loginAdmin(page: Page): Promise<void> {
  const loginPage = new AdminLoginPage(page);
  await loginPage.goto(env.adminBaseUrl);

  if (await loginPage.hasCaptcha()) {
    await loginPage.fillCredentials(env.admin.username, env.admin.password);
    await loginPage.focusCaptcha();

    if (!isHeaded) {
      throw new Error(
        '后台登录页需要验证码，当前无法在无头模式自动完成。请改用 `npm run auth:chrome` 手动输入验证码后完成登录。',
      );
    }

    console.log('后台登录页检测到验证码，已自动填入账号密码。请在打开的 Chrome 中手动输入验证码并完成登录。');
    await page.waitForURL(/\/admin(\/index)?/, { timeout: 180_000 });
  } else {
    await loginPage.login(env.admin.username, env.admin.password);
  }

  await loginPage.expectLoginSuccess();
  await page.context().storageState({ path: path.resolve('auth/admin.storageState.json') });
}

async function globalSetup(_config: FullConfig): Promise<void> {
  await ensureAuthDir();

  const browser = await chromium.launch({
    channel: useChromeChannel ? 'chrome' : undefined,
    headless: !isHeaded,
  });

  try {
    const mallContext = await browser.newContext();
    const mallPage = await mallContext.newPage();
    await loginMall(mallPage);
    await mallContext.close();

    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await loginAdmin(adminPage);
    await adminContext.close();
  } finally {
    await browser.close();
  }
}

export default globalSetup;

// 支持直接执行: tsx global.setup.ts
const isDirectRun =
  typeof require !== 'undefined' && require.main === module;

if (isDirectRun) {
  globalSetup({} as FullConfig).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
