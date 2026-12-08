# 05 — AI Smart Expense Assistant

Express + LangChain `createAgent()` with four custom Zod tools. All arithmetic runs in JavaScript, never in the LLM:

| Tool | Input | Output |
| --- | --- | --- |
| get_total_expenses | `{}` | total |
| get_category_expenses | `{ category }` | category total or not found |
| get_expense_breakdown | `{}` | totals per category, highest first |
| get_budget_status | `{ proposedAmount? }` | budget, spent, remaining (+ whether a proposed spend fits / exceeds by how much) |

Each tool execution is logged as `[tool] name {args}`. Test the tools on their own (no API key needed): `node index.js --test-tools`.

## Setup

```bash
npm install
cp .env.example .env   # then fill in GEMINI_API_KEY
npm start              # http://localhost:3005
```

## Endpoint

`POST /expenses/chat` with `{ "prompt": "..." }`. Returns `{ "response": "..." }`.

## Test requests

| Scenario | Body | Expected |
| --- | --- | --- |
| Total | `{"prompt":"How much have I spent?"}` | INR 13,500 |
| Food | `{"prompt":"How much did I spend on food?"}` | INR 2,200 |
| Highest | `{"prompt":"Which category is highest?"}` | Shopping |
| Remaining | `{"prompt":"How much budget remains?"}` | INR 6,500 |
| Proposed spend | `{"prompt":"Can I spend another INR 8,000?"}` | Exceeds by INR 1,500 |
| Suggestions | `{"prompt":"How can I reduce expenses?"}` | Grounded in breakdown |
| Unknown category | `{"prompt":"How much did I spend on rent?"}` | No recorded category |
| Combined | `{"prompt":"Where am I spending the most money and how much budget is left?"}` | Shopping INR 5,500; INR 6,500 left |

Example:

```bash
curl -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" -d '{"prompt":"How much have I spent?"}'
```

## Errors

- `400`: invalid or missing fields (checked before any model call).
- `502`: AI/upstream failure or empty answer.

## Test evidence

[screenshots/05-expense-assistant-requests.png](screenshots/05-expense-assistant-requests.png) shows every tested request with its real HTTP status, response body and, for agents, the server `[tool]` log lines. It was rendered from output captured from the running app with real API keys, so it is not a Postman capture.
