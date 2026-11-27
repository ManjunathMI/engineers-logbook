---
title: "Shipping to Production: Connecting a Hostinger Domain to Vercel"
description: "An honest look at 'free domain' offers on Hostinger, registrar trade-offs, and the exact DNS records needed to point your domain to Vercel."
nav_order: 2
---

*By **Manjunath Islampure** • Engineer by Trade • Leader by Choice*

There is a distinct psychological shift the day your project moves off `localhost:5173` onto a real `.com` or `.in` URL. Suddenly, it isn't a weekend experiment anymore—it is a live product you can send to friends, users, or hiring managers.

When you start shopping for domains, you will see big banners promising *"Free Domain Included!"* on platforms like **Hostinger**. Having navigated domain renewals and DNS migrations for years, let me share what those offers actually mean in the real world—and how to wire your domain to **Vercel** in ten minutes without breaking SSL.

## 📊 Registrar & "Free Domain" Trade-Off Matrix

Before clicking checkout, understand what you are paying for today versus next year:

| Option | Upfront Cost | Renewal Reality | The Honest Trade-Off |
| :--- | :--- | :--- | :--- |
| **Hostinger (Web/Email Plan Bundle)** | Domain is free for Year 1 | Standard annual renewal applies in Year 2+ | Worth it **only** if you also want their bundled email inbox; otherwise you are buying hosting you don't need |
| **Hostinger Standalone Domain** | Low Year-1 promo (~₹99–₹799 / $1–$9) | Renews at standard ICANN + registrar rate | Great DNS dashboard; check the 2-year vs. 1-year toggle at checkout |
| **Cloudflare Registrar** | At-cost wholesale rate | Zero markup on renewals forever | Cheapest long-term hold, though there is no bundled email hosting |
| **Free Subdomains (`.vercel.app`)** | ₹0 / $0 forever | Free forever | Zero domain ownership; harder to build brand trust or configure custom email |

> **Logbook Rule of Thumb:** Buy a standalone 1-year domain on Hostinger (or Cloudflare) so you own the asset outright, and let Vercel handle the heavy lifting of global edge hosting for free.

## 🏗 DNS & Edge Routing Flow

```mermaid
flowchart LR
    Visitor([User: mywebapp.com]) --> Hostinger[Hostinger DNS Zone]
    Hostinger -->|A Record: 76.76.21.21| Root[Apex Domain @]
    Hostinger -->|CNAME: ://vercel-dns.com| WWW[www Subdomain]
    Root --> Vercel[Vercel Global Edge + Free SSL]
    WWW --> Vercel
```

## 🛠 Step 1: Deploy `mywebapp` to Vercel

1. Push your `mywebapp` folder to a **GitHub repository**.
2. Log into **vercel.com** with GitHub, click **Add New → Project**, and select `mywebapp`.
3. Expand **Environment Variables** and paste `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Hit **Deploy**. Every future `git push` to `main` will now automatically rebuild and deploy your live site.

## 🌐 Step 2: Point Hostinger DNS to Vercel

1. Inside your Vercel project, open **Settings → Domains**, type your domain (`mywebapp.com`), and click **Add**.
2. Log into your **Hostinger hPanel → Domains → DNS / Nameservers**.
3. Delete any default placeholder `A` or `CNAME` records for `@` and `www`, then add these exact two rows:

| Type | Name / Host | Points To / Value | TTL |
| :--- | :--- | :--- | :--- |
| **A** | `@` | `76.76.21.21` | `14400` (or Auto) |
| **CNAME** | `www` | `://vercel-dns.com` | `14400` (or Auto) |

4. Jump back to Vercel and click **Refresh**. Within 10–15 minutes, DNS propagates and Vercel issues a free **Let's Encrypt SSL certificate** automatically.
