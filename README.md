# Trading Simulator – UI Automation (Playwright)

UI automation tests for **https://trading-simulator-qa-test.netlify.app** (Part 2 – QA Pre-Test).

## Coverage

| ID | Scenario | Assertions |
|---|---|---|
| AUTO-001 | Log in with tester account → Market BUY 0.01 BTC | "Order Berhasil Terisi" (Order Filled) toast, IDR balance decreases by the total cost, Order History has 1 new row (MARKET, BUY, 0.0100 BTC, Terisi/Filled) |
| AUTO-002 | Market BUY then Market SELL | SELL success toast, Order History has 2 rows |
| AUTO-003 | Limit BUY below market price → cancel | "Order Terpasang" (Order Placed) toast, order listed in Open Orders, removed after cancelling |
| AUTO-004 | Negative: BUY 1 BTC with insufficient balance | "Order Gagal – Saldo IDR tidak mencukupi" (insufficient IDR balance) toast, balance unchanged |
| AUTO-005 | Negative: empty / letters / below-minimum amount | Matching error toast, no order in history |
| BUG-001 | Two back-to-back clicks on the BUY button (faster than the UI re-renders) | Marked `test.fail()` – currently creates 2 orders (bug) |
| BUG-002 | Amount `0.001` | Marked `test.fail()` – currently calculated as 1 BTC (bug) |

The `BUG-xxx` tests use `test.fail()`: they are **expected to fail** while the bug exists, so the report stays green. Once a bug is fixed, Playwright reports an "unexpected pass", signalling that the `test.fail()` annotation should be removed.

## Structure

```
├── pages/TradingPage.js     # Page Object (data-testid locators + helpers)
├── tests/trading.spec.js    # Test cases
├── playwright.config.js
└── package.json
```

## How to run

Requirement: Node.js 18+.

```bash
npm install
npx playwright install chromium
npm test                # headless
npm run test:headed     # watch the browser while tests run
npm run report          # open the HTML report
```

## Technical notes

- Locators use the app's `data-testid` attributes (`testIdAttribute: 'data-testid'`).
- Login uses the built-in tester account button (`btn-quick-account-0`), so no credentials are stored in the code.
- The app keeps its data in `localStorage`. Playwright creates a new browser context for every test, so each test starts from the initial balance (Rp 50,000,000) and an empty history.
- The BTC price moves live, so the balance check uses a 1% tolerance.
- Tests run one at a time (`workers: 1`): the page has a live chart and order book, and running several browsers in parallel can crash the page on slower machines.
- Toast texts are asserted in Indonesian because that is the app's UI language.
