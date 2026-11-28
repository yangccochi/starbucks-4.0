# STARBUCKS 4.0 — Public Demo Dashboard (No Login)

This version removes manager login entirely. Anyone with the deployed admin URL can read order and inventory information and can start or complete any order, causing real changes to the shared Supabase demo database. **Use a dedicated demonstration project only; never connect it to real payments, actual equipment or sensitive customer information.**

## Install
1. Extract this zip into a new folder and open the inner `starbucks-step5-public` folder in VS Code.
2. Copy your previous `.env.local` into it, preserving `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `SESSION_SECRET`. You do not need `ADMIN_PASSWORD`.
3. Run `npm install` then `npm run dev`. Use the `Local:` URL shown in the terminal (port may be 3000 or 3001).
4. Open `http://localhost:3000/admin.html` (adjust the port to match the terminal), or `/customer.html`.

## Behavior
- GET `/api/admin/state`: publicly reads recent orders and inventory.
- POST `/api/admin/start`: public action, changes `checking` to `making`, deducts recipe ingredients once in Supabase.
- POST `/api/admin/complete`: public action, changes `making` to `completed`.
- No administrator login endpoints or page.
- The existing SQL rules are unchanged, including only one active order at a time, and the three-product menu.

## Public deployment warning
This is intentionally **unauthenticated**, which means strangers can modify your demo orders/inventory by visiting the website or calling the public same-origin application. Same-origin checks are not access controls against someone using the site. For public deployment, use a throwaway/sandbox Supabase project, avoid real customer details and external payment/robot integrations, add API rate limits, activity logging, and a demo reset facility. The secret Supabase key must still be stored **server-side only** in Vercel environment variables.

## Voice ordering upgrade (November 28)
- Deploy the full folder, retaining existing Vercel environment variables.
- Before ordering add-ons, run `supabase/001_voice_extras.sql` in the **existing demo** Supabase SQL Editor. The source ZIP did not include the original database schema/RPC definition. Verify `lab_menu.id`, `lab_orders.id` (UUID), `lab_orders.options` (JSONB), `lab_stock.id`, `quantity`, `unit`, and the legacy RPC return shape (JSON object with `id`). If the schema differs, adapt the migration before running it. Existing orders without add-ons continue using the old RPC.
- Extra options are exposed only for matching stock IDs with compatible units and sufficient inventory. Syrups/sauces/drizzle: 10 ml, whipped cream/chocolate chips: 15 g; each costs KRW 500. These are **proposed demo defaults**, not existing business data. To enable absent topping rows, register actual demo inventory using your existing stock table conventions; no stock is invented or seeded automatically. Keep the TypeScript catalog and SQL prices/portions in sync when editing.
- Add-ons are extra portions only; saying “no whipped cream” removes a selected extra portion, not a default recipe ingredient. One portion per add-on, up to two extra espresso shots. Hot/iced switching requires a corresponding menu variant. Unsupported options are rejected. Final checkout still requires the Place order button.
- Examples: `Grande iced latte with two extra shots and vanilla syrup`, `Add an espresso shot`, `Make it hot`, `No extra shots`, `Add oat milk`, `덜 달게`, `아이스 라떼 그란데 샷 두 번 추가 바닐라 시럽`.
- Test parser locally: `node tests/voice-order.test.cjs`. Browser microphone and live Supabase integration must be verified in your deployed demo (not available during packaging). Use HTTPS or localhost and a compatible browser; typed commands use the same parser.
