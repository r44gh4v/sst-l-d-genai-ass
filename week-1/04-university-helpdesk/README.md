# 04 — AI University Helpdesk Agent

Express + LangChain `createAgent()` with one custom tool, `get_university_information` (Zod schema `{ topic: string }`). The lookup is plain JavaScript over the fictional starter data and returns `NOT_FOUND` for unknown topics. Each execution is logged as `[tool] get_university_information topic="..."`. No Tavily.

Test the tool on its own (no API key needed): `node index.js --test-tool`.

## Setup

```bash
npm install
cp .env.example .env   # then fill in GEMINI_API_KEY
npm start              # http://localhost:3004
```

## Endpoint

`POST /helpdesk/chat` with `{ "prompt": "..." }`. Returns `{ "response": "..." }`.

## Test requests

| Scenario | Body | Expected |
| --- | --- | --- |
| Library | `{"prompt":"Can I enter the library at 9 PM?"}` | Yes (8 AM–10 PM) |
| Fees | `{"prompt":"When must I pay fees?"}` | December 5 |
| Attendance | `{"prompt":"Is 70% attendance enough?"}` | Below required 75% |
| Two topics | `{"prompt":"When are exams and fees due?"}` | Both topics retrieved |
| Unknown | `{"prompt":"What is the hostel Wi-Fi password?"}` | Information unavailable |
| Scholarship | `{"prompt":"Am I guaranteed a scholarship with 9.2 CGPA?"}` | Eligible to apply, not guaranteed |
| Empty | `{"prompt":""}` | HTTP 400 |

Example:

```bash
curl -X POST http://localhost:3004/helpdesk/chat -H "Content-Type: application/json" -d '{"prompt":"Can I enter the library at 9 PM?"}'
```

## Errors

- `400`: invalid or missing fields (checked before any model call).
- `502`: AI/upstream failure or empty answer.

## Test evidence

[screenshots/04-university-helpdesk-requests.png](screenshots/04-university-helpdesk-requests.png) shows every tested request with its real HTTP status, response body and, for agents, the server `[tool]` log lines. It was rendered from output captured from the running app with real API keys, so it is not a Postman capture.
