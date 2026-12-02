---
title: "Custom Domain Mailboxes & Automated App Emails for mywebapp"
description: "How to set up a professional support mailbox on your custom domain and trigger automated welcome emails from mywebapp without landing in spam."
nav_order: 4
---

*By **Manjunath Islampure** • Engineer by Trade • Leader by Choice • AI Learner by Curiosity*

One of the fastest ways to make a real product look like a weekend test is to send a customer a welcome message from a personal Gmail address. The opposite trap is to confuse an inbox with a delivery system: your team needs a place to answer people, while the application needs a controlled way to send receipts and onboarding messages.

Keep those lanes separate. A branded mailbox handles human replies; a transactional provider sends application mail from a server-side function. DNS authentication helps receiving providers trust that sender, but it does not replace consent, bounce handling, or abuse prevention.

## Two email lanes

```mermaid
flowchart TD
    Domain[mywebapp.com DNS] -->|MX records| Inbox[Human mailbox: support@mywebapp.com]
    Domain -->|SPF and DKIM records| Resend[Resend sender verification]
    App[React app] -->|POST /api/send-email| Function[Vercel serverless function]
    Function -->|API key kept server-side| Resend
    Resend -->|Transactional message| Customer[Customer inbox]
    Customer -->|Reply| Inbox
```

## Step 1: Set up a support inbox

Choose a mailbox provider, create `support@mywebapp.com`, and copy the exact MX records from that provider's setup page into your registrar's DNS zone. The values vary by provider and region, so do not copy a generic MX target from an unrelated tutorial. If the provider supplies an SPF record, merge it carefully with any existing SPF record; a domain should not publish multiple independent SPF policies.

## Step 2: Verify a sender with Resend

1. Add your domain in Resend and publish the SPF and DKIM records Resend provides.
2. Wait until Resend marks the domain verified.
3. Create an API key and save it in Vercel as `RESEND_API_KEY` for the relevant deployment environments.
4. Deploy or redeploy the project after setting the secret.

Never expose the Resend key to browser JavaScript. Create `api/send-email.js` at the repository root:

```javascript
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email, name } = req.body ?? {};
  const normalizedEmail = typeof email === 'string' ? email.trim() : '';
  const safeName = typeof name === 'string' ? name.trim().slice(0, 100) : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ error: 'A valid email address is required.' });
  }

  if (!process.env.RESEND_API_KEY) {
    console.error('RESEND_API_KEY is not configured.');
    return res.status(500).json({ error: 'Email service is not configured.' });
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'mywebapp <no-reply@mywebapp.com>',
        to: [normalizedEmail],
        subject: 'Welcome to mywebapp',
        text: `Hello${safeName ? ` ${safeName}` : ''}, your mywebapp account is ready.`,
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      console.error('Resend request failed:', result);
      return res.status(502).json({ error: 'The email provider could not accept the message.' });
    }

    return res.status(200).json({ id: result.id });
  } catch (error) {
    console.error('Email dispatch failed:', error);
    return res.status(502).json({ error: 'Email service is temporarily unavailable.' });
  }
}
```

The function validates input and uses plain text so user-supplied names cannot inject HTML. Before exposing this endpoint publicly, add abuse controls such as rate limiting, monitoring, and an authorization/verification policy appropriate to your sign-up flow. Do not treat an email address sent by the browser as proof of identity.

## Step 3: Trigger the function from the frontend

Create `src/lib/email.js`:

```javascript
export async function sendWelcomeEmail({ email, name }) {
  const response = await fetch('/api/send-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, name }),
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || 'Unable to send the welcome email.');
  }
  return result;
}
```

After a successful sign-up, call it from your UI and show a useful error if delivery fails. Do not make account creation depend on email delivery:

```javascript
import { sendWelcomeEmail } from './lib/email';

async function afterSuccessfulSignUp(email, name) {
  try {
    await sendWelcomeEmail({ email, name });
  } catch (error) {
    console.error('Welcome email could not be sent:', error);
    // Keep the account; show a retry or support message in the UI.
  }
}
```

For Supabase confirmation messages, configure custom SMTP only after testing the provider's SMTP settings and sender identity. A transactional API endpoint and Supabase's auth-email delivery are separate flows.

:::tip[Checkpoint]
- [ ] The human mailbox receives mail and its provider-specific MX records are correct.
- [ ] Resend reports the domain as verified, and its API key exists only in Vercel's server environment.
- [ ] The frontend calls `/api/send-email`; it does not contain SMTP credentials or the Resend key.
- [ ] Welcome-email failure does not undo a successful account creation.
- [ ] Rate limiting, authorization, bounce handling, and consent are planned before broad launch.
:::

Next: [Part 5 — Add Free AI Capabilities Without Leaking Keys](/engineers-logbook/zero-to-one/free-ai-capabilities/).
