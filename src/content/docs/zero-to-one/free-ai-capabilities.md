---
title: "Embedding Free AI Capabilities Into mywebapp Without Leaking Keys"
description: "How to connect zero-cost LLM APIs like Groq and Google Gemini into your live web application securely using Vercel serverless functions."
nav_order: 5
---

*By **Manjunath Islampure** • Engineer by Trade • Leader by Choice*

Once **`mywebapp`** has real user accounts, a live custom domain, and clean email delivery, you have a solid foundation. Now comes the fun part: embedding live AI intelligence directly inside your product—whether that is summarizing user notes, generating structured action items, or powering an in-app assistant—without paying a monthly API bill.

The biggest mistake I see first-time builders make is calling `://openai.com` or `://googleapis.com` straight from a React component. The moment you deploy that, anyone who opens Chrome DevTools can copy your API key and drain your quota in seconds. Let’s build a thin, secure backend proxy on Vercel so your keys stay hidden and your free tier stays protected.

## 🏗 Secure Serverless AI Flow

```mermaid
sequenceDiagram
    participant UI as mywebapp Frontend
    participant API as Vercel Function (/api/ai)
    participant LLM as Free AI Tier (Groq / Gemini)
    UI->>API: POST { prompt }
    API->>API: Validate Length & Rate Guardrails
    API->>LLM: Forward Request with Hidden Server Key
    LLM-->>API: Generated Completion
    API-->>UI: Clean JSON Response
```

## 📊 Best Free AI Inference Options for Live Apps

| Provider | Free Models Available | Why Pick It for `mywebapp` |
| :--- | :--- | :--- |
| **Groq Cloud** | Llama 3.3 70B, Qwen, DeepSeek | Sub-second response times; uses standard OpenAI-compatible JSON format |
| **Google AI Studio** | Gemini 2.5 Flash / Flash-Lite | Huge context window and generous daily free tier for text and JSON tasks |
| **OpenRouter (Free)** | Rotating open-weights models | Lets you switch underlying models with a one-line string change |

## 🛠 Step 1: Add Your Server-Only Environment Variable

1. Copy your free API key from **Groq** or **Google AI Studio**.
2. Add it to **Vercel → Project Settings → Environment Variables** as `AI_API_KEY`.
   - **Critical Rule:** Do **not** start the variable name with `VITE_`. Vite automatically bundles anything starting with `VITE_` into public browser JavaScript.

## 🔌 Step 2: Create the `/api/ai` Serverless Endpoint

Create `api/ai.js` in your project root. Because Groq follows the universal OpenAI chat format, this 30-line handler is clean, fast, and easy to swap later:

```javascript
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt } = req.body;

  if (!prompt || prompt.trim().length === 0 || prompt.length > 2000) {
    return res.status(400).json({ error: 'Prompt must be between 1 and 2000 characters.' });
  }

  try {
    const response = await fetch('https://groq.com', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: 'You are a concise, practical assistant inside mywebapp.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.4,
        max_tokens: 512,
      }),
    });

    const data = await response.json();
    const answer = data.choices?.?.message?.content || 'No output returned.';
    return res.status(200).json({ answer });
  } catch (error) {
    return res.status(500).json({ error: 'AI service temporarily unavailable.' });
  }
}
```

## ⚡ Step 3: Trigger It Cleanly from Your UI

Call your internal `/api/ai` route from any React component:

```javascript
export async function runInAppAI(prompt) {
  const response = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    throw new Error('AI request failed');
  }

  const data = await response.json();
  return data.answer;
}
```

## 🎯 Two Guardrails Before You Share the Link

- **Enforce `max_tokens` and input length:** Never let an open text box accept a 50,000-word paste on a free API key.
- **Cache identical responses in Supabase:** If users frequently ask the same common prompts, save the result in a Postgres table so repeat requests load in 20 milliseconds for zero tokens.
