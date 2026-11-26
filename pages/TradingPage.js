// Page Object for the Trading Simulator page
const { expect } = require('@playwright/test');

/** Convert "Rp 50.000.000" into the number 50000000 */
function parseRupiah(text) {
  return Number(String(text).replace(/[^\d]/g, ''));
}

class TradingPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    // Header & login
    this.btnOpenLogin = page.getByTestId('btn-open-login');
    this.modalLogin = page.getByTestId('modal-login');
    this.quickAccount = (i) => page.getByTestId(`btn-quick-account-${i}`);
    this.userProfileName = page.getByTestId('user-profile-name');
    // Trading form
    this.tabBuy = page.getByTestId('tab-side-buy');
    this.tabSell = page.getByTestId('tab-side-sell');
    this.tabLimit = page.getByTestId('tab-type-limit');
    this.tabMarket = page.getByTestId('tab-type-market');
    this.inputPrice = page.getByTestId('input-order-price');
    this.inputAmount = page.getByTestId('input-order-amount');
    this.availableBalance = page.getByTestId('available-balance-text');
    this.totalCost = page.getByTestId('total-cost-text');
    this.btnSubmit = page.getByTestId('btn-submit-order');
    // Notifications & orders table
    this.toasts = page.getByTestId('toast-notification');
    this.tabOpenOrders = page.getByTestId('tab-open-orders');
    this.tabOrderHistory = page.getByTestId('tab-order-history');
    this.ordersTable = page.getByTestId('orders-table');
    this.orderRows = this.ordersTable.locator('tbody tr');
  }

  async open() {
    await this.page.goto('/');
    // The app shows "Memuat Trading Platform..." first; give it time to load
    await expect(this.btnSubmit).toBeVisible({ timeout: 30_000 });
  }

  /** Log in with the app's built-in tester account (no password typed) */
  async loginAsTester(index = 0) {
    await this.btnOpenLogin.click();
    await expect(this.modalLogin).toBeVisible();
    await this.quickAccount(index).click();
    await expect(this.modalLogin).toBeHidden();
    await expect(this.userProfileName).toContainText('Account-Testing');
  }

  /**
   * @param {{side: 'buy'|'sell', type: 'market'|'limit', amount: string, price?: string}} order
   */
  async fillOrder({ side, type, amount, price }) {
    await (side === 'buy' ? this.tabBuy : this.tabSell).click();
    await (type === 'market' ? this.tabMarket : this.tabLimit).click();
    if (type === 'limit' && price) {
      await this.inputPrice.fill(price);
    }
    await this.inputAmount.fill(amount);
  }

  async submit() {
    await this.btnSubmit.click();
  }

  async getAvailableBalance() {
    return parseRupiah(await this.availableBalance.innerText());
  }

  async getTotalCost() {
    return parseRupiah(await this.totalCost.innerText());
  }

  /** Toast containing the given text */
  toast(text) {
    return this.toasts.filter({ hasText: text });
  }
}

module.exports = { TradingPage, parseRupiah };
