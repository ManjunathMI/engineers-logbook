---
title: "Zero-Cost Auth & Postgres: Connecting Supabase to mywebapp"
description: "Why you should never hand-roll authentication, and how to wire Supabase's free PostgreSQL database and auth flow into mywebapp in minutes."
nav_order: 2
---

*By **Manjunath Islampure** • Engineer by Trade • Leader by Choice*

Early in my career, building a user login screen meant writing custom password-salting functions, managing session cookies manually, and praying nobody found a SQL injection loophole at 2 AM. Today, writing your own authentication for a new web app is like forging your own nails before building a bookshelf—it is a waste of energy and a massive security risk.

For **`mywebapp`**, we want real user accounts and a real relational database without paying monthly server bills. **Supabase** gives us an enterprise-grade PostgreSQL database with built-in authentication for **$0/month**. Let’s wire it up cleanly.

## 💡 Why This Matters in Production

- **Security Out of the Box:** Password hashing, JWT token refreshes, and email verification are handled by battle-tested infrastructure.
- **Row-Level Security (RLS):** Even though your frontend talks directly to Supabase, PostgreSQL policies ensure User A can never read or overwrite User B's rows.
- **Zero Backend Boilerplate:** You don't need to build an Express or Java Spring server just to save user form entries.

## 🏗 Authentication & Data Flow

```mermaid
sequenceDiagram
    participant U as User (mywebapp)
    participant S as Supabase Auth
    participant DB as Postgres (RLS Enabled)
    U->>S: Sign Up / Log In (Email + Password)
    S-->>U: Returns Session JWT
    U->>DB: Fetch My Records (Bearer JWT)
    DB->>DB: Check auth.uid() == user_id
    DB-->>U: Return Authorized Data Only
```

## 🛠 Step 1: Spin Up Your Free Supabase Project

1. Go to **supabase.com**, sign in with GitHub, and click **New Project**.
2. Name it `mywebapp`, generate a strong database password, and pick the region closest to your users (for example, Mumbai `ap-south-1`).
3. Once provisioned, go to **Project Settings → API** and copy two strings:
   - **Project URL**
   - **anon / public key**

## 🔌 Step 2: Clean Client Setup in `mywebapp`

Create a `.env.local` file in your project root so your keys never get committed to GitHub:

```env
VITE_SUPABASE_URL=https://supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

Install the Supabase SDK in your terminal:

```bash
npm install @supabase/supabase-js
```

Create a single, clean helper file at `src/lib/supabaseClient.js`:

```javascript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

## ⚡ Step 3: Drop-In Auth Functions

Keep your authentication logic isolated from your UI buttons. Create `src/lib/auth.js`:

```javascript
import { supabase } from './supabaseClient';

export async function signUpUser(email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  return data;
}

export async function signInUser(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
```

## 🛑 The One Caveat to Remember

On Supabase’s free tier, if your app receives **zero database traffic for 7 consecutive days**, Supabase pauses the project to save resources. You can unpause it with one click in their dashboard, or set up a lightweight weekly ping while you are actively testing.
