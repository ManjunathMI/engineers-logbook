import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap'; 
import mermaid from 'astro-mermaid';

export default defineConfig({
  // Crucial for GitHub Pages assets mapping
  base: '/engineers-logbook/',
  site: 'https://manjunathmi.github.io',  
  
  integrations: [
    mermaid({
      autoTheme: true,
    }),
    starlight({
      // Optimized for personal name search indexing
      title: "The Engineer's Logbook",
      description: "Production-grade playbooks, local AI configurations, and software engineering metrics curated by Manjunath Islampure.",
      favicon: './src/assets/mi_logo_BG_Rmvd.png',
      logo: {
        alt: "The Engineer's Logbook Brand Logo",
        src: './src/assets/mi_logo_BG_Rmvd.png',
      },
      head: [
        {
          tag: 'script',
          content: `
            if (!localStorage.getItem('starlight-theme')) {
              localStorage.setItem('starlight-theme', 'dark');
            }
            document.documentElement.dataset.theme = localStorage.getItem('starlight-theme') || 'dark';
          `,
          attrs: { is: 'inline' }
        },
        {
          tag: 'meta',
          attrs: {
            name: 'google-site-verification',
            content: 'UeDx17XI0CQx6xcTRKZe2uLZgWhsUGjFNaRWIRGvdlc'
          }
        }

      ],
      components: {
        Footer: './src/components/Footer.astro',
        SocialIcons: './src/components/SocialIcons.astro',
      },
      social: [
        { label: 'GitHub', icon: 'github', href: 'https://github.com/ManjunathMI/' },
        { label: 'LinkedIn', icon: 'linkedin', href: 'https://www.linkedin.com/in/manjunath-islampure/' },
        { label: '👤 About', icon: 'seti:makefile', href: 'https://manjunathmi.github.io/engineers-logbook/about/' },
      ],
      sidebar: [
        // ✅ About sits at top level, outside any group
        { label: '👤 About', link: 'about' },
        {
          label: 'Local AI Playbooks',
          items: [
            { label: 'oMLX & VS Code Setup', link: 'local-ai/omlx-setup' },
            { label: 'DeepSeek-R1 & Scaling', link: 'local-ai/deepseek-guide' },
            { label: 'Hardware Optimization', link: 'local-ai/finetune-omlx' },
          ],
        },
        {
          label: '🏗️ Web Engineering & SEO',
          items: [
            { label: 'Why Developers Need a Personal Site', link: 'web-eng/the-digital-home' },
            { label: 'The Zero-Budget SEO Blueprint', link: 'web-eng/zero-budget-traffic' },
            { label: 'Technical SEO Best Practices', link: 'web-eng/seo-best-practices' },
            { label: 'Git & Deployment Glitches', link: 'web-eng/git-deployment-glitches' },
          ],
        },
        {
          label: '🚀 Zero-to-One Web App',
          items: [
            { label: 'Building mywebapp from Scratch with Free AI', link: 'zero-to-one/zero-to-one-foundations' },
            { label: 'Zero-Cost Auth & Postgres with Supabase', link: 'zero-to-one/zero-cost-auth' },
            { label: 'Custom Domains, Hostinger Trade-Offs & Vercel Deployment', link: 'zero-to-one/custom-domain' },
            { label: 'Setting Up a Branded Mailbox & Automated App Emails', link: 'zero-to-one/custom-mailbox' },
            { label: 'Wiring Free AI Tools Directly Into mywebapp', link: 'zero-to-one/free-ai-capabilities' },
          ],
        },
      ],
    }),
    sitemap(), // Generates sitemap-index.xml for Google Search Console discovery
  ],
});
