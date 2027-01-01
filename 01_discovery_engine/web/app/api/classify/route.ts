import { NextRequest, NextResponse } from "next/server";

const SYSTEM_PROMPT = `You are the SettledBy AI Discovery Engine.
Analyze a public Splitwise review or group-expense discussion and classify it into strict JSON.

Opportunity Themes (pick ONE):
- "math_verification_friction" (doubting math, manual calculation, receipt splitting, missing member balances)
- "off_app_settlement_gap" (settling via UPI/cash outside Splitwise, partial payments, couples/netting)
- "paywall_or_app_ux" (Pro paywall, ads, UI bugs)
- "positive_or_other" (general praise or unrelated)

Return ONLY valid JSON:
{
  "groupType": "Friends / Trip Crew" | "Flatmates" | "Couples / Family" | "Colleagues" | "Unknown",
  "settlementChannel": "Direct UPI / Bank" | "In-App" | "Cash" | "Unknown",
  "delayRootCause": "short 5-10 word summary",
  "opportunityTheme": "math_verification_friction" | "off_app_settlement_gap" | "paywall_or_app_ux" | "positive_or_other",
  "unmetNeed": "short 1-sentence unmet need",
  "confidence": 0.9
}`;

export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json();
    if (!text || typeof text !== "string" || !text.trim()) {
      return NextResponse.json({ error: "Please provide review or post text." }, { status: 400 });
    }
    const groqKey = process.env.GROQ_API_KEY?.trim();
    if (groqKey) {
      const groqRes = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            response_format: { type: "json_object" },
            temperature: 0.1,
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              { role: "user", content: text },
            ],
          }),
        }
      );
      if (!groqRes.ok) {
        const errText = await groqRes.text();
        return NextResponse.json(
          { error: `Groq API error: ${groqRes.status}`, details: errText },
          { status: 502 }
        );
      }
      const groqData = await groqRes.json();
      const content = groqData?.choices?.[0]?.message?.content;
      if (!content) {
        return NextResponse.json(
          { error: "Empty response from Groq." },
          { status: 502 }
        );
      }
      return NextResponse.json(JSON.parse(content));
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "Neither GROQ_API_KEY nor GEMINI_API_KEY is configured." },
        { status: 500 }
      );
    }

    const candidates = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"];
    let response: Response | null = null;
    let lastErr = "";

    for (const model of candidates) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: "user", parts: [{ text }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
          }),
        }
      );
      if (res.ok) {
        response = res;
        break;
      }
      lastErr = await res.text();
      if (res.status !== 404) {
        return NextResponse.json({ error: `LLM API error: ${res.status}`, details: lastErr }, { status: 502 });
      }
    }

    if (!response) {
      return NextResponse.json({ error: "LLM API error: 404", details: lastErr }, { status: 502 });
    }

    const data = await response.json();
    const out = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!out) {
      return NextResponse.json({ error: "Empty response from LLM." }, { status: 502 });
    }
    return NextResponse.json(JSON.parse(out));
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
