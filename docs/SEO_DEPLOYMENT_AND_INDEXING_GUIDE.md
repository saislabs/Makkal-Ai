# MAKKAL AI – SEO Deployment, Search Console & Indexing Guide

## 1. Environment Variables Setup

Set the following variables in `.env.local` (staging/local) and Vercel Production Environment:

```env
NEXT_PUBLIC_SITE_URL=https://makkal-ai.vercel.app
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
NEXT_PUBLIC_GSC_VERIFICATION=your-google-site-verification-token
NEXT_PUBLIC_BING_VERIFICATION=your-bing-msvalidate-token
```

- `NEXT_PUBLIC_GSC_VERIFICATION` injects `<meta name="google-site-verification" ... />` on all public routes via `src/app/layout.tsx`.
- `NEXT_PUBLIC_BING_VERIFICATION` injects `<meta name="msvalidate.01" ... />`.
- `NEXT_PUBLIC_GA_MEASUREMENT_ID` activates anonymized Google Analytics 4 tracking (`gtag.js`).

---

## 2. Sitemap Index & Segmented Sitemaps

MAKKAL AI serves an XML Sitemap Index and 6 segmented child sitemaps:

| Endpoint | Contents |
|---|---|
| `/sitemap.xml` | Master Sitemap Index referencing all 6 child sitemaps |
| `/sitemap-services.xml` | Published Tamil Nadu Government Services (`/`, `/ta`, `/en`) |
| `/sitemap-schemes.xml` | Published Welfare Schemes (`/`, `/ta`, `/en`) |
| `/sitemap-jobs.xml` | Active Government Jobs only (excludes expired/draft jobs) |
| `/sitemap-scholarships.xml` | Published Student Scholarships |
| `/sitemap-guides.xml` | Core pages + Application Guides + Required Document Checklists |
| `/sitemap-districts.xml` | District Landing Pages + Verified Approved CSC Centre District Pages |

**Excluded from Sitemaps & `robots.txt`:**
- `/admin/*`, `/csc/*`, `/api/*`, `/book`, `/track`, query-parameter URLs (`/services?*`, `/jobs?*`), drafts, pending services, and `noindex` overrides.

---

## 3. Google Search Console & Bing Webmaster Submission

1. Deploy the latest build to production (`NEXT_PUBLIC_SITE_URL` matching your live domain).
2. Open **Google Search Console** → Add Property → Verify using the HTML Meta Tag (`NEXT_PUBLIC_GSC_VERIFICATION`) or DNS TXT record.
3. Navigate to **Indexing → Sitemaps** and submit:
   - `sitemap.xml`
4. Optionally inspect key `/ta/...` and `/en/...` URLs using **URL Inspection → Test Live URL** to confirm:
   - `200 OK` SSR HTML response
   - Valid `hreflang="ta-IN"`, `hreflang="en-IN"`, `hreflang="x-default"`
   - Valid Rich Results (`BreadcrumbList`, `GovernmentService`, `Article`/`NewsArticle`, `JobPosting` for active jobs only, `FAQPage`, `LocalBusiness`).
5. Open **Bing Webmaster Tools** → Verify with `NEXT_PUBLIC_BING_VERIFICATION` → Submit `sitemap.xml`.

---

## 4. SEO & AEO Testing Checklist

- [ ] `/ta/...` and `/en/...` pages return HTTP `200` with matching `<link rel="canonical">` and `hreflang` alternates.
- [ ] Invalid `/fr/...` or unknown `/jobs/nonexistent` returns HTTP `404`.
- [ ] Pending verification services return `403` detail block and `noindex` metadata.
- [ ] Expired/closed jobs (`status !== "active"` or past `end_date`) show closure notice and **omit `JobPosting` JSON-LD** and `/sitemap-jobs.xml` entry.
- [ ] Local CSC pages (`/csc-centres/[district]`) list ONLY Admin-approved real centres and return `404` when a district has zero verified centres.
- [ ] Admin SEO CMS (`/admin/seo`) updates SEO titles, descriptions, canonicals, keywords, `noindex`, and job expiry status cleanly.
