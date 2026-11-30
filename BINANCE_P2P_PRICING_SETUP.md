# Binance P2P pricing setup

1. Run `supabase/migrations/011_binance_p2p_pricing.sql` in Supabase SQL Editor.
2. Deploy the Edge Function `update-binance-p2p` from `supabase/functions/update-binance-p2p/index.ts`.
3. The function uses Supabase's built-in `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` secrets. Do not add Binance keys: this public P2P quote endpoint does not require them.
4. In the admin pricing tab, set each package's supplier cost in USDT and enable automatic pricing only for that package.
5. Keep global pricing disabled until you have reviewed the first returned rate and the calculated prices. The default margin is 10%.
6. Use the admin refresh action to fetch a fresh USDT/EGP P2P BUY quote. A >20% jump is blocked for manual review. If Binance fails, existing prices remain unchanged.

The public quote endpoint used is Binance MGS C2C:
`https://www.binance.com/bapi/c2c/v1/public/c2c/agent/quote-price?fiat=EGP&asset=USDT&tradeType=BUY`

Automatic periodic execution is not enabled by this commit. After validating manual refresh, configure Supabase Cron to invoke the Edge Function on a schedule using a protected service-role credential. Never expose that credential in the browser.
