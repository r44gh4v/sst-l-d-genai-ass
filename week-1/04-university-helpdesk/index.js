import "dotenv/config";
import express from "express";
import { ChatGoogle } from "@langchain/google";
import { createAgent, tool } from "langchain";
import { z } from "zod";

// Fictional starter data.
const universityInformation = [
  { topic: "attendance", information: "Students must maintain a minimum attendance of 75%." },
  { topic: "examination", information: "End-term examinations begin on December 15." },
  { topic: "fees", information: "The semester fee payment deadline is December 5." },
  { topic: "library", information: "The library is open from 8 AM to 10 PM." },
  { topic: "assignments", information: "Late submissions carry a penalty of 10% per day." },
  { topic: "scholarship", information: "Students with a CGPA above 9 are eligible to apply for a merit scholarship." },
];

// Plain JavaScript lookup.
function getUniversityInformation(topic) {
  const key = topic.trim().toLowerCase();
  const match = universityInformation.find((item) => item.topic === key);
  return match ? match.information : `NOT_FOUND: No university information is available for "${topic}".`;
}

const universityTool = tool(
  ({ topic }) => {
    console.log(`[tool] get_university_information topic="${topic}"`);
    return getUniversityInformation(topic);
  },
  {
    name: "get_university_information",
    description:
      "Look up official university policy for ONE topic. Available topics: attendance, examination, fees, library, assignments, scholarship. Call once per topic.",
    schema: z.object({
      topic: z.string().describe("One topic: attendance, examination, fees, library, assignments or scholarship"),
    }),
  }
);

if (process.argv.includes("--test-tool")) {
  console.log(await universityTool.invoke({ topic: " Library " }));
  console.log(await universityTool.invoke({ topic: "hostel" }));
  await universityTool.invoke({ topic: 42 }).catch((e) => console.log("Validation error:", e.message.split("\n")[0]));
  process.exit(0);
}

const { GEMINI_API_KEY, GEMINI_MODEL = "gemini-3.5-flash-lite", PORT = 3004 } = process.env;
if (!GEMINI_API_KEY) {
  console.error("GEMINI_API_KEY is missing. Copy .env.example to .env and set it.");
  process.exit(1);
}

const agent = createAgent({
  model: new ChatGoogle({ model: GEMINI_MODEL, apiKey: GEMINI_API_KEY }),
  tools: [universityTool],
  systemPrompt: `You are a university helpdesk assistant.
Known topics: attendance, examination, fees, library, assignments, scholarship.
- Any university-specific fact MUST come from the get_university_information tool. Never answer from memory.
- Map paraphrases to a topic (e.g. "exams" -> examination, "closing time" -> library). For questions about several topics, call the tool for each.
- If the tool returns NOT_FOUND or the question is outside the known topics, say the information is not available and suggest contacting the administration.
- Do not invent consequences, exceptions or guarantees (e.g. eligibility to apply is not a guaranteed scholarship).
- Answer briefly and clearly.`,
});

const app = express();
app.use(express.json());

app.post("/helpdesk/chat", async (req, res) => {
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

app.listen(PORT, () => console.log(`University helpdesk API on http://localhost:${PORT}`));
