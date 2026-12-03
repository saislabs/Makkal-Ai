# MAKKAL AI – Backend Integration Audit Report
**Date:** November 2026  
**Auditor:** Principal Backend Engineer & Firebase Architect  
**Platform:** MAKKAL AI – Tamil Nadu Public Service AI Assistant  
**Tagline:** Discover. Understand. Access.

---

## 1. Executive Summary

This audit assesses the existing frontend codebase of MAKKAL AI to establish the backend integration roadmap. The current frontend is built on **Next.js 14 (App Router)** with **TypeScript**, **Tailwind CSS**, and **Zod**. The UI and UX are fully developed, navigable across 26 routes, and validated with mock data stores.

The backend implementation will connect this frontend to **Firebase Cloud Firestore**, **Firebase Authentication**, **Firebase Storage**, and **Google Gemini API** through Next.js Route Handlers (`app/api/...`), completely replacing hardcoded mock mutations with secure, production-grade endpoints while preserving all existing UI layouts, styling, and bilingual behavior.

---

## 2. Inventory of Frontend Routes & Components

### 2.1 Public Citizen Routes
- `/` – Homepage: Hero section with Tamil search bar, 6 Quick Access categories, Popular Services grid, Verified Trust section, and GovTech footer.
- `/services` – Service Catalog: Search input, Category filter, Department filter, Fee filter, Pagination, and `EmptyState`.
- `/services/[slug]` – Service Walkthrough: Bilingual metadata, 3-tab layout (Detailed Steps, Eligibility Criteria, Required Documents), Official Government URL button, `SourceCitation`, and Related Services.
- `/schemes` – Welfare Schemes: Keyword search, department filtering, benefit cards, and target audience indicators.
- `/assistant` – Conversational AI Assistant: Dual-pane interface with session history sidebar, voice input button, suggested questions, message stream, `SourceCitation`, feedback controls (Thumbs up/down, copy), and demo disclaimer.
- `/about` – Civic initiative overview, 3-pillar philosophy, and Independent Platform Notice.
- `/help` – Emergency & Department Helpline directory (1100, 181, 1551, etc.), CAN registration walkthrough, and interactive FAQ accordion.

### 2.2 Admin Portal Routes
- `/admin/login` – Administrator login form validated with Zod & React Hook Form.
- `/admin/dashboard` (and `/admin`) – Metric cards (Total Services, Published, Drafts, Pending, Schemes, Feedback), Recharts user growth area chart, and recent audit activity feed.
- `/admin/services` – Services management table with status filter, search, publish/unpublish toggle, archival confirmation modal, and `ServiceEditorModal` with Zod validation.
- `/admin/schemes` – Public scheme rules, benefit definitions, and official portal links.
- `/admin/categories` – Service taxonomy and category counts.
- `/admin/departments` – Government department directory.
- `/admin/documents` – Standardized proof checklist (formats, size limits).
- `/admin/guides` – Step-by-step procedural walkthrough catalog.
- `/admin/sources` – Government portal feed monitoring and live audit ping simulation.
- `/admin/knowledge-base` – AI grounding corpus, query patterns, and language targeting.
- `/admin/feedback` – Citizen feedback review, rating distribution, and resolution toggles.
- `/admin/analytics` – Traffic growth and service search query analytics.
- `/admin/audit-logs` – Chronological audit trail of all administrative actions.
- `/admin/settings` – Platform governance parameters, helpline numbers, and audit cell credentials.

---

## 3. Existing Mock Data Stores & Models

Located in `src/data/mock/` and `src/lib/data/`:
1. `services.ts` – 10 rich, realistic Tamil Nadu public services (Income Certificate, Community Certificate, Aadhaar Guidance, PAN Card, Education Scholarships, Agriculture/Uzhavan, Employment, Healthcare/CMCHIS, Women Welfare/KMUT, Patta Chitta).
2. `schemes.ts` – Flagship schemes (KMUT ₹1,000, Pudhumai Penn, Tamil Pudhalvan, Illam Thedi Kalvi).
3. `categories.ts` – 6 categories with bilingual labels, icons, and colors.
4. `admin-mock.ts` – KPIs, User Growth monthly series, recent activities, government sources, and citizen feedback list.
5. `ai-knowledge.ts` – Suggested queries and deterministic grounding response rules.

---

## 4. User Interactions & Forms Requiring Backend Integration

| Form / Interaction | Existing Frontend Handler | Target Backend API Route | Data Validation / Schema |
|---|---|---|---|
| Admin Login | Local storage session flag | `POST /api/auth/login` | `adminLoginSchema` (email, password) |
| Admin Logout | Local storage clear | `POST /api/auth/logout` | Session cookie invalidation |
| Citizen Feedback Submission | Local state timeout modal | `POST /api/public/feedback` | `feedbackSchema` (name, contact, topic, text, rating) |
| Create / Edit Service | Local state array update | `POST /api/admin/services`<br>`PUT /api/admin/services/[id]` | `serviceFormSchema` (bilingual fields, fee, steps, docs) |
| Publish / Unpublish Service | Local state toggle | `PATCH /api/admin/services/[id]/publish` | Admin permission & verification check |
| Archive Service | Local state status filter | `DELETE /api/admin/services/[id]` | Soft delete / set `status: "archived"` |
| AI Assistant Chat | Static rule matching in `ai-knowledge.ts` | `POST /api/ai/chat`<br>`GET /api/ai/history` | Gemini RAG + Firestore Knowledge Base |
| Government Source Audit | Simulated timeout | `POST /api/admin/sources/[id]/audit` | URL health check & last audited timestamp |

---

## 5. Missing Backend Infrastructure to Implement

1. **Firebase Client & Admin Configuration**:
   - `lib/firebase/config.ts`: Client configuration using env vars.
   - `lib/firebase/client.ts`: Client Firestore, Auth, and Storage instances.
   - `lib/firebase/admin.ts`: Admin SDK initialization with service account or Application Default Credentials.
   - `lib/firebase/auth.ts`: Server-side token and session verification.
2. **Firestore Database Layer**:
   - 16 collections (`services`, `schemes`, `categories`, `departments`, `documents`, `applicationGuides`, `governmentSources`, `knowledgeBase`, `feedback`, `auditLogs`, `systemSettings`, `adminUsers`, `users`, `aiConversations`, `aiMessages`, `aiFeedback`).
   - Repository pattern for data access (`lib/repositories/`).
   - Seeding utility to populate Firestore with the verified Tamil Nadu dataset.
3. **Authentication & Authorization**:
   - Role-Based Access Control (`SUPER_ADMIN`, `ADMIN`, `EDITOR`).
   - HTTP-only session cookies and Next.js middleware protection.
4. **Verification Workflow**:
   - Status pipeline: `DRAFT` → `PENDING_VERIFICATION` → `VERIFIED` → `PUBLISHED`.
   - Immutable audit log entries on state changes.
5. **Gemini RAG Engine**:
   - Server-side Gemini API integration via `@google/generative-ai`.
   - Context retrieval from Firestore verified records.
   - Guardrails against hallucinations and prompt injection.
6. **Security Rules & Storage**:
   - `firestore.rules` (Default deny, role checks).
   - `storage.rules` (Type/size limits).

---

## 6. Preservation Guarantee

- No frontend layouts, pages, or Tailwind styles will be deleted or rewritten.
- All client components will be connected via clean `fetch()` or custom hooks (`useServices`, `useSchemes`, `useAIChat`).
- A transparent local fallback is built into the repositories so that if Firebase credentials are not yet provisioned in a new environment, the system gracefully falls back to verified seed data without throwing runtime 500 crashes.
