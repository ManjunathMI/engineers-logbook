---
title: "Shipping to Production: Connecting a Hostinger Domain to Vercel"
description: "An honest look at 'free domain' offers on Hostinger, registrar trade-offs, and the exact DNS records needed to point your domain to Vercel."
nav_order: 2
---

*By **Manjunath Islampure** • Engineer by Trade • Leader by Choice • AI Learner by Curiosity*

The domain purchase that looks cheapest on checkout day can become the most expensive surprise in Year 2. Introductory pricing, bundled hosting you never use, and auto-renewal terms are easy to miss when you are eager to launch. A domain is an asset you renew and manage—not just a line of DNS configuration.

Once `mywebapp` works locally and its data is protected, deployment should be boring and reversible. We will deploy from Git, connect the registrar's DNS to Vercel, and account for the client-side routing issue that otherwise turns a refreshed nested URL into a 404.

## Choose the domain with renewal in mind

| Option | First-year cost | Renewal reality | Trade-off |
| --- | --- | --- | --- |
| Hostinger bundle | May be included with an eligible plan | Standard renewal applies after the offer | Only useful if you actually need the bundled hosting or mailbox |
| Standalone registrar domain | Promotional prices vary | Check the renewal price before checkout | Simple path if you already use the DNS dashboard |
| Cloudflare Registrar | At-cost pricing where supported | Pricing and supported TLDs vary | Strong DNS, but not every TLD or bundled service is available |
| `*.vercel.app` subdomain | No separate domain purchase | Subject to Vercel account and plan terms | Fine for preview; less brand ownership |

Compare the current renewal price, transfer policy, and DNS controls before buying. The registrar and web host do not have to be the same company.

## DNS and deployment flow

```mermaid
flowchart LR
    Visitor[Visitor: mywebapp.com] --> DNS[Registrar DNS zone]
    DNS -->|A: 76.76.21.21| Apex[Apex domain]
    DNS -->|CNAME: cname.vercel-dns.com| WWW[www subdomain]
    Apex --> Vercel[Vercel edge and managed TLS]
    WWW --> Vercel
    Vercel --> App[React SPA and API routes]
```

## Step 1: Deploy the app

1. Push the `mywebapp` project to a Git provider.
2. In Vercel, import the repository and confirm the Vite build settings (`npm run build`, output directory `dist`).
3. Add the Supabase public configuration as deployment environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Deploy and verify the generated `*.vercel.app` URL before changing DNS.

Vercel builds do not read your local `.env.local`; configure variables separately for the Preview and Production environments as needed. Never put service-role, email, or AI provider secrets in `VITE_` variables.

## Step 2: Point your domain to Vercel

Add your domain in **Vercel → Project → Settings → Domains**. Vercel displays the records it expects; use those values if they differ from the examples below. In the registrar's DNS editor, remove conflicting parking records and add:

| Type | Host | Value | TTL |
| --- | --- | --- | --- |
| A | `@` | `76.76.21.21` | Auto |
| CNAME | `www` | `cname.vercel-dns.com` | Auto |

DNS changes can take time to propagate. Confirm the domain is verified in Vercel and that its certificate is active before sharing the URL. If your registrar or Vercel dashboard shows different values, follow the dashboard's domain-specific instructions.

## Step 3: Keep client-side routes working on refresh

Vite builds a single-page app. A route such as `/settings` works after React loads, but a direct browser request to that path needs to return the app entry point. Add this `vercel.json` at the repository root:

```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

The rewrite serves the SPA shell for client-side paths. Keep API routes under `/api/` and verify both a direct navigation to a frontend route and a request to each function after deployment.

:::tip[Checkpoint]
- [ ] The Vercel deployment works on its generated URL before DNS is changed.
- [ ] The apex and `www` DNS records match the values shown in your Vercel domain settings.
- [ ] The custom domain is verified and HTTPS is active.
- [ ] A nested client-side route still loads after a hard refresh.
- [ ] Domain renewal cost and auto-renewal settings are recorded.
:::

Next: [Part 4 — Set Up a Branded Mailbox and App Emails](/engineers-logbook/zero-to-one/custom-mailbox/).
