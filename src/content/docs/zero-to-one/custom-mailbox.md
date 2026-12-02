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
    Domain[Hostinger DNS for yourdomain.com] -->|Hostinger MX records| Inbox[Hostinger Email: support@yourdomain.com]
    Domain -->|SPF and DKIM records| Resend[Resend sender verification]
    App[Next.js React app] -->|POST /api/send-email| Function[Next.js Route Handler on Vercel]
    Function -->|API key kept server-side| Resend
    Resend -->|no-reply@yourdomain.com via SPF and DKIM| Customer[Customer inbox]
    Customer -->|Reply| Inbox
```

## Step 1: Set up a support inbox

Use **Hostinger Email** for human replies: create `support@yourdomain.com` and copy the exact Hostinger MX records from its email setup page into your Hostinger DNS zone. The values vary by provider and region, so do not copy a generic MX target from an unrelated tutorial. If the provider supplies an SPF record, merge it carefully with any existing SPF record; a domain should not publish multiple independent SPF policies.

## Step 2: Verify a sender with Resend

1. Use **Resend** for automated transactional emails from `no-reply@yourdomain.com`; add your domain in Resend and publish its SPF and DKIM records in Hostinger DNS.
2. Wait until Resend marks the domain verified.
3. Create an API key and save it in Vercel as `RESEND_API_KEY` for the relevant deployment environments.
4. Deploy or redeploy the project after setting the secret.

Never expose the Resend key to browser JavaScript. Create `app/api/send-email/route.ts`:

```ts
import { NextResponse } from 'next/server';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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

  const { email, name } = body;
  const normalizedEmail = typeof email === 'string' ? email.trim() : '';
  const safeName = typeof name === 'string' ? name.trim().slice(0, 100) : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return NextResponse.json({ error: 'A valid email address is required.' }, { status: 400 });
  }

  if (!process.env.RESEND_API_KEY) {
    console.error('RESEND_API_KEY is not configured.');
    return NextResponse.json({ error: 'Email service is not configured.' }, { status: 500 });
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'mywebapp <no-reply@yourdomain.com>',
        to: [normalizedEmail],
        subject: 'Welcome to mywebapp',
        text: `Hello${safeName ? ` ${safeName}` : ''}, your mywebapp account is ready.`,
      }),
    });

    const result: unknown = await response.json();
    if (!response.ok) {
      console.error('Resend request failed:', result);
      return NextResponse.json(
        { error: 'The email provider could not accept the message.' },
        { status: 502 },
      );
    }

    if (!isRecord(result) || typeof result.id !== 'string') {
      console.error('Resend returned no email ID:', result);
      return NextResponse.json({ error: 'The email provider returned an invalid response.' }, { status: 502 });
    }

    return NextResponse.json({ id: result.id });
  } catch (error) {
    console.error('Email dispatch failed:', error);
    return NextResponse.json(
      { error: 'Email service is temporarily unavailable.' },
      { status: 502 },
    );
  }
}
```

The function validates input and uses plain text so user-supplied names cannot inject HTML. Before exposing this endpoint publicly, add abuse controls such as rate limiting, monitoring, and an authorization/verification policy appropriate to your sign-up flow. Do not treat an email address sent by the browser as proof of identity.

## Step 3: Trigger the function from the frontend

Create `lib/email.ts`:

```ts
interface SendWelcomeEmailResponse {
  id: string;
}

export async function sendWelcomeEmail({
  email,
  name,
}: {
  email: string;
  name?: string;
}): Promise<SendWelcomeEmailResponse> {
  const response = await fetch('/api/send-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, name }),
  });

  const result: unknown = await response.json();
  if (!response.ok) {
    const errorMessage =
      typeof result === 'object' && result !== null && 'error' in result &&
      typeof result.error === 'string'
        ? result.error
        : 'Unable to send the welcome email.';
    throw new Error(errorMessage);
  }

  if (
    typeof result !== 'object' ||
    result === null ||
    !('id' in result) ||
    typeof result.id !== 'string'
  ) {
    throw new Error('The email service returned an invalid response.');
  }

  return { id: result.id };
}
```

After a successful sign-up, call it from your UI and show a useful error if delivery fails. Do not make account creation depend on email delivery:

```ts
import { sendWelcomeEmail } from '../lib/email';

async function afterSuccessfulSignUp(email: string, name?: string): Promise<void> {
  try {
    await sendWelcomeEmail({ email, name });
  } catch (error: unknown) {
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
