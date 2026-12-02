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
| UI and local development | Vite + React | Fast feedback and a small client app | You own the frontend behavior and accessibility |
| Hosting and API routes | Vercel | Git-based deploys and serverless functions | Limits and commercial terms vary by plan |
| Authentication and data | Supabase Auth + PostgreSQL | Managed identity and relational data with RLS | Free projects may pause; review current limits |
| Transactional email | Resend | Simple API for server-side delivery | Domain authentication and abuse controls are required |
| AI inference | Groq or another compatible provider | A backend can swap models behind one interface | Quotas, model availability, and data policies vary |

```mermaid
flowchart LR
    Browser[Browser: React app] -->|HTTPS| Vercel[Vercel: static UI and API routes]
    Vercel -->|Auth and RLS-protected queries| Supabase[Supabase Auth and PostgreSQL]
    Vercel -->|Server-side API key| Email[Resend email API]
    Vercel -->|Server-side API key| AI[Groq or another LLM provider]
    User[Builder] -->|Git push| Vercel
```

## Step 1: Prepare a reliable local environment

Install the current Node.js LTS release and VS Code. Then scaffold a Vite React app:

```bash
npm create vite@latest mywebapp -- --template react
cd mywebapp
npm install
npm run dev
```

Vite prints a local URL, usually `http://localhost:5173`. Keep that terminal running while you work. Before adding a database, email provider, or AI service, verify that the empty starter app loads.

## Step 2: Verify the React baseline

Replace `src/App.jsx` with this complete component. It proves that React renders, accepts input, and updates state before any external dependency is introduced:

```jsx
import { useState } from 'react';

export default function App() {
  const [name, setName] = useState('');
  const [submittedName, setSubmittedName] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    setSubmittedName(name.trim());
  }

  return (
    <main>
      <h1>mywebapp</h1>
      <p>Your local Vite + React baseline is running.</p>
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

1. Use an editor or model provider whose privacy and data-retention terms you understand.
2. Never paste passwords, private API keys, production customer data, or sensitive source code into a prompt.
3. State the framework and version, desired behavior, relevant file, and acceptance criteria.
4. Review the diff, run the app, and test the behavior yourself.

For example: “Using React and Vite, update `src/App.jsx` to add an accessible sign-in form. Keep this component self-contained, show validation errors, and return the complete file. Do not add dependencies.”

:::tip[Checkpoint]
- [ ] `mywebapp` starts locally with `npm run dev`.
- [ ] The starter screen accepts a name and shows a greeting.
- [ ] You understand which parts of the stack own identity, data, hosting, email, and AI.
- [ ] No secrets or customer data were added to source control or AI prompts.
:::

Next: [Part 2 — Zero-Cost Auth & Postgres with Supabase](/engineers-logbook/zero-to-one/zero-cost-auth/).
