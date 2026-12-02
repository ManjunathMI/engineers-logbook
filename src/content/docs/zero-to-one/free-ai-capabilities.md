---
title: "Embedding Free AI Capabilities Into mywebapp Without Leaking Keys"
description: "How to connect the Google Gemini API Free Tier into your live web application securely using Next.js Route Handlers on Vercel."
nav_order: 5
---

*By **Manjunath Islampure** • Engineer by Trade • Leader by Choice • AI Learner by Curiosity*

I have reviewed frontend bundles where a provider secret was treated as private simply because the variable name looked internal. In a Next.js app, any `NEXT_PUBLIC_` variable is intentionally available to browser code; a user can inspect the bundle, copy the key, and spend the quota. A deployment is not a security boundary around a browser.

The safe shape is a small server-side endpoint between `mywebapp` and the model provider. It keeps the key off the client, constrains input and output, and gives you one place to add authentication, quotas, monitoring, and model changes.

## Secure inference flow

```mermaid
sequenceDiagram
    participant UI as mywebapp React UI
    participant API as Next.js Route Handler /api/ai
    participant LLM as Google Gemini API (Free Tier)
    UI->>API: POST { prompt }
    API->>API: Validate input and enforce server-side controls
    API->>LLM: Send prompt with server-only GEMINI_API_KEY
    LLM-->>API: Generated content JSON
    API-->>UI: { answer }
```

Choose a provider and model after checking its current free-tier quotas, model availability, data-use policy, and regional requirements. “Free” is a provider plan, not a capacity guarantee. Avoid sending personal or confidential data unless you have approval and understand the provider's retention terms.

## Step 1: Configure a server-only key

Create a Google Gemini API key and add it in **Vercel → Project → Settings → Environment Variables** as `GEMINI_API_KEY`. Keep it server-only; never prefix it with `NEXT_PUBLIC_`. For local testing, keep the key in an ignored local environment file; never commit it.

```dotenv
GEMINI_API_KEY=your-gemini-api-key
```

## Step 2: Create the Next.js Route Handler

Create `app/api/ai/route.ts`:

```ts
import { NextResponse } from 'next/server';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  if (!isRecord(body)) {
    return NextResponse.json({ error: 'A JSON object is required.' }, { status: 400 });
  }

  const promptValue = body.prompt;
  const prompt = typeof promptValue === 'string' ? promptValue.trim() : '';
  if (prompt.length === 0 || prompt.length > 2000) {
    return NextResponse.json(
      { error: 'Prompt must be between 1 and 2000 characters.' },
      { status: 400 },
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('GEMINI_API_KEY is not configured.');
    return NextResponse.json({ error: 'AI service is not configured.' }, { status: 500 });
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 512 },
        }),
      },
    );

    const data = (await response.json()) as GeminiResponse;
    if (!response.ok) {
      console.error('Gemini request failed:', data);
      return NextResponse.json(
        { error: 'The AI provider could not complete the request.' },
        { status: 502 },
      );
    }

    const answer = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof answer !== 'string' || answer.length === 0) {
      console.error('Gemini returned no generated content.');
      return NextResponse.json(
        { error: 'The AI provider returned an empty response.' },
        { status: 502 },
      );
    }

    return NextResponse.json({ answer });
  } catch (error: unknown) {
    console.error('AI request failed:', error);
    return NextResponse.json(
      { error: 'AI service is temporarily unavailable.' },
      { status: 502 },
    );
  }
}
```

This handler sets a length and output-token limit, but a public endpoint still needs abuse controls. Before production, add authenticated access where appropriate, per-user or per-IP rate limits, usage monitoring, and a policy for user data. Never rely on a disabled button in React to enforce server limits.

## Step 3: Add the React assistant

Create `components/AiAssistant.tsx`:

```tsx
'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';

export default function AiAssistant() {
  const [prompt, setPrompt] = useState<string>('');
  const [answer, setAnswer] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || trimmedPrompt.length > 2000 || loading) return;

    setLoading(true);
    setError('');
    setAnswer('');

    try {
      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: trimmedPrompt }),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof data === 'object' && data !== null && 'error' in data &&
          typeof data.error === 'string'
            ? data.error
            : 'The assistant could not complete your request.';
        throw new Error(message);
      }
      if (
        typeof data !== 'object' ||
        data === null ||
        !('answer' in data) ||
        typeof data.answer !== 'string'
      ) {
        throw new Error('The assistant returned an invalid response.');
      }
      setAnswer(data.answer);
    } catch (requestError: unknown) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'AI service is temporarily unavailable.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-labelledby="assistant-heading">
      <h2 id="assistant-heading">mywebapp AI assistant</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="assistant-prompt">What would you like help with?</label>
        <textarea
          id="assistant-prompt"
          value={prompt}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
            setPrompt(event.target.value)
          }
          maxLength={2000}
          rows={5}
          required
        />
        <p>{prompt.length}/2000 characters</p>
        <button type="submit" disabled={loading || !prompt.trim()}>
          {loading ? 'Thinking…' : 'Ask'}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {answer && (
        <div aria-live="polite">
          <h3>Response</h3>
          <p>{answer}</p>
        </div>
      )}
      <p>Do not include passwords, personal information, or confidential data.</p>
    </section>
  );
}
```

Render it from `app/page.tsx` with `import AiAssistant from '../components/AiAssistant';` and `<AiAssistant />`. If `app/page.tsx` does not already use client-side React state, add `'use client';` at the top of that page. React renders the response as text rather than injecting model output as HTML.

## Zero-to-One Complete: Production launch checklist

:::tip[Checkpoint]
- [ ] **Foundation:** The Next.js production build succeeds and the main UI works on mobile and desktop.
- [ ] **Identity and data:** Auth flows are tested; RLS blocks cross-user access; backups and data retention are understood.
- [ ] **Domain and hosting:** Production domain, HTTPS, nested App Router refreshes, and route handlers all work.
- [ ] **Email:** Sender domain is verified; sign-up and recovery messages are tested; bounce and abuse paths are considered.
- [ ] **AI:** Provider key is server-only; input/output limits, rate limits, and privacy messaging are in place.
- [ ] **Operations:** Secrets are stored in the deployment platform, errors are observable, and provider limits/cost alerts are reviewed.
- [ ] **Release:** A production smoke test and rollback plan are ready before sharing the launch link.
:::

You now have a complete first pass at `mywebapp`. [Return to Part 1 and start another build](/engineers-logbook/zero-to-one/zero-to-one-foundations/).
