# Interview demo data

This branch adds a separate, idempotent dataset for showing Bağımdan without putting mock records in the normal production seed.

## Load the data

Run the schema and migrations first, then seed the demo records:

```powershell
cd backend
npm run migrate
npm run seed:demo
```

For a deployed interview environment, explicitly allow the one-time seed:

```powershell
$env:ALLOW_DEMO_SEED='true'
npm run seed:demo
```

Running the command again updates the same demo records instead of duplicating them. To remove only the demo accounts and their related records:

```powershell
npm run seed:demo:clean
```

## Demo logins

All accounts use the password `InterviewDemo2026!` unless `DEMO_ACCOUNT_PASSWORD` is set before seeding.

| Role | Email |
| --- | --- |
| Buyer | `demo.buyer@bagimdan.az` |
| Cafe buyer | `demo.cafe@bagimdan.az` |
| Verified seller | `demo.shamakhi@bagimdan.az` |
| Admin | `demo.admin@bagimdan.az` |

Additional verified farms from Quba and Lənkəran, plus one seller awaiting approval, are included for the public directory and admin workflow.

## Good chatbot prompts

- `Find organic vegetables under 10 AZN`
- `Show wholesale dairy products for my cafe`
- `Which seasonal products are available?`
- `I need fresh honey`
- `Show the newest farm products`
- `20 manata qədər orqanik bal tap`
- `Mənə topdan pendir lazımdır`

The assistant still works without Gemini by using its catalogue-aware fallback. With `GEMINI_API_KEY` configured it generates a more conversational response from the same matching catalogue records.

## Quick verification

```powershell
cd backend
npm run test:demo-data
npm run test:ai-chat-language
```
