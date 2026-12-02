---
title: "Embedding Free AI Capabilities Into mywebapp Without Leaking Keys"
description: "How to connect zero-cost LLM APIs like Groq and Google Gemini into your live web application securely using Vercel serverless functions."
nav_order: 5
---

*By **Manjunath Islampure** • Engineer by Trade • Leader by Choice • AI Learner by Curiosity*

I have reviewed frontend bundles where a provider secret was treated as private simply because the variable name looked internal. In a Vite app, any `VITE_` variable is intentionally available to browser code; a user can inspect the bundle, copy the key, and spend the quota. A deployment is not a security boundary around a browser.

The safe shape is a small server-side endpoint between `mywebapp` and the model provider. It keeps the key off the client, constrains input and output, and gives you one place to add authentication, quotas, monitoring, and model changes.

## Secure inference flow

```mermaid
sequenceDiagram
    participant UI as mywebapp React UI
    participant API as Vercel function /api/ai
    participant LLM as Groq chat completions API
    UI->>API: POST { prompt }
    API->>API: Validate input and enforce server-side controls
    API->>LLM: Send prompt with server-only API key
    LLM-->>API: Chat completion JSON
    API-->>UI: { answer }
```

Choose a provider and model after checking its current free-tier quotas, model availability, data-use policy, and regional requirements. “Free” is a provider plan, not a capacity guarantee. Avoid sending personal or confidential data unless you have approval and understand the provider's retention terms.

## Step 1: Configure a server-only key

Create a Groq API key and add it in **Vercel → Project → Settings → Environment Variables** as `AI_API_KEY`. Do not prefix it with `VITE_`. For local serverless testing, keep the key in an ignored local environment file; never commit it.

```dotenv
AI_API_KEY=your-groq-api-key
```

## Step 2: Create the Vercel function

Create `api/ai.js` at the project root:

```javascript
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  if (prompt.length === 0 || prompt.length > 2000) {
    return res.status(400).json({ error: 'Prompt must be between 1 and 2000 characters.' });
  }

  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    console.error('AI_API_KEY is not configured.');
    return res.status(500).json({ error: 'AI service is not configured.' });
  }

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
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
    if (!response.ok) {
      console.error('Groq request failed:', data);
      return res.status(502).json({ error: 'The AI provider could not complete the request.' });
    }

    const answer = data.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || answer.length === 0) {
      console.error('Groq returned no completion content.');
      return res.status(502).json({ error: 'The AI provider returned an empty response.' });
    }

    return res.status(200).json({ answer });
  } catch (error) {
    console.error('AI request failed:', error);
    return res.status(502).json({ error: 'AI service is temporarily unavailable.' });
  }
}
```

This handler sets a length and output-token limit, but a public endpoint still needs abuse controls. Before production, add authenticated access where appropriate, per-user or per-IP rate limits, usage monitoring, and a policy for user data. Never rely on a disabled button in React to enforce server limits.

## Step 3: Add the React assistant

Create `src/components/AiAssistant.jsx`:

```jsx
import { useState } from 'react';

export default function AiAssistant() {
  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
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
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'The assistant could not complete your request.');
      }
      if (typeof data.answer !== 'string') {
        throw new Error('The assistant returned an invalid response.');
      }
      setAnswer(data.answer);
    } catch (requestError) {
      setError(requestError.message || 'AI service is temporarily unavailable.');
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
          onChange={(event) => setPrompt(event.target.value)}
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

Render it from `src/App.jsx` with `import AiAssistant from './components/AiAssistant';` and `<AiAssistant />`. React renders the response as text rather than injecting model output as HTML.

## Zero-to-One Complete: Production launch checklist

:::tip[Checkpoint]
- [ ] **Foundation:** Vite production build succeeds and the main UI works on mobile and desktop.
- [ ] **Identity and data:** Auth flows are tested; RLS blocks cross-user access; backups and data retention are understood.
- [ ] **Domain and hosting:** Production domain, HTTPS, SPA refreshes, and API routes all work.
- [ ] **Email:** Sender domain is verified; sign-up and recovery messages are tested; bounce and abuse paths are considered.
- [ ] **AI:** Provider key is server-only; input/output limits, rate limits, and privacy messaging are in place.
- [ ] **Operations:** Secrets are stored in the deployment platform, errors are observable, and provider limits/cost alerts are reviewed.
- [ ] **Release:** A production smoke test and rollback plan are ready before sharing the launch link.
:::

You now have a complete first pass at `mywebapp`. [Return to Part 1 and start another build](/engineers-logbook/zero-to-one/zero-to-one-foundations/).
