import type { Metadata } from "next";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = await ServiceRepository.getBySlug(slug);
  if (!service || service.status !== "published") {
    return {
      title: "Service Guide",
      alternates: { canonical: `/services/${slug}` },
    };
  }

  return {
    title: `${service.title_en} (${service.title_ta})`,
    description: service.short_desc_en || service.detailed_desc_en,
    alternates: { canonical: `/services/${service.slug}` },
    openGraph: {
      title: `${service.title_en} | MAKKAL AI`,
      description: service.short_desc_en || service.detailed_desc_en,
      url: `/services/${service.slug}`,
    },
  };
}

export default function ServiceDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
