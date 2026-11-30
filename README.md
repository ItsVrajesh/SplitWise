# Orbit Split

A shared expense app for React Native, Expo Router, and Supabase. Friends use separate accounts, join a group with an invite code, and see the same ledger. The interface and icon are original to Orbit Split.

The app connects to the Orbit Split project by default. Set `EXPO_PUBLIC_LOCAL_PREVIEW=true` to open the **local preview** with a sample group. You can add manual friends, expenses, groups, and payments. Preview data stays on that phone; invite codes do not sync between phones. Remove the preview override to return to the shared account.

## What works

- Email account creation and sign-in
- Groups with a fixed currency and shareable invite code
- Expense entry with one payer and selected participants
- Equal, exact amount, percentage, and weighted share splits
- Balances, simplified suggested payments, and recorded settlements
- Entry correction by the person who created it, with voided records retained for audit
- Overview with balances per currency, a filterable activity journal, and spending by category
- Postcard Midnight balance covers, paper surfaces, reduced-motion-aware transitions and native press feedback
- Row level security for group data and atomic database functions for writes

Money is stored as integer cents. Remainders are assigned using the largest remainder method, with user ID as the deterministic tie breaker. A group's ledger must sum to zero. Payments are records of money already sent; this app does not transfer funds.

## Connect a different Supabase project

1. Create a [Supabase project](https://supabase.com/dashboard).
2. Use the Supabase CLI in the repository root (`supabase link --project-ref YOUR_PROJECT_REF` followed by `supabase db push --remote`), or open the SQL Editor and run [supabase/migrations/20261126000100_shared_ledger.sql](supabase/migrations/20261126000100_shared_ledger.sql). This creates tables, access policies, and write functions.
3. Copy `.env.example` to `.env`. Fill in your project URL and **publishable** key from the Supabase project Connect panel. Never put a service role or secret key in the app.
4. In Supabase Authentication settings, configure an SMTP provider for email signups for friends. If email confirmation is on, each friend must confirm before signing in.
5. Run:

   ```powershell
   npm install
   npm run start
   ```

6. Open the QR code in Expo Go on a phone, create an account, and make a group. A friend signs up with a different account and enters the group's invite code. Open apps refresh on return and every 15 seconds while active.

The `.env` file is ignored by Git. The local preview and shared cloud mode use separate data; preview entries are not uploaded automatically.

## Share an installable Android app

The built-in public project configuration is shared by Expo Go, web, and Android builds. For a different backend, override both public environment variables in EAS. Build an APK with:

```powershell
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

The `preview` profile produces an APK for direct installation. Share the build URL with your friends. They each create their own account and join the same group. iPhone distribution requires Apple's device registration and signing process.

For development, Expo Go can open the project via the QR code while the development server is running. See [Expo's device guide](https://docs.expo.dev/get-started/start-developing/) and [APK guide](https://docs.expo.dev/build-reference/apk/).

## Commands

```powershell
npm test
npx tsc --noEmit
npx expo lint
```

## Design and limits

The [research notes](docs/research.md) distinguish Splitwise's published features from Orbit Split's own design. The [design notes](docs/design.md) map the supplied screenshot and Cult UI patterns to native components. Theme colors are in [src/theme.ts](src/theme.ts). This version supports one payer per expense, four common currencies, foreground sync, and online use. It has no receipt scanning, recurring bills, exchange rate conversion, notifications, payment integration, or offline write queue. Cross currency totals are intentionally kept separate; Overview and Spending include a currency selector when needed.

The migration was deployed to Orbit Split in Mumbai and exercised on PostgreSQL locally with simulated authenticated accounts. The checks covered group creation and joining, an uneven expense, payments, creator-only corrections, and isolation from an unrelated account. Two separate browser sessions also signed in to the hosted project, created and joined a group, split an expense, recorded a settlement, and observed each other's changes. The temporary group and test users were removed. Friends' signup confirmation emails require a custom SMTP sender in Supabase.
