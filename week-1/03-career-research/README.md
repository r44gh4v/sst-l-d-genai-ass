# 03 — AI Career Research Assistant

Express + LangChain `createAgent()` with `ChatGoogle` and `TavilySearch`. The agent must search before making market claims, then compare the results with the student profile and cite only URLs it actually retrieved. Tool calls are logged to the terminal as `[tool] tavily_search {...}`.

## Setup

```bash
npm install
cp .env.example .env   # then fill in GEMINI_API_KEY and TAVILY_API_KEY
npm start              # http://localhost:3003
```

## Endpoint

`POST /career/analyze` with `{ targetRole, currentSkills, experienceLevel, location }`. `currentSkills` is an array of strings (may be empty). Bonus: optional `weeksAvailable` (integer 1–52, default 4) adapts the roadmap length. Returns `{ "response": "..." }` with market requirements, strengths, gaps, roadmap, projects and sources.

To simulate a search failure, set an invalid `TAVILY_API_KEY`. You'll get a 502, or a response that says the evidence is missing.

## Test requests

| Scenario | Body | Expected |
| --- | --- | --- |
| Backend / Node | `{"targetRole":"Backend Developer","currentSkills":["JavaScript","Node.js","Express","MongoDB"],"experienceLevel":"Fresher","location":"India"}` | Backend roadmap |
| Frontend / React | `{"targetRole":"Frontend Developer","currentSkills":["HTML","CSS","React"],"experienceLevel":"Fresher","location":"India"}` | Frontend roadmap |
| AI Engineer, no AI skills | `{"targetRole":"AI Engineer","currentSkills":[],"experienceLevel":"Fresher","location":"India"}` | Beginner plan |
| Other location | `{"targetRole":"Backend Developer","currentSkills":["Java"],"experienceLevel":"Junior","location":"Berlin, Germany"}` | Location-relevant research |
| Missing role | `{"currentSkills":[],"experienceLevel":"Fresher","location":"India"}` | HTTP 400 |
| Bonus: 8 weeks | `{"targetRole":"Data Engineer","currentSkills":["Python","SQL"],"experienceLevel":"Fresher","location":"India","weeksAvailable":8}` | 8-week roadmap |

Example:

```bash
curl -X POST http://localhost:3003/career/analyze -H "Content-Type: application/json" -d '{"targetRole":"Backend Developer","currentSkills":["JavaScript","Node.js","Express","MongoDB"],"experienceLevel":"Fresher","location":"India"}'
```

## Errors

- `400`: invalid or missing fields (checked before any model call).
- `502`: AI/upstream failure or empty answer.

## Test evidence

[screenshots/03-career-research-requests.png](screenshots/03-career-research-requests.png) shows every tested request with its real HTTP status, response body and, for agents, the server `[tool]` log lines. It was rendered from output captured from the running app with real API keys, so it is not a Postman capture.
