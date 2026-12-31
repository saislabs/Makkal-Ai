import type { Metadata } from "next";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = await ServiceRepository.getBySlug(slug);
  if (!service || service.status !== "published") {
    return buildSeoMetadata({
      path: `/services/${slug}`,
      titleEn: "Service Verification Pending",
      titleTa: "சேவை சரிபார்ப்பு நிலுவையில்",
      descEn: "This government service guide is currently undergoing administrative verification.",
      descTa: "இந்த அரசு சேவை வழிகாட்டி நிர்வாக சரிபார்ப்பில் உள்ளது.",
      noindex: true,
    });
  }

  return buildSeoMetadata({
    path: `/services/${service.slug}`,
    titleEn: `${service.title_en} (${service.title_ta}) – Eligibility, Documents & Apply`,
    titleTa: `${service.title_ta} (${service.title_en}) – தகுதி, ஆவணங்கள் & விண்ணப்பம்`,
    descEn: service.short_desc_en || service.detailed_desc_en,
    descTa: service.short_desc_ta || service.detailed_desc_ta,
    seo: service.seo,
    type: "article",
  });
}

export default function ServiceDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
