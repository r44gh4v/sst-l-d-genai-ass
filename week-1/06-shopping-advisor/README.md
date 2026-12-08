# 06 — AI Shopping Advisor and Market Comparison Agent

Express + LangChain `createAgent()` with three custom Zod tools (`search_product`, `filter_products`, `check_stock`), a bonus `calculate_bundle` tool and `TavilySearch`. Filtering runs in JavaScript: `maxPrice` is inclusive, RAM is parsed from strings like "16GB", and products with no RAM field never match a RAM filter. Results always include stock, and the agent must not recommend out-of-stock items as purchasable. Tavily is used only for external price or market questions. Every tool call is logged as `[tool] name {args}`.

Test the custom tools on their own (no API key needed): `node index.js --test-tools`.

## Setup

```bash
npm install
cp .env.example .env   # then fill in GEMINI_API_KEY and TAVILY_API_KEY
npm start              # http://localhost:3006
```

## Endpoint

`POST /shopping/chat` with `{ "prompt": "..." }`. Returns `{ "response": "..." }`.

## Test requests

| Scenario | Body | Expected |
| --- | --- | --- |
| Price | `{"prompt":"Price of MacBook Air?"}` | INR 90,000 (internal) |
| Budget filter | `{"prompt":"Laptops under or equal to INR 60,000?"}` | Lenovo, ASUS, Dell (out of stock) |
| Stock | `{"prompt":"Is Dell Inspiron available?"}` | Out of stock |
| Recommend | `{"prompt":"Recommend an available 16GB laptop within INR 60,000"}` | ASUS Vivobook |
| Compare online | `{"prompt":"Compare ASUS Vivobook with online prices"}` | Internal + Tavily, model uncertainty disclosed |
| Bundle | `{"prompt":"Laptop and accessories within INR 60,000"}` | Multiple lookups, budget-aware |
| General | `{"prompt":"What is an operating system?"}` | Direct answer, no tools |
| Empty | `{"prompt":""}` | HTTP 400 |

Example:

```bash
curl -X POST http://localhost:3006/shopping/chat -H "Content-Type: application/json" -d '{"prompt":"Price of MacBook Air?"}'
```

## Errors

- `400`: invalid or missing fields (checked before any model call).
- `502`: AI/upstream failure or empty answer.

## Test evidence

[screenshots/06-shopping-advisor-requests.png](screenshots/06-shopping-advisor-requests.png) shows every tested request with its real HTTP status, response body and, for agents, the server `[tool]` log lines. It was rendered from output captured from the running app with real API keys, so it is not a Postman capture.
