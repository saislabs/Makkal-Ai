import { NextRequest, NextResponse } from "next/server";
import { buildXlsxBuffer } from "@/lib/excel/import-utils";
import { requireAdminRole } from "@/lib/firebase/auth";
import {
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    await requireAdminRole("EDITOR");
  } catch (err: any) {
    if (err.message.includes("UNAUTHORIZED")) return apiUnauthorized();
    if (err.message.includes("FORBIDDEN")) return apiForbidden(err.message);
    return apiServerError();
  }

  try {
    const headers = [
      "Service Name (English)",
      "Service Name (Tamil)",
      "Description (English)",
      "Description (Tamil)",
      "Category",
      "Department",
      "Eligibility",
      "Required Documents",
      "Application Steps",
      "Application Fee",
      "Official Website URL",
      "Official Source URL",
      "Last Verified Date",
    ];

    const sampleRows = [
      [
        "Income Certificate",
        "வருமானச் சான்றிதழ்",
        "Official certificate stating the annual household income of the applicant's family for scholarship and government welfare.",
        "குடும்பத்தின் ஆண்டு வருமானத்தை உறுதிப்படுத்தும் வருவாய்த் துறை சான்றிதழ்.",
        "Certificates",
        "Revenue and Disaster Management Department",
        "Citizen of India; Permanent resident of Tamil Nadu; Family income from all sources",
        "Aadhaar Card; Ration Card / Smart Card; Salary Slip / Income Proof; Passport Size Photo",
        "1. Login to TNeGA portal; 2. Fill applicant details; 3. Upload documents; 4. Pay ₹60 fee; 5. Download certificate upon VAO/RI approval",
        60,
        "https://tnesevai.tn.gov.in",
        "https://cms.tn.gov.in/sites/default/files/go/rev_e_34_2020.pdf",
        "2026-04-15",
      ],
      [
        "Community Certificate",
        "சாதிச் சான்றிதழ்",
        "Certificate certifying the caste or community category (BC, MBC, SC, ST) of the citizen.",
        "விண்ணப்பதாரரின் சாதிப் பிரிவை உறுதிப்படுத்தும் அரசு சான்றிதழ்.",
        "Certificates",
        "Revenue and Disaster Management Department",
        "Native of Tamil Nadu; Belongs to recognized BC/MBC/DNC/SC/ST community",
        "Aadhaar Card; Parents Community Certificate / School TC; Smart Ration Card; Photo",
        "1. Register at e-Sevai / Citizen Portal; 2. Select Community Certificate; 3. Enter parental community details; 4. Upload proofs; 5. Submit for Tahsildar approval",
        60,
        "https://tnesevai.tn.gov.in",
        "https://tnrevenue.tn.gov.in/community-certificate",
        "2026-04-15",
      ],
      [
        "First Graduate Certificate",
        "முதல் பட்டதாரி சான்றிதழ்",
        "Fee concession certificate for students who are the first in their immediate family to pursue graduate studies.",
        "குடும்பத்தில் முதல் தலைமுறை பட்டதாரி மாணவர்களுக்கான கல்விக் கட்டணச் சலுகை சான்றிதழ்.",
        "Education",
        "Higher Education Department / Revenue Department",
        "Applicant must be pursuing first degree; No sibling or parent should have completed degree",
        "10th & 12th Marksheets; TC; Parent educational proof / Declaration; Ration Card; Aadhaar",
        "1. Apply via e-Sevai portal; 2. Upload self-declaration by parents; 3. Verification by Village Administrative Officer; 4. Approval by Tahsildar",
        60,
        "https://tnesevai.tn.gov.in",
        "https://tndce.tn.gov.in/first-graduate",
        "2026-04-15",
      ],
    ];

    const excelBuffer = await buildXlsxBuffer(
      [headers, ...sampleRows],
      [
        { width: 28 },
        { width: 28 },
        { width: 45 },
        { width: 45 },
        { width: 18 },
        { width: 35 },
        { width: 40 },
        { width: 40 },
        { width: 45 },
        { width: 16 },
        { width: 32 },
        { width: 35 },
        { width: 20 },
      ]
    );

    return new NextResponse(new Uint8Array(excelBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="makkal_ai_services_template.xlsx"',
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (err: any) {
    return apiServerError("Failed to generate Excel template", err?.message);
  }
}
