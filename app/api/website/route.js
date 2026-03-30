import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req) {
  try {
    const { prompt } = await req.json();
    if (!prompt) return Response.json({ error: "No prompt" }, { status: 400 });

    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      tools: [{ type: "web_search_20250305", name: "web_search" }],
      messages: [{ role: "user", content: prompt }],
    });

    // Extract the text block — response may also contain tool_use blocks
    const textBlock = response.content?.find((b) => b.type === "text");
    const text = textBlock?.text || "";
    return Response.json({ text });
  } catch (e) {
    console.error("website error:", e.message);
    return Response.json({ error: e.message }, { status: 500 });
  }
}
