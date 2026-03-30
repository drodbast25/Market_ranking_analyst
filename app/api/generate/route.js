import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req) {
  try {
    const { prompt } = await req.json();
    if (!prompt) return Response.json({ error: "No prompt" }, { status: 400 });

    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      messages: [{ role: "user", content: prompt }],
    });

    const text = response.content[0]?.text || "";
    return Response.json({ text });
  } catch (e) {
    console.error("generate error:", e.message);
    return Response.json({ error: e.message }, { status: 500 });
  }
}
