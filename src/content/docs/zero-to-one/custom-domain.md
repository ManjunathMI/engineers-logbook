---
title: "Shipping to Production: Connecting a Hostinger Domain to Vercel"
description: "An honest look at 'free domain' offers on Hostinger, registrar trade-offs, and the exact DNS records needed to point your domain to Vercel."
nav_order: 2
---

*By **Manjunath Islampure** • Engineer by Trade • Leader by Choice • AI Learner by Curiosity*

The domain purchase that looks cheapest on checkout day can become the most expensive surprise in Year 2. Introductory pricing, bundled hosting you never use, and auto-renewal terms are easy to miss when you are eager to launch. A domain is an asset you renew and manage—not just a line of DNS configuration.

Once `mywebapp` works locally and its data is protected, deployment should be boring and reversible. We will deploy from Git, connect the registrar's DNS to Vercel, and verify that App Router routes continue to work when a nested URL is opened directly or refreshed.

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
    Visitor[Visitor: mywebapp.com] --> DNS[Hostinger DNS zone]
    DNS -->|A: 76.76.21.21| Apex[Apex domain]
    DNS -->|CNAME: cname.vercel-dns.com| WWW[www subdomain]
    Apex --> Vercel[Vercel edge and managed TLS]
    WWW --> Vercel
    Vercel --> App[Next.js App Router pages and route handlers]
```

## Step 1: Deploy the app

1. Push the `mywebapp` project to a Git provider.
2. In Vercel, import the repository. Vercel auto-detects Next.js; keep the default build settings unless your project has a specific requirement.
3. Add the Supabase public configuration as deployment environment variables: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Deploy and verify the generated `*.vercel.app` URL before changing DNS.

Vercel builds do not read your local `.env.local`; configure variables separately for the Preview and Production environments as needed. Never put service-role, email, or AI provider secrets in `NEXT_PUBLIC_` variables.

## Step 2: Point Hostinger DNS to Vercel

Use Hostinger hPanel as the primary DNS example: add your domain in **Vercel → Project → Settings → Domains**, then open **Hostinger hPanel → Domains → DNS / Nameservers**. Vercel displays the records it expects; use those values if they differ from the Hostinger records below. Remove conflicting parking records and add:

| Type | Host | Value | TTL |
| --- | --- | --- | --- |
| A (apex) | `@` | `76.76.21.21` | Auto |
| CNAME (`www`) | `www` | `cname.vercel-dns.com` | Auto |

DNS changes can take time to propagate. Confirm the domain is verified in Vercel and that its certificate is active before sharing the URL. If your registrar or Vercel dashboard shows different values, follow the dashboard's domain-specific instructions.

## Step 3: Verify App Router routes and HTTPS

Next.js App Router serves each route directly, so a valid nested or dynamic route should continue to work after a hard refresh without a SPA rewrite. Add a nested route such as `app/settings/page.tsx` or a dynamic route such as `app/projects/[projectId]/page.tsx`, deploy, and verify that route by opening its URL directly and refreshing the page.

Vercel provisions TLS certificates for configured domains automatically. Choose the apex domain as the primary domain in **Project → Settings → Domains**; Vercel redirects the `www` alias to that primary domain once both are configured. Verify HTTPS, the redirect destination, and a hard refresh of nested and dynamic routes after deployment.

:::tip[Checkpoint]
- [ ] The Vercel deployment works on its generated URL before DNS is changed.
- [ ] The apex and `www` DNS records match the values shown in your Vercel domain settings.
- [ ] The custom domain is verified.
- [ ] Nested and dynamic App Router routes load after direct navigation and hard refresh.
- [ ] HTTPS is active and `www` redirects to the configured apex primary domain.
- [ ] Domain renewal cost and auto-renewal settings are recorded.
:::

Next: [Part 4 — Set Up a Branded Mailbox and App Emails](/engineers-logbook/zero-to-one/custom-mailbox/).
