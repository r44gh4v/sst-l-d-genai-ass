import "dotenv/config";
import express from "express";
import { ChatGoogle } from "@langchain/google";
import { createAgent, tool } from "langchain";
import { z } from "zod";

// Starter data: INR, one simulated month.
const expenses = [
  { id: 1, category: "food", amount: 450 },
  { id: 2, category: "travel", amount: 1200 },
  { id: 3, category: "shopping", amount: 2500 },
  { id: 4, category: "food", amount: 800 },
  { id: 5, category: "entertainment", amount: 1500 },
  { id: 6, category: "travel", amount: 600 },
  { id: 7, category: "food", amount: 950 },
  { id: 8, category: "shopping", amount: 3000 },
  { id: 9, category: "utilities", amount: 1800 },
  { id: 10, category: "entertainment", amount: 700 },
];
const monthlyBudget = 20000;

// Deterministic business logic (no LLM arithmetic).
const getTotal = () => expenses.reduce((sum, e) => sum + e.amount, 0);

function getCategory(category) {
  const key = category.trim().toLowerCase();
  const items = expenses.filter((e) => e.category === key);
  if (!items.length) return { category: key, found: false, message: `No expenses recorded for category "${key}".` };
  return { category: key, found: true, total: items.reduce((sum, e) => sum + e.amount, 0), currency: "INR" };
}

function getBreakdown() {
  const totals = {};
  for (const e of expenses) totals[e.category] = (totals[e.category] ?? 0) + e.amount;
  const breakdown = Object.entries(totals)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
  return { currency: "INR", breakdown, highest: breakdown[0]?.category ?? null };
}

function getBudgetStatus(proposedAmount) {
  const total = getTotal();
  const status = { currency: "INR", budget: monthlyBudget, totalSpent: total, remaining: monthlyBudget - total };
  if (proposedAmount !== undefined) {
    const after = status.remaining - proposedAmount;
    status.proposedAmount = proposedAmount;
    status.remainingAfterProposed = after;
    status.proposedFitsBudget = after >= 0;
    if (after < 0) status.exceedsBudgetBy = -after;
  }
  return status;
}

const logged = (name, fn) => (args) => {
  console.log(`[tool] ${name}`, JSON.stringify(args));
  return JSON.stringify(fn(args));
};

const tools = [
  tool(logged("get_total_expenses", () => ({ currency: "INR", total: getTotal() })), {
    name: "get_total_expenses",
    description: "Get the total amount spent this month across all categories.",
    schema: z.object({}),
  }),
  tool(logged("get_category_expenses", ({ category }) => getCategory(category)), {
    name: "get_category_expenses",
    description: "Get the total spent in one category (e.g. food, travel, shopping, entertainment, utilities).",
    schema: z.object({ category: z.string().min(1).describe("Expense category name, e.g. food") }),
  }),
  tool(logged("get_expense_breakdown", () => getBreakdown()), {
    name: "get_expense_breakdown",
    description: "Get spending grouped by category, sorted highest first. Use for 'highest category' or saving suggestions.",
    schema: z.object({}),
  }),
  tool(logged("get_budget_status", ({ proposedAmount }) => getBudgetStatus(proposedAmount)), {
    name: "get_budget_status",
    description:
      "Get monthly budget, total spent and remaining balance. Pass proposedAmount to check whether a new purchase fits and by how much it would exceed the budget.",
    schema: z.object({
      proposedAmount: z.number().positive().optional().describe("Optional proposed new expense in INR"),
    }),
  }),
];

if (process.argv.includes("--test-tools")) {
  for (const [t, args] of [[0, {}], [1, { category: "Food" }], [1, { category: "rent" }], [2, {}], [3, {}], [3, { proposedAmount: 8000 }]]) {
    console.log(await tools[t].invoke(args));
  }
  process.exit(0);
}

const { GEMINI_API_KEY, GEMINI_MODEL = "gemini-3.5-flash-lite", PORT = 3005 } = process.env;
if (!GEMINI_API_KEY) {
  console.error("GEMINI_API_KEY is missing. Copy .env.example to .env and set it.");
  process.exit(1);
}

const agent = createAgent({
  model: new ChatGoogle({ model: GEMINI_MODEL, apiKey: GEMINI_API_KEY }),
  tools,
  systemPrompt: `You are a personal expense assistant. All amounts are INR for one month.
- Every number you state MUST come from a tool result. Never calculate totals yourself.
- Use several tools when a question needs several facts.
- For "can I spend X?" call get_budget_status with proposedAmount.
- If a category is not found, say there is no recorded spending in that category.
- Budgeting suggestions must be based on the actual breakdown; label them as suggestions.
- Format amounts like "INR 13,500". Be concise.`,
});

const app = express();
app.use(express.json());

app.post("/expenses/chat", async (req, res) => {
  const { prompt } = req.body ?? {};
  if (typeof prompt !== "string" || !prompt.trim()) return res.status(400).json({ error: "prompt must be a non-empty string." });

  try {
    const result = await agent.invoke({ messages: [{ role: "user", content: prompt.trim() }] });
    const text = result.messages.at(-1)?.text?.trim();
    if (!text) return res.status(502).json({ error: "The AI service returned an empty answer." });
    res.json({ response: text });
  } catch (err) {
    console.error("Agent error:", err.message);
    res.status(502).json({ error: "The AI service is unavailable. Please try again later." });
  }
});

app.listen(PORT, () => console.log(`Expense assistant API on http://localhost:${PORT}`));
