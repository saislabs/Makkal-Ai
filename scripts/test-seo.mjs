import assert from "node:assert/strict";
import { buildSeoMetadata } from "../src/lib/seo/metadata";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildGovernmentServiceSchema,
  buildJobPostingSchema,
} from "../src/lib/seo/schema";
import { SeoContentRepository } from "../src/lib/repositories/seoContentRepository";
import { GET as getSitemapIndex } from "../src/app/sitemap.xml/route";
import { GET as getJobsSitemap } from "../src/app/sitemap-jobs.xml/route";
import { GET as getServicesSitemap } from "../src/app/sitemap-services.xml/route";
import { GET as getDistrictsSitemap } from "../src/app/sitemap-districts.xml/route";
import robots from "../src/app/robots";

async function run() {
  console.log("\n=== MAKKAL AI – SEO, AEO & Multilingual Verification Suite ===");

  // 1. Metadata & hreflang tests
  const taMeta = buildSeoMetadata({
    path: "/services/income-certificate",
    locale: "ta",
    prefixedLocaleRoute: true,
    titleEn: "Income Certificate",
    titleTa: "வருமானச் சான்றிதழ்",
    descEn: "English desc",
    descTa: "தமிழ் விளக்கம்",
  });
  assert.equal(taMeta.title, "வருமானச் சான்றிதழ்");
  assert.ok(String(taMeta.alternates?.canonical).endsWith("/ta/services/income-certificate"));
  assert.ok(String(taMeta.alternates?.languages?.["ta-IN"]).endsWith("/ta/services/income-certificate"));
  assert.ok(String(taMeta.alternates?.languages?.["en-IN"]).endsWith("/en/services/income-certificate"));
  assert.ok(String(taMeta.alternates?.languages?.["x-default"]).endsWith("/services/income-certificate"));
  console.log("✔ Multilingual metadata, canonical, and hreflang (ta-IN, en-IN, x-default)");

  // 2. SEO Admin override test
  const overridden = buildSeoMetadata({
    path: "/services/income-certificate",
    locale: "en",
    titleEn: "Default Title",
    titleTa: "Default TA",
    descEn: "Default desc",
    descTa: "Default TA desc",
    seo: {
      seo_title_en: "Custom Admin SEO Title",
      meta_description_en: "Custom Admin Meta Description",
      noindex: true,
    },
  });
  assert.equal(overridden.title, "Custom Admin SEO Title");
  assert.equal(overridden.description, "Custom Admin Meta Description");
  assert.deepEqual(overridden.robots, { index: false, follow: false });
  console.log("✔ Admin SEO title/description overrides & noindex directive");

  // 3. JobPosting JSON-LD strictly omitted for expired/closed vacancies
  const jobs = await SeoContentRepository.listJobs(false);
  const activeJob = jobs.find((j) => j.status === "active");
  const expiredJob = jobs.find((j) => j.status === "expired");
  assert.ok(activeJob, "Expected an active sample job");
  assert.ok(expiredJob, "Expected an expired sample job");

  if (!activeJob || !expiredJob) throw new Error("Missing sample jobs");

  const activeSchema = buildJobPostingSchema(activeJob, "en", `/jobs/${activeJob.slug}`);
  const expiredSchema = buildJobPostingSchema(expiredJob, "en", `/jobs/${expiredJob.slug}`);
  assert.equal(activeSchema?.["@type"], "JobPosting");
  assert.equal(expiredSchema, null, "Expired job MUST NOT emit JobPosting JSON-LD");
  console.log("✔ JobPosting schema active for open vacancies & removed on expiry");

  // 4. Breadcrumb, GovernmentService & FAQ schemas
  const bc = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Jobs", url: "/jobs" },
  ]);
  assert.equal(bc["@type"], "BreadcrumbList");
  const faq = buildFaqSchema(activeJob.faqs, "ta");
  assert.equal(faq?.["@type"], "FAQPage");
  assert.equal(buildFaqSchema([], "en"), null);
  console.log("✔ BreadcrumbList & conditional FAQPage structured data");

  // 5. Segmented XML sitemaps & robots.txt exclusion checks
  const indexXml = await (await getSitemapIndex()).text();
  assert.ok(indexXml.includes("/sitemap-services.xml"));
  assert.ok(indexXml.includes("/sitemap-jobs.xml"));
  assert.ok(indexXml.includes("/sitemap-districts.xml"));

  const jobsXml = await (await getJobsSitemap()).text();
  assert.ok(jobsXml.includes(activeJob.slug));
  assert.ok(!jobsXml.includes(expiredJob.slug), "Expired job must be excluded from sitemap-jobs.xml");

  const servicesXml = await (await getServicesSitemap()).text();
  assert.ok(servicesXml.includes("/ta/services/income-certificate"));
  assert.ok(servicesXml.includes("/en/services/income-certificate"));

  const districtsXml = await (await getDistrictsSitemap()).text();
  assert.ok(districtsXml.includes("/districts/tiruvannamalai"));
  assert.ok(districtsXml.includes("/csc-centres/chennai"));

  const robotsFn = typeof robots === "function" ? robots : robots.default;
  const robotsConfig = robotsFn();
  const disallowList = Array.isArray(robotsConfig.rules)
    ? robotsConfig.rules[0]?.disallow || []
    : robotsConfig.rules.disallow || [];
  assert.ok(Array.isArray(disallowList) && disallowList.includes("/admin/*"));
  assert.ok(Array.isArray(disallowList) && disallowList.includes("/csc/*"));
  assert.ok(Array.isArray(disallowList) && disallowList.includes("/book"));
  console.log("✔ Segmented XML sitemaps & robots.txt private-route exclusions");

  console.log("\nALL SEO, AEO & MULTILINGUAL CHECKS PASSED! 🎉\n");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
