"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { serviceFormSchema, ServiceFormValues } from "@/lib/validations/schemas";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/shared/FormField";
import { GovernmentService, DocumentRequirement, ServiceCategory } from "@/types/service";
import { CORE_SERVICE_CATEGORIES, filterCustomAdminCategories } from "@/lib/services/category-taxonomy";
import { notifyAdminCatalogUpdated } from "@/lib/admin/broadcast-sync";
import { AlertCircle, Plus, Trash2 } from "lucide-react";

interface ServiceEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  service?: GovernmentService | null;
  onSave: (savedService: GovernmentService) => void;
}

export const ServiceEditorModal: React.FC<ServiceEditorModalProps> = ({
  isOpen,
  onClose,
  service,
  onSave,
}) => {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [eligibilityEnText, setEligibilityEnText] = useState("");
  const [eligibilityTaText, setEligibilityTaText] = useState("");
  const [ageCriteria, setAgeCriteria] = useState("");
  const [incomeCriteria, setIncomeCriteria] = useState("");
  const [requiredDocs, setRequiredDocs] = useState<DocumentRequirement[]>([]);
  const [adminCategories, setAdminCategories] = useState<ServiceCategory[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    fetch("/api/admin/categories", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j?.success && Array.isArray(j.data)) {
          setAdminCategories(j.data);
        }
      })
      .catch(() => {});
  }, [isOpen]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema) as any,
    defaultValues: {
      title_en: "",
      title_ta: "",
      department_en: "Revenue and Disaster Management Department",
      department_ta: "வருவாய் மற்றும் பேரிடர் மேலாண்மைத் துறை",
      category_id: "services",
      short_desc_en: "",
      short_desc_ta: "",
      detailed_desc_en: "",
      detailed_desc_ta: "",
      fee_amount: 60,
      fee_en: "₹60 (Online / e-Sevai)",
      fee_ta: "₹60 (ஆன்லைன் / இ-சேவை)",
      processing_time_en: "15 Working Days",
      processing_time_ta: "15 வேலை நாட்கள்",
      official_url: "https://www.tnesevai.tn.gov.in",
      source_reference: "Tamil Nadu Citizen Charter",
      status: "pending_verification",
    },
  });

  useEffect(() => {
    setSubmitError(null);
    if (service) {
      setEligibilityEnText((service.eligibility_en || []).join("\n"));
      setEligibilityTaText((service.eligibility_ta || []).join("\n"));
      setAgeCriteria(service.age_criteria || "");
      setIncomeCriteria(service.income_criteria || "");
      setRequiredDocs(
        Array.isArray(service.required_documents)
          ? service.required_documents.map((d) => ({ ...d }))
          : []
      );
      reset({
        title_en: service.title_en,
        title_ta: service.title_ta,
        department_en: service.department_en,
        department_ta: service.department_ta,
        category_id: service.category_id,
        short_desc_en: service.short_desc_en,
        short_desc_ta: service.short_desc_ta,
        detailed_desc_en: service.detailed_desc_en,
        detailed_desc_ta: service.detailed_desc_ta,
        fee_amount: service.fee_amount,
        fee_en: service.fee_en,
        fee_ta: service.fee_ta,
        processing_time_en: service.processing_time_en,
        processing_time_ta: service.processing_time_ta,
        official_url: service.official_url,
        source_reference: service.source_reference,
        status: service.status,
      });
    } else {
      setEligibilityEnText("Permanent resident of Tamil Nadu");
      setEligibilityTaText("தமிழ்நாட்டில் நிரந்தரமாக வசிப்பவராக இருத்தல்");
      setAgeCriteria("");
      setIncomeCriteria("");
      setRequiredDocs([
        {
          id: `doc-${Date.now()}`,
          name_en: "Aadhaar Card",
          name_ta: "ஆதார் அட்டை",
          mandatory: true,
          description_en: "Clear PDF/JPEG copy under 200KB",
          description_ta: "200KB-க்குள் தெளிவான நகல்",
        },
      ]);
      reset({
        title_en: "",
        title_ta: "",
        department_en: "Revenue and Disaster Management Department",
        department_ta: "வருவாய் மற்றும் பேரிடர் மேலாண்மைத் துறை",
        category_id: "services",
        short_desc_en: "",
        short_desc_ta: "",
        detailed_desc_en: "",
        detailed_desc_ta: "",
        fee_amount: 60,
        fee_en: "₹60",
        fee_ta: "₹60",
        processing_time_en: "15 Working Days",
        processing_time_ta: "15 வேலை நாட்கள்",
        official_url: "https://www.tnesevai.tn.gov.in",
        source_reference: "Tamil Nadu Government Gazette",
        status: "pending_verification",
      });
    }
  }, [service, isOpen, reset]);

  const onSubmit = async (data: ServiceFormValues) => {
    setSubmitError(null);
    try {
      const url = service?.id ? `/api/admin/services/${service.id}` : "/api/admin/services";
      const method = service?.id ? "PUT" : "POST";

      const feeEn =
        data.fee_en?.trim() && (!service || data.fee_amount === service.fee_amount || data.fee_en !== service.fee_en)
          ? data.fee_en.trim()
          : data.fee_amount === 0
          ? "FREE"
          : `₹${data.fee_amount}`;
      const feeTa =
        data.fee_ta?.trim() && (!service || data.fee_amount === service.fee_amount || data.fee_ta !== service.fee_ta)
          ? data.fee_ta.trim()
          : data.fee_amount === 0
          ? "இலவசம்"
          : `₹${data.fee_amount}`;

      const parsedEligEn = eligibilityEnText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2);
      const parsedEligTa = eligibilityTaText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2);

      const cleanedDocs = requiredDocs
        .filter((d) => d.name_en.trim() && d.name_ta.trim())
        .map((d, idx) => ({
          id: d.id || `doc-${idx + 1}`,
          name_en: d.name_en.trim(),
          name_ta: d.name_ta.trim(),
          mandatory: Boolean(d.mandatory),
          description_en: d.description_en?.trim() || "",
          description_ta: d.description_ta?.trim() || "",
        }));

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          fee_en: feeEn,
          fee_ta: feeTa,
          ...(ageCriteria.trim() ? { age_criteria: ageCriteria.trim() } : {}),
          ...(incomeCriteria.trim() ? { income_criteria: incomeCriteria.trim() } : {}),
          ...(cleanedDocs.length > 0 ? { required_documents: cleanedDocs } : {}),
          ...(parsedEligEn.length > 0 ? { eligibility_en: parsedEligEn } : {}),
          ...(parsedEligTa.length > 0 ? { eligibility_ta: parsedEligTa } : {}),
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.message || "Failed to persist service record");
      }

      notifyAdminCatalogUpdated("services");
      onSave(json.data);
      onClose();
    } catch (err: any) {
      setSubmitError(err?.message || "Could not save service. Please check inputs and permissions.");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      badge="Admin Catalog Editor"
      title={service ? "Edit Government Service" : "Add Government Service"}
      description="All records require source verification before public release."
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6">
        {submitError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 font-semibold flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Bilingual Titles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Service Title (English)" required error={errors.title_en?.message}>
            <Input {...register("title_en")} placeholder="e.g. Income Certificate" />
          </FormField>

          <FormField label="Service Title (Tamil)" required error={errors.title_ta?.message}>
            <Input {...register("title_ta")} placeholder="எ.கா. வருமானச் சான்றிதழ்" />
          </FormField>
        </div>

        {/* Departments & Category */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField label="Department (English)" required error={errors.department_en?.message}>
            <Input {...register("department_en")} />
          </FormField>

          <FormField label="Department (Tamil)" required error={errors.department_ta?.message}>
            <Input {...register("department_ta")} />
          </FormField>

          <FormField label="Category" required error={errors.category_id?.message}>
            <select
              {...register("category_id")}
              className="w-full min-h-[48px] sm:min-h-[52px] px-4 rounded-xl border border-slate-300 text-base font-semibold text-[#172B4D] bg-white focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
            >
              {CORE_SERVICE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.num}. {c.title_en} ({c.title_ta})
                </option>
              ))}
              {filterCustomAdminCategories(adminCategories).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  ★ {cat.name_en} {cat.name_ta ? `(${cat.name_ta})` : ""}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        {/* Short Summaries */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Short Summary (English)" required error={errors.short_desc_en?.message}>
            <textarea
              {...register("short_desc_en")}
              rows={3}
              className="w-full min-h-[92px] rounded-xl border border-slate-300 p-3.5 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
            />
          </FormField>

          <FormField label="Short Summary (Tamil)" required error={errors.short_desc_ta?.message}>
            <textarea
              {...register("short_desc_ta")}
              rows={3}
              className="w-full min-h-[92px] rounded-xl border border-slate-300 p-3.5 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
            />
          </FormField>
        </div>

        {/* Detailed Descriptions (EN + TA) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Detailed Description (English)" required error={errors.detailed_desc_en?.message}>
            <textarea
              {...register("detailed_desc_en")}
              rows={3}
              placeholder="Detailed procedure & citizen scope (min 20 chars)"
              className="w-full min-h-[104px] rounded-xl border border-slate-300 p-3.5 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
            />
          </FormField>

          <FormField label="Detailed Description (Tamil)" required error={errors.detailed_desc_ta?.message}>
            <textarea
              {...register("detailed_desc_ta")}
              rows={3}
              placeholder="விரிவான தமிழ் விளக்கம் (குறைந்தது 10 எழுத்துகள்)"
              className="w-full min-h-[104px] rounded-xl border border-slate-300 p-3.5 text-base text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
            />
          </FormField>
        </div>

        {/* Fees & Processing Time */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField label="Statutory Fee (₹)" required error={errors.fee_amount?.message}>
            <Input type="number" {...register("fee_amount")} />
          </FormField>

          <FormField label="Processing Time (EN)" required error={errors.processing_time_en?.message}>
            <Input {...register("processing_time_en")} placeholder="15 Working Days" />
          </FormField>

          <FormField label="Processing Time (TA)" required error={errors.processing_time_ta?.message}>
            <Input {...register("processing_time_ta")} placeholder="15 வேலை நாட்கள்" />
          </FormField>
        </div>

        {/* Fee Labels & Eligibility Criteria */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Fee Display Text (English)" error={errors.fee_en?.message}>
            <Input {...register("fee_en")} placeholder="e.g. ₹60 (Online / e-Sevai)" />
          </FormField>
          <FormField label="Fee Display Text (Tamil)" error={errors.fee_ta?.message}>
            <Input {...register("fee_ta")} placeholder="e.g. ₹60 (ஆன்லைன் / இ-சேவை)" />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Eligibility Criteria (EN, one per line)">
            <textarea
              value={eligibilityEnText}
              onChange={(e) => setEligibilityEnText(e.target.value)}
              rows={3}
              aria-label="Eligibility Criteria in English (one rule per line)"
              className="w-full min-h-[104px] rounded-xl border border-slate-300 p-3.5 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
            />
          </FormField>
          <FormField label="Eligibility Criteria (TA, one per line)">
            <textarea
              value={eligibilityTaText}
              onChange={(e) => setEligibilityTaText(e.target.value)}
              rows={3}
              aria-label="Eligibility Criteria in Tamil (one rule per line)"
              className="w-full min-h-[104px] rounded-xl border border-slate-300 p-3.5 text-base text-[#172B4D] focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
            />
          </FormField>
        </div>

        {/* Age & Income Criteria */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Age Criteria (for Eligibility Poll)">
            <Input
              value={ageCriteria}
              onChange={(e) => setAgeCriteria(e.target.value)}
              placeholder="e.g. 18 years and above"
            />
          </FormField>
          <FormField label="Income Criteria (for Eligibility Poll)">
            <Input
              value={incomeCriteria}
              onChange={(e) => setIncomeCriteria(e.target.value)}
              placeholder="e.g. Family income under ₹2,50,000/year"
            />
          </FormField>
        </div>

        {/* Admin Required Documents Builder */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#F4F8FD] border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-extrabold text-[#07152D]">
                Required Documents Checklist (Shown to Customers)
              </div>
              <div className="text-xs text-slate-500">
                Add mandatory & optional documents citizens see when tapping this service
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setRequiredDocs((prev) => [
                  ...prev,
                  {
                    id: `doc-${Date.now()}-${prev.length + 1}`,
                    name_en: "",
                    name_ta: "",
                    mandatory: true,
                    description_en: "",
                    description_ta: "",
                  },
                ])
              }
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#07152D] hover:bg-[#102A56] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Document</span>
            </button>
          </div>

          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {requiredDocs.map((doc, idx) => (
              <div
                key={doc.id || idx}
                className="p-3 rounded-xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
              >
                <input
                  type="text"
                  placeholder="Document Name (EN)"
                  value={doc.name_en}
                  onChange={(e) => {
                    const v = e.target.value;
                    setRequiredDocs((prev) =>
                      prev.map((d, i) => (i === idx ? { ...d, name_en: v } : d))
                    );
                  }}
                  className="sm:col-span-4 min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-[#172B4D]"
                />
                <input
                  type="text"
                  placeholder="ஆவணப் பெயர் (தமிழ்)"
                  value={doc.name_ta}
                  onChange={(e) => {
                    const v = e.target.value;
                    setRequiredDocs((prev) =>
                      prev.map((d, i) => (i === idx ? { ...d, name_ta: v } : d))
                    );
                  }}
                  className="sm:col-span-4 min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-[#172B4D]"
                />
                <input
                  type="text"
                  placeholder="Scan note / spec"
                  value={doc.description_en}
                  onChange={(e) => {
                    const v = e.target.value;
                    setRequiredDocs((prev) =>
                      prev.map((d, i) => (i === idx ? { ...d, description_en: v, description_ta: v } : d))
                    );
                  }}
                  className="sm:col-span-2 min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-[#172B4D]"
                />
                <label className="sm:col-span-1 flex items-center gap-1.5 text-xs font-bold text-[#172B4D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={doc.mandatory}
                    onChange={(e) => {
                      const v = e.target.checked;
                      setRequiredDocs((prev) =>
                        prev.map((d, i) => (i === idx ? { ...d, mandatory: v } : d))
                      );
                    }}
                    className="w-4 h-4 rounded accent-[#0066CC]"
                  />
                  <span>Req</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setRequiredDocs((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="sm:col-span-1 p-2 rounded-lg text-rose-600 hover:bg-rose-50 justify-self-end"
                  title="Remove document"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Official URL & Reference */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Official Government URL" required error={errors.official_url?.message}>
            <Input {...register("official_url")} placeholder="https://www.tnesevai.tn.gov.in" />
          </FormField>

          <FormField label="Gazette / Audit Reference" required error={errors.source_reference?.message}>
            <Input {...register("source_reference")} placeholder="G.O. / Gazette Reference" />
          </FormField>
        </div>

        {/* Status Dropdown */}
        <div className="p-4 rounded-xl bg-[#F4F8FD] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-[#172B4D]">Publishing Governance</div>
            <div className="text-xs text-slate-600">Citizen visibility status</div>
          </div>
          <select
            {...register("status")}
            aria-label="Publishing status"
            className="min-h-[48px] px-4 rounded-xl border border-slate-300 text-base font-bold text-[#172B4D] bg-white focus:outline-none focus:border-[#0066CC] focus:ring-4 focus:ring-[#0066CC]/15"
          >
            <option value="pending_verification">Pending Verification</option>
            <option value="draft">Save as Draft</option>
            <option value="verified">Verified (Queue for Publish)</option>
            <option value="published">Published (Super Admin Only)</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        {/* Action Buttons */}
        <div className="pt-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="default" className="min-w-[180px]" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : service ? "Update Service" : "Create Service"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
