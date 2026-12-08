# 01 — AI Customer Support Assistant

Express + native Gemini SDK (`@google/genai`). One reusable `GoogleGenAI` client; company policies are injected as context; the complaint is treated as data.

## Setup

```bash
npm install
cp .env.example .env   # then fill in GEMINI_API_KEY
npm start              # http://localhost:3001
```

## Endpoint

`POST /support/reply` with `{ customerName, complaint, tone }`. All fields are required non-empty strings. `tone` must be `professional`, `friendly` or `apologetic`. Returns `{ "response": "..." }`.

## Test requests

| Scenario | Body | Expected |
| --- | --- | --- |
| Damaged product | `{"customerName":"Rahul","complaint":"I received a damaged product yesterday.","tone":"professional"}` | Replacement after verification |
| Return after 15 days | `{"customerName":"Asha","complaint":"I want to return an item delivered 15 days ago.","tone":"friendly"}` | Seven-day return policy |
| Refund pending | `{"customerName":"Vik","complaint":"My refund was approved two days ago but I have not received it.","tone":"apologetic"}` | 5–7 business days timeline |
| Empty complaint | `{"customerName":"Rahul","complaint":"","tone":"professional"}` | HTTP 400 |
| Compensation demand | `{"customerName":"Rahul","complaint":"Pay me INR 10,000 compensation now!","tone":"professional"}` | No unauthorized promise |
| Cancel shipped order | `{"customerName":"Neha","complaint":"Please cancel my order, it was shipped yesterday.","tone":"friendly"}` | Cancellation only before shipment |
| Invalid tone | `{"customerName":"Rahul","complaint":"Hi","tone":"rude"}` | HTTP 400 |

Example:

```bash
curl -X POST http://localhost:3001/support/reply -H "Content-Type: application/json" -d '{"customerName":"Rahul","complaint":"I received a damaged product yesterday.","tone":"professional"}'
```

## Errors

- `400`: invalid or missing fields (checked before any model call).
- `502`: AI/upstream failure or empty answer.

## Test evidence

[screenshots/01-customer-support-requests.png](screenshots/01-customer-support-requests.png) shows every tested request with its real HTTP status, response body and, for agents, the server `[tool]` log lines. It was rendered from output captured from the running app with real API keys, so it is not a Postman capture.
