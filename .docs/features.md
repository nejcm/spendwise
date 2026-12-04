# Features

Routes are the files under `src/app`; `src/app/(app)` holds the signed-in screens.

## Feature Modules

### Core Finance

- `home`: dashboard summary, overview cards, and spending/trend charts
- `accounts`: account CRUD, account balances, and user-defined ordering across account lists
- `categories`: category CRUD, ordering, picker/grid UI
- `transactions`: list, detail, form, summaries, filters, and balance updates

### Planning And Tracking

- `stats`: Insights screen tabs, global budget and BudgetSheet
- `insights`: deeper trend and monthly analytics
- `recommendations`: derived spending/cashflow suggestions and anomaly hints
- `scheduled-transactions`: recurring rules, due-date tracking, and processing

### Utility Flows

- `imports-export`: CSV parsing, mapping, preview, import/export, and JSON backup/restore
- `currencies`: rate fetching/storage and currency helpers
- `formatting`: number/date/currency display preferences
- `notifications`: permissions, reminders, budget alerts, upcoming bill checks
- `security`: app lock and lock screen behavior

### Settings And Setup

- `settings`: settings landing UI and setting-specific sections
- `profile`: profile settings
- `languages`: locale support types/helpers
- `onboarding`: first-run setup flow

### Optional / Starter-Carried Areas

- `ai`: AI chat and provider settings using client-side provider calls. Exports a single `useChat` hook from `index.ts`; internals (context assembly, provider adapters, streaming, message persistence) are private.

## Contributor Notes

- Add new route entry points under `src/app`
- Keep route files thin and put feature logic in `src/features/[feature]`
- Prefer extending an existing feature module before creating a new cross-cutting folder
- Use `/transactions` for seeded list drill-downs instead of creating duplicate transaction list routes
