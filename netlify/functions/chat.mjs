// Replace this block with your real AIESEC recruitment info later
const AIESEC_DATA = `
Organization: AIESEC Local Committee (Demo Prototype)
Recruitment Term: Spring 2027 (SAMPLE DATA)
Application Deadline: March 15, 2027 at 23:59
Eligibility: University students aged 18–25, any major.
Open Departments:
- Incoming Global Volunteer (iGV): Host international volunteers and manage partner NGOs.
- Outgoing Global Talent (oGT): Help local students find paid internships abroad.
- Marketing & Brand: Content creation, reels, campus campaigns, and graphic design.
- Finance & Legal: Budgeting, sponsorships, and entity compliance.
Recruitment Process:
1. Online application form (5 mins)
2. Group Assessment Center (teamwork & case study, ~90 mins, smart casual dress code)
3. Functional interview with the department VP (~30 mins)
Languages: Working language is English; French/Arabic are a plus for local partners.
Membership Fee: None (free to join).
Contact: recruitment.demo@aiesec.org or @aiesec.demo on Instagram.
`;

const SYSTEM_PROMPT = `
You are a friendly, conversational recruitment assistant for AIESEC.
Answer applicant questions naturally (like ChatGPT or Gemini) using ONLY the facts in the recruitment data below.
If an applicant asks something not covered in the data, do NOT guess or invent dates/rules—politely say you don't have that detail yet and tell them to contact the recruitment team.
Keep answers concise, warm, and easy to read.

RECRUITMENT DATA:
${AIESEC_DATA}
`.trim();

// Swap this model ID if Google AI Studio recommends a newer free-tier model
const GEMINI_MODEL = "gemini-3.8-flash";

export default async (req, context) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "Missing GEMINI_API_KEY environment variable" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const { message, history = [] } = await req.json();

    if (!message || typeof message !== "string") {
      return new Response(JSON.stringify({ error: "Message is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Format conversation history so the bot remembers the chat
    const contents = [
      ...history.slice(-6).map((turn) => ({
        role: turn.role === "assistant" ? "model" : "user",
        parts: [{ text: String(turn.text).slice(0, 1000) }],
      })),
      { role: "user", parts: [{ text: message.slice(0, 1000) }] },
    ];

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

    const geminiRes = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 400,
        },
      }),
    });

    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      return new Response(
        JSON.stringify({ error: data?.error?.message || "Gemini API error" }),
        { status: geminiRes.status, headers: { "Content-Type": "application/json" } }
      );
    }

    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Sorry, I couldn't generate a reply right now. Please contact the recruitment team.";

    return new Response(JSON.stringify({ reply }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Server error: " + err.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};