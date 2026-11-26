const { test, expect } = require('@playwright/test');
const { TradingPage, parseRupiah } = require('../pages/TradingPage');

test.describe('Trading Simulator – basic trading flow', () => {
  /** @type {TradingPage} */
  let trading;

  test.beforeEach(async ({ page }) => {
    page.on('dialog', (dialog) => dialog.accept());
    trading = new TradingPage(page);
    await trading.open();
    await trading.loginAsTester(0);
  });

  test('AUTO-001 | Successful Market BUY: success toast, balance decreases, order history updated', async () => {
    const balanceBefore = await trading.getAvailableBalance();

    await trading.fillOrder({ side: 'buy', type: 'market', amount: '0.01' });
    const totalCost = await trading.getTotalCost();
    expect(totalCost).toBeGreaterThan(0);
    await trading.submit();

    const successToast = trading.toast('Order Berhasil Terisi');
    await expect(successToast).toBeVisible();
    await expect(successToast).toContainText('BUY 0.01 BTC');

    await expect
      .poll(async () => trading.getAvailableBalance())
      .toBeLessThan(balanceBefore);
    const balanceAfter = await trading.getAvailableBalance();
    const deducted = balanceBefore - balanceAfter;
    expect(Math.abs(deducted - totalCost) / totalCost).toBeLessThan(0.01);

    await trading.tabOrderHistory.click();
    await expect(trading.orderRows).toHaveCount(1);
    const row = trading.orderRows.first();
    await expect(row).toContainText('BTC/IDR');
    await expect(row).toContainText('MARKET');
    await expect(row).toContainText('BUY');
    await expect(row).toContainText('0.0100 BTC');
    await expect(row).toContainText('Terisi');

    await expect(trading.inputAmount).toHaveValue('');
  });

  test('AUTO-002 | Successful Market SELL after holding BTC', async () => {
    await trading.fillOrder({ side: 'buy', type: 'market', amount: '0.01' });
    await trading.submit();
    await expect(trading.toast('Order Berhasil Terisi')).toBeVisible();

    await trading.fillOrder({ side: 'sell', type: 'market', amount: '0.01' });
    await trading.submit();
    await expect(trading.toast('SELL')).toBeVisible();
    await expect(trading.toast('SELL')).toContainText('Order Berhasil Terisi');

    await trading.tabOrderHistory.click();
    await expect(trading.orderRows).toHaveCount(2);
    await expect(trading.orderRows.first()).toContainText('SELL');
  });

  test('AUTO-003 | Limit BUY appears in Open Orders and can be cancelled', async ({ page }) => {
    await trading.fillOrder({ side: 'buy', type: 'limit', price: '900000000', amount: '0.01' });
    await trading.submit();

    await expect(trading.toast('Order Terpasang')).toBeVisible();
    await expect(trading.toast('Order Terpasang')).toContainText('Order Limit BUY 0.01 BTC berhasil dibuat');

    await trading.tabOpenOrders.click();
    const openRow = page.locator('[data-testid^="open-order-row-"]');
    await expect(openRow).toHaveCount(1);
    await expect(openRow).toContainText('LIMIT');
    await expect(openRow).toContainText('Rp 900.000.000');

    await page.locator('[data-testid^="btn-cancel-order-"]').first().click();
    await expect(openRow).toHaveCount(0);
  });

  test('AUTO-004 | Negative: insufficient IDR balance', async () => {
    const balanceBefore = await trading.getAvailableBalance();

    await trading.fillOrder({ side: 'buy', type: 'market', amount: '1' });
    await trading.submit();

    const errorToast = trading.toast('Order Gagal');
    await expect(errorToast).toBeVisible();
    await expect(errorToast).toContainText('Saldo IDR tidak mencukupi');
    expect(await trading.getAvailableBalance()).toBe(balanceBefore);
  });

  const invalidAmounts = [
    { label: 'empty', amount: '', message: 'Masukkan jumlah aset yang valid' },
    { label: 'letters', amount: 'abc', message: 'Masukkan jumlah aset yang valid' },
    { label: 'below the Rp 10,000 minimum total', amount: '0.000001', message: 'Minimal total order adalah Rp 10.000' },
  ];
  for (const { label, amount, message } of invalidAmounts) {
    test(`AUTO-005 | Negative: ${label} amount is rejected`, async () => {
      await trading.fillOrder({ side: 'buy', type: 'market', amount });
      await trading.submit();
      await expect(trading.toast('Order Gagal')).toContainText(message);
      await trading.tabOrderHistory.click();
      await expect(trading.orderRows).toHaveCount(0);
    });
  }
});

test.describe('Known bugs (regression guard)', () => {
  /** @type {TradingPage} */
  let trading;

  test.beforeEach(async ({ page }) => {
    trading = new TradingPage(page);
    await trading.open();
    await trading.loginAsTester(0);
  });

  test('BUG-001 | Double-clicking BUY must not create 2 orders', async () => {
    test.fail(true, 'BUG-001: submit button is not disabled, a double-click creates 2 identical orders');

    await trading.fillOrder({ side: 'buy', type: 'market', amount: '0.0001' });

    await trading.btnSubmit.evaluate((btn) => {
      btn.click();
      btn.click();
    });

    await trading.tabOrderHistory.click();
    await expect(trading.orderRows.first()).toBeVisible();
    await trading.page.waitForTimeout(1_000); // let any second order land
    expect(await trading.orderRows.count()).toBe(1);
  });

  test('BUG-002 | Amount 0.001 BTC must be calculated as 0.001, not 1 BTC', async ({ page }) => {
    test.fail(true, 'BUG-002: input "0.001" is parsed as 1 (dot treated as thousand separator)');

    const lastPrice = parseRupiah(await page.getByTestId('ticker-last-price').innerText());
    await trading.fillOrder({ side: 'buy', type: 'market', amount: '0.001' });
    const totalCost = await trading.getTotalCost();

    expect(totalCost).toBeLessThan(lastPrice * 0.002);
  });
});
