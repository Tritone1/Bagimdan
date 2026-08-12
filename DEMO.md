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
- `Something naturally sweet for breakfast`
- `20 manata qədər orqanik bal tap`
- `Mənə topdan pendir lazımdır`

The assistant still works without Gemini by using its catalogue-aware fallback. With `GEMINI_API_KEY` configured it generates a more conversational response from the same matching catalogue records.

## Semantic RAG index

The assistant uses fast SQL keyword/category filters first. If literal search finds
nothing, it embeds the query with `gemini-embedding-001`, compares it with stored
catalogue vectors using cosine similarity, and gives only the retrieved real
listings to the chat model. Embeddings are stored in PostgreSQL as JSON arrays,
so the demo does not depend on a separate vector database or pgvector extension.

Index new or changed published products manually when needed:

```powershell
cd backend
npm run embeddings:index
```

The chat endpoint also refreshes stale catalogue vectors lazily by comparing a
content hash, so semantic search remains available after listing edits.

## Quick verification

```powershell
cd backend
npm run test:demo-data
npm run test:ai-chat-language
npm run test:rag
```
