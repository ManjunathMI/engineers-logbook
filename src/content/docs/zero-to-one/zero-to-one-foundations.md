---
title: "Zero-Budget Web Engineering: Building mywebapp from Scratch with Free AI"
description: "How to start building your first real web application without spending a rupee, picking the right free-tier tools, and using AI as your pair programmer."
nav_order: 1
---

*By **Manjunath Islampure** • Engineer by Trade • Leader by Choice • AI Learner by Curiosity*

I have seen a promising product idea lose its first month to an architecture diagram: Kubernetes before a user, three cloud accounts before a screen, and a bill before product-market evidence. Enterprise patterns matter, but copying an enterprise platform into a one-person prototype is its own kind of failure.

For `mywebapp`, we will start with the smallest system that can prove the idea, keep the seams clear enough to grow, and add production concerns in the order they become real. You do not need to be fluent in every framework detail to begin; you do need to understand what each service owns and verify each step before layering on the next.

## The blueprint and its trade-offs

The goal is not to make every dependency free forever. Free tiers change, carry quotas, and may sleep when idle. Treat this as a low-cost path to a working product, check current provider limits before launch, and keep your code portable enough to change providers.

| Concern | Starting choice | Why it fits | Trade-off to plan for |
| --- | --- | --- | --- |
| UI and local development | Next.js (App Router) + React + TypeScript | Typed components, routing, and server/client rendering in one framework | You need to understand which code runs on the server and which runs in the browser |
| Hosting and API routes | Vercel | Git-based deploys and Next.js route handlers | Limits and commercial terms vary by plan |
| Domain, DNS, and mailbox | Hostinger (Domain DNS & Mailbox) | Domain registration, DNS records, and a branded human-reply inbox | Renewal prices and DNS propagation need monitoring |
| Authentication and data | Supabase Auth + PostgreSQL | Managed identity and relational data with RLS | Free projects may pause; review current limits |
| Transactional email | Resend | Simple API for server-side delivery | Domain authentication and abuse controls are required |
| AI inference | Google Gemini API (Free Tier) | A server-side route handler can call Gemini without exposing its key | Quotas, model availability, and data policies vary |

```mermaid
flowchart TB
    Builder[Builder] git@-->|Git push| Vercel
    Browser[Browser<br/>Next.js + React UI] https@-->|HTTPS| Vercel[Vercel<br/>Next.js App Router and route handlers]
    Browser dns@-->|DNS lookup| Hostinger[Hostinger<br/>Domain DNS and branded mailbox]
    Hostinger -.->|Resolves hostname| Browser
    Vercel auth@-->|Auth and RLS-protected queries| Supabase[Supabase Auth<br/>and PostgreSQL]
    Vercel email@-->|Server-side API key| Email[Resend<br/>Email API]
    Vercel ai@-->|Server-side API key| AI["Google Gemini API<br/>(Free Tier)"]

    https@{ animate: true, animation: slow }
    auth@{ animate: true, animation: slow }
    email@{ animate: true, animation: slow }
    ai@{ animate: true, animation: slow }

    classDef client fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:2px
    classDef hosting fill:#ede9fe,stroke:#7c3aed,color:#2e1065,stroke-width:2px
    classDef dns fill:#fef3c7,stroke:#d97706,color:#78350f,stroke-width:2px
    classDef data fill:#d1fae5,stroke:#059669,color:#064e3b,stroke-width:2px
    classDef email fill:#ffe4e6,stroke:#e11d48,color:#881337,stroke-width:2px
    classDef ai fill:#cffafe,stroke:#0891b2,color:#164e63,stroke-width:2px
    classDef builder fill:#e2e8f0,stroke:#64748b,color:#1e293b,stroke-width:2px

    class Browser client
    class Vercel hosting
    class Hostinger dns
    class Supabase data
    class Email email
    class AI ai
    class Builder builder

    linkStyle 0 stroke:#64748b,stroke-width:2px
    linkStyle 1 stroke:#2563eb,stroke-width:2px
    linkStyle 2,3 stroke:#d97706,stroke-width:2px
    linkStyle 4 stroke:#059669,stroke-width:2px
    linkStyle 5 stroke:#e11d48,stroke-width:2px
    linkStyle 6 stroke:#0891b2,stroke-width:2px
```

## Step 1: Prepare a reliable local environment

Install the current Node.js LTS release and VS Code. Then scaffold a Next.js App Router application with TypeScript:

```bash
npx create-next-app@latest mywebapp --typescript --eslint --tailwind --app --src-dir=false
cd mywebapp && npm run dev
```

The app runs locally at `http://localhost:3000`. Keep that terminal running while you work. Before adding a database, email provider, or AI service, verify that the empty starter app loads.

## Step 2: Verify the Next.js + React baseline

Replace `app/page.tsx` with this complete Client Component. It proves that React renders, accepts input, and updates state before any external dependency is introduced:

```tsx
'use client';

import { useState, type FormEvent } from 'react';

export default function App() {
  const [name, setName] = useState('');
  const [submittedName, setSubmittedName] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedName(name.trim());
  }

  return (
    <main>
      <h1>mywebapp</h1>
      <p>Your local Next.js + React baseline is running.</p>
      <form onSubmit={handleSubmit}>
        <label htmlFor="name">Your name</label>
        <input
          id="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
        <button type="submit">Save a greeting</button>
      </form>
      {submittedName && <p role="status">Welcome, {submittedName}.</p>}
    </main>
  );
}
```

If the page updates when you submit the form, your local baseline is sound. Keep this habit throughout the series: change one layer, run it, and only then add the next.

## Step 3: Use AI as a pair programmer, not an authority

An editor assistant can remove syntax friction, but it does not know your product constraints unless you provide them. Give it a specific task and ask it to return a whole file when the change crosses multiple sections.

For coding assistance, use the tool that fits the task: GitHub Copilot, OpenAI ChatGPT, Google Gemini, or local LLMs running through Apple MLX / oMLX.

1. Use an editor or model provider whose privacy and data-retention terms you understand.
2. Never paste passwords, private API keys, production customer data, or sensitive source code into a prompt.
3. State the framework and version, desired behavior, relevant file, and acceptance criteria.
4. Review the diff, run the app, and test the behavior yourself.

For example: “Using Next.js App Router, React, and TypeScript, update `app/page.tsx` to add an accessible sign-in form. Keep this component self-contained, show validation errors, and return the complete file. Do not add dependencies.”

:::tip[Checkpoint]
- [ ] `mywebapp` starts locally with `npm run dev` at `http://localhost:3000`.
- [ ] The starter screen accepts a name and shows a greeting.
- [ ] You understand which parts of the stack own identity, data, hosting, email, and AI.
- [ ] No secrets or customer data were added to source control or AI prompts.
:::

Next: [Part 2 — Zero-Cost Auth & Postgres with Supabase](/engineers-logbook/zero-to-one/zero-cost-auth/).
