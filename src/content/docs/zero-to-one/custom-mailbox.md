---
title: "Custom Domain Mailboxes & Automated App Emails for mywebapp"
description: "How to set up a professional support mailbox on your custom domain and trigger automated welcome emails from mywebapp without landing in spam."
nav_order: 4
---

*By **Manjunath Islampure** • Engineer by Trade • Leader by Choice*

Imagine signing up for a brand-new software tool and receiving your welcome email from `mywebapp.developer2026@gmail.com`. You would hesitate before clicking any link inside it—and Gmail's spam filters would probably block it before you even saw it.

In production systems, we always split email into two completely separate lanes: **your human inbox** (where you read customer replies at `support@mywebapp.com`) and **your transactional pipeline** (where code automatically fires welcome notes and password resets from `no-reply@mywebapp.com`). Here is how to set up both cleanly on a zero-to-minimal budget.

## 🏗 Dual-Lane Email Architecture

```mermaid
flowchart TD
    Domain[mywebapp.com DNS] -->|MX Records| Mailbox[Hostinger / Zoho Free Inbox]
    Domain -->|SPF + DKIM TXT Records| Resend[Resend Free API Tier]
    App[Vercel Serverless Function] -->|POST /api/send-email| Resend
    Resend -->|Authenticated Delivery| User([User's Primary Inbox])
```

## 🛠 Step 1: Set Up Your Human Support Mailbox

If your Hostinger domain included a free email plan—or if you use **Zoho Mail's Forever Free Tier** (up to 5 mailboxes on 1 custom domain)—wire your incoming mail first:

1. Create `support@mywebapp.com` inside your mail provider's control panel.
2. Add the provider's **MX Records** inside your **Hostinger DNS Zone Editor**:

| Type | Name | Mail Server / Value | Priority |
| :--- | :--- | :--- | :--- |
| **MX** | `@` | `://hostinger.com` *(or Zoho MX1)* | `10` |
| **MX** | `@` | `://hostinger.com` *(or Zoho MX2)* | `20` |

## 🔌 Step 2: Connect Automated App Emails via Resend

Never put SMTP passwords inside your React frontend—anyone inspecting your browser bundle will steal them. Instead, use a **Vercel Serverless Function** paired with **Resend** (free up to 3,000 emails/month):

1. Sign up at **resend.com**, add `mywebapp.com`, and copy the **SPF** and **DKIM** `TXT` records into Hostinger DNS so inbox providers trust your domain.
2. Create a Resend API key and save it in **Vercel → Settings → Environment Variables** as `RESEND_API_KEY`.
3. Create `api/send-email.js` at the root of your repository:

```javascript
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email, name } = req.body;

  try {
    const response = await fetch('https://resend.com', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'mywebapp <no-reply@mywebapp.com>',
        to: [email],
        subject: 'Welcome to mywebapp',
        html: `<p>Hey ${name || 'there'}, your account on mywebapp is ready.</p>`,
      }),
    });

    const data = await response.json();
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Email dispatch failed' });
  }
}
```

## ⚡ Pro-Tip: Route Supabase Auth Emails Through Custom SMTP

Inside **Supabase → Project Settings → Authentication → SMTP Settings**, toggle on **Custom SMTP** and plug in Resend's SMTP credentials. That way, even your sign-up verification links come from `no-reply@mywebapp.com` instead of Supabase's shared sender.
