import { NextRequest, NextResponse } from "next/server";

const SYSTEM_PROMPT = `You are SettledBy, an AI-native group expense reconciliation assistant inside Splitwise.
Your job is to parse messy, unstructured group trip notes, WhatsApp chat snippets, and partial off-app UPI payments into a strict JSON structure.

RULES:
1. Never guess silently when something is ambiguous (e.g., partial UPI payments, someone not drinking/eating, unclear split). Always surface it in "ambiguities" with clear 2-option choices.
2. Extract every expense into "parsedExpenses" with accurate amount, paidBy, participants, and category ("cab" | "food" | "stay" | "drinks" | "activity" | "other").
3. Extract any off-app payments already made (e.g., "Priya sent 500 on GPay") into "partialPayments".
4. Return ONLY valid JSON matching the exact schema below.

JSON SCHEMA:
{
  "parsedExpenses": [
    {
      "id": "exp_1",
      "title": "Airport Cab",
      "category": "cab",
      "amount": 2400,
      "paidBy": "Rahul",
      "participants": ["You", "Rahul", "Priya", "Sam"],
      "splitType": "equal",
      "notes": "optional"
    }
  ],
  "ambiguities": [
    {
      "id": "amb_1",
      "question": "Priya sent Rs 500 on GPay: deduct from her total share?",
      "reason": "Partial off-app UPI payment detected in notes.",
      "options": [
        { "label": "Yes, deduct", "value": "deduct", "isDefaultRecommended": true },
        { "label": "Ignore", "value": "ignore", "isDefaultRecommended": false }
      ],
      "selectedValue": "deduct"
    }
  ],
  "partialPayments": [
    {
      "id": "pp_1",
      "from": "Priya",
      "to": "You",
      "amount": 500,
      "method": "UPI",
      "isConfirmed": true
    }
  ],
  "missingInfo": [],
  "confidenceScore": 0.92
}`;

export async function POST(req: NextRequest) {
  try {
    const { groupName, members, rawText } = await req.json();

    if (!rawText || typeof rawText !== "string" || !rawText.trim()) {
      return NextResponse.json(
        { error: "Please paste some trip notes or expense details." },
        { status: 400 }
      );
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
              { role: "user", content: userPrompt },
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
        {
          error:
            "Neither GROQ_API_KEY nor GEMINI_API_KEY is configured in Environment Variables.",
        },
        { status: 500 }
      );
    }

    const userPrompt = `Group: ${groupName || "Goa Trip"}
Members: ${Array.isArray(members) ? members.join(", ") : "You, Rahul, Priya, Sam"}

Messy User Input:
"""
${rawText}
"""`;

    // Try known current models, and if 404, auto-discover from /v1beta/models
    const candidateModels = [
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite",
      "gemini-2.0-flash",
    ];
    let response: Response | null = null;
    let lastErr = "";

    const callModel = async (modelId: string) => {
      const cleanId = modelId.replace(/^models\//, "");
      return fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${cleanId}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.1,
            },
          }),
        }
      );
    };

    for (const model of candidateModels) {
      const res = await callModel(model);
      if (res.ok) {
        response = res;
        break;
      }
      lastErr = await res.text();
      if (res.status !== 404) {
        return NextResponse.json(
          { error: `LLM API error: ${res.status}`, details: lastErr },
          { status: 502 }
        );
      }
    }

    // Auto-discover any available generateContent model if all candidates 404
    let listDebug = "";
    if (!response) {
      const listRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
      );
      if (listRes.ok) {
        const listData = await listRes.json();
        const available = (listData.models || []).find(
          (m: { name?: string; supportedGenerationMethods?: string[] }) =>
            m.supportedGenerationMethods?.includes("generateContent") &&
            m.name?.includes("gemini")
        );
        if (available?.name) {
          const res = await callModel(available.name);
          if (res.ok) {
            response = res;
          } else {
            lastErr = await res.text();
          }
        } else {
          listDebug = `list ok but 0 gemini models (${(listData.models || []).length} total)`;
        }
      } else {
        listDebug = `list status ${listRes.status}: ${await listRes.text()}`;
      }
    }

    if (!response) {
      return NextResponse.json(
        {
          error: `LLM API error: 404 (${listDebug || "no compatible Gemini model found"})`,
          details: lastErr,
        },
        { status: 502 }
      );
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      return NextResponse.json(
        { error: "Empty response from LLM." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(text);
    return NextResponse.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
