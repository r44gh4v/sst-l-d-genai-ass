# 05 — AI Smart Expense Assistant

Express + LangChain `createAgent()` with four custom Zod tools, plus the optional bonus `add_expense` tool. All arithmetic runs in JavaScript, never in the LLM:

| Tool | Input | Output |
| --- | --- | --- |
| get_total_expenses | `{}` | total |
| get_category_expenses | `{ category }` | category total or not found |
| get_expense_breakdown | `{}` | totals per category, highest first |
| get_budget_status | `{ proposedAmount? }` | budget, spent, remaining (+ whether a proposed spend fits / exceeds by how much) |
| add_expense (bonus) | `{ category, amount }` | adds an expense (amount must be > 0). **Only runs if the request carries `authorizeWrites: true`**; otherwise returns `NOT_AUTHORIZED` and nothing is saved |

Each tool execution is logged as `[tool] name {args}`. Test the tools on their own (no API key needed): `node index.js --test-tools`.

## Setup

```bash
npm install
cp .env.example .env   # then fill in GEMINI_API_KEY
npm start              # http://localhost:3005
```

## Endpoint

`POST /expenses/chat` with `{ "prompt": "..." }`. Returns `{ "response": "..." }`.

Bonus: add `"authorizeWrites": true` to explicitly authorize `add_expense` for that request (must be a boolean, default `false`). The check lives in application code, so the model cannot grant itself permission. Added expenses are kept in memory only and **reset when the server restarts**.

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
| Bonus: invalid flag | `{"prompt":"Add 100 food","authorizeWrites":"yes"}` | HTTP 400 |
| Bonus: add without authorization | `{"prompt":"Please add an expense of INR 500 in food."}` | Nothing saved; asks for authorization |
| Bonus: add with authorization | `{"prompt":"Please add an expense of INR 500 in food.","authorizeWrites":true}` | Added; resets on restart |
| Bonus: total afterwards | `{"prompt":"How much have I spent now?"}` | INR 14,000 |

Example:

```bash
curl -X POST http://localhost:3005/expenses/chat -H "Content-Type: application/json" -d '{"prompt":"How much have I spent?"}'
```

## Errors

- `400`: invalid or missing fields (checked before any model call).
- `502`: AI/upstream failure or empty answer.

## Test evidence

[screenshots/05-expense-assistant-requests.png](screenshots/05-expense-assistant-requests.png) shows every tested request with its real HTTP status, response body and, for agents, the server `[tool]` log lines. It was rendered from output captured from the running app with real API keys, so it is not a Postman capture.
