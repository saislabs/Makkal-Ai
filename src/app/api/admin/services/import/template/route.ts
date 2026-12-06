import { NextRequest, NextResponse } from "next/server";
import { buildXlsxBuffer } from "@/lib/excel/import-utils";
import { CANONICAL_26_COLUMNS, CANONICAL_26_HEADERS } from "@/lib/excel/schema-26";
import { requireAdminRole } from "@/lib/firebase/auth";
import { formatCsvField } from "@/lib/security/sanitize";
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
    const { searchParams } = new URL(req.url);
    const format = (searchParams.get("format") || "xlsx").toLowerCase();

    const sampleRows: string[][] = [
      [
        "2026-04-15T10:00:00Z",
        "TN-REV-001",
        "Certificate",
        "Income Certificate",
        "வருமானச் சான்றிதழ்",
        "Official certificate stating annual household income for scholarships and welfare schemes.",
        "கல்வி உதவித்தொகை மற்றும் நலத்திட்டங்களுக்கான குடும்ப ஆண்டு வருமானச் சான்றிதழ்.",
        "Certificates",
        "Revenue and Disaster Management Department",
        "Citizen of India\nPermanent resident of Tamil Nadu\nAll household income sources verified",
        "இந்திய குடிமகன்\nதமிழ்நாட்டில் நிரந்தரமாக வசிப்பவர்\nகுடும்பத்தின் அனைத்து வருமான ஆதாரங்களும் சரிபார்க்கப்படும்",
        "Aadhaar Card\nSmart Ration Card\nSalary Slip / Income Proof\nPassport Size Photo",
        "ஆதார் அட்டை\nஸ்மார்ட் குடும்ப அட்டை\nசம்பள ரசீது / வருமான சான்று\nபாஸ்போர்ட் அளவு புகைப்படம்",
        "1. Login to TNeGA e-Sevai portal\n2. Enter applicant & income details\n3. Upload documents and pay fee\n4. Download signed certificate upon VAO/RI/Tahsildar approval",
        "1. டிஎன்இஜிஏ இ-சேவை தளத்தில் உள்நுழையவும்\n2. விண்ணப்பதாரர் மற்றும் வருமான விவரங்களை உள்ளிடவும்\n3. ஆவணங்களை பதிவேற்றி கட்டணம் செலுத்தவும்\n4. விஏஓ/ஆர்ஐ/வட்டாட்சியர் ஒப்புதலுக்குப் பின் சான்றிதழை பதிவிறக்கவும்",
        "Both (Online & Offline)",
        "https://www.tnesevai.tn.gov.in",
        "https://cms.tn.gov.in/sites/default/files/go/rev_e_34_2020.pdf",
        "₹60",
        "7 - 15 Working Days",
        "1100",
        "All 38 Districts of Tamil Nadu",
        "Required proof for fee waivers, scholarships, and priority welfare benefits.",
        "Not applicable.",
        "Not applicable.",
        "https://cms.tn.gov.in/sites/default/files/go/rev_e_34_2020.pdf",
      ],
      [
        "2026-04-15T10:10:00Z",
        "TN-REV-002",
        "Certificate",
        "Community Certificate",
        "சாதிச் சான்றிதழ்",
        "Certificate certifying the community category (BC, MBC, DNC, SC, ST) of the applicant.",
        "விண்ணப்பதாரரின் சாதிப் பிரிவை (BC, MBC, DNC, SC, ST) உறுதிப்படுத்தும் அரசு சான்றிதழ்.",
        "Certificates",
        "Revenue and Disaster Management Department",
        "Native of Tamil Nadu\nBelongs to a government-notified community",
        "தமிழ்நாட்டைச் சேர்ந்தவர்\nஅரசால் அறிவிக்கப்பட்ட சமூகப் பிரிவைச் சேர்ந்தவர்",
        "Aadhaar Card\nSmart Ration Card\nParents Community Certificate or School TC\nPassport Size Photo",
        "ஆதார் அட்டை\nஸ்மார்ட் குடும்ப அட்டை\nபெற்றோர் சாதிச் சான்றிதழ் அல்லது பள்ளி மாற்றுச் சான்றிதழ்\nபாஸ்போர்ட் அளவு புகைப்படம்",
        "1. Register on e-Sevai Citizen Portal\n2. Select Community Certificate\n3. Upload parental community proof\n4. Submit for VAO/RI/Tahsildar verification",
        "1. இ-சேவை குடிமக்கள் தளத்தில் பதிவு செய்யவும்\n2. சாதிச் சான்றிதழ் சேவையைத் தேர்ந்தெடுக்கவும்\n3. பெற்றோர் சாதிச் சான்றைப் பதிவேற்றவும்\n4. விஏஓ/ஆர்ஐ/வட்டாட்சியர் சரிபார்ப்புக்குச் சமர்ப்பிக்கவும்",
        "Both (Online & Offline)",
        "https://www.tnesevai.tn.gov.in",
        "https://tnrevenue.tn.gov.in",
        "₹60",
        "15 Working Days",
        "1100",
        "All 38 Districts of Tamil Nadu",
        "Enables reservation benefits in higher education and government employment.",
        "Not applicable.",
        "Not applicable.",
        "Not specified in official sources.",
      ],
      [
        "2026-04-15T10:20:00Z",
        "TN-HED-003",
        "Certificate",
        "First Graduate Certificate",
        "முதல் பட்டதாரி சான்றிதழ்",
        "Tuition fee concession certificate for students who are the first graduate in their immediate family.",
        "குடும்பத்தில் முதல் தலைமுறை பட்டதாரி மாணவர்களுக்கான கல்விக் கட்டணச் சலுகை சான்றிதழ்.",
        "Education",
        "Higher Education Department",
        "Pursuing first undergraduate professional degree\nNo parent or sibling has completed a degree",
        "முதல் இளங்கலைத் தொழில்முறை பட்டப்படிப்பு பயிலுபவர்\nபெற்றோர் அல்லது சகோதரர்கள் யாரும் பட்டம் பெற்றிருக்கக் கூடாது",
        "Aadhaar Card\n10th & 12th Marksheets\nTransfer Certificate\nSelf-Declaration by Parents\nSmart Ration Card",
        "ஆதார் அட்டை\n10 மற்றும் 12-ஆம் வகுப்பு மதிப்பெண் சான்றிதழ்கள்\nமாற்றுச் சான்றிதழ்\nபெற்றோர் சுய உறுதிமொழிப் படிவம்\nஸ்மார்ட் குடும்ப அட்டை",
        "1. Apply via TNeGA e-Sevai portal\n2. Upload academic records and parental declaration\n3. Complete VAO & Tahsildar verification",
        "1. டிஎன்இஜிஏ இ-சேவை மூலம் விண்ணப்பிக்கவும்\n2. கல்விச் சான்றுகள் மற்றும் பெற்றோர் உறுதிமொழியைப் பதிவேற்றவும்\n3. விஏஓ மற்றும் வட்டாட்சியர் சரிபார்ப்பை முடிக்கவும்",
        "Online",
        "https://www.tnesevai.tn.gov.in",
        "https://www.tndce.tn.gov.in",
        "₹60",
        "15 Working Days",
        "1100",
        "All 38 Districts of Tamil Nadu",
        "Annual tuition fee waiver in Tamil Nadu counselling admissions.",
        "Not confirmed.",
        "Not applicable.",
        "Not specified in official sources.",
      ],
    ];

    if (format === "csv") {
      const csvLines = [
        CANONICAL_26_HEADERS.map((h) => formatCsvField(h)).join(","),
        ...sampleRows.map((row) => row.map((cell) => formatCsvField(cell)).join(",")),
      ];
      const csvBody = "\uFEFF" + csvLines.join("\r\n");
      return new NextResponse(csvBody, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="makkal_ai_services_template_26col.csv"',
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      });
    }

    const excelBuffer = await buildXlsxBuffer(
      [CANONICAL_26_HEADERS, ...sampleRows],
      CANONICAL_26_COLUMNS.map((c) => ({ width: c.width }))
    );

    return new NextResponse(new Uint8Array(excelBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="makkal_ai_services_template_26col.xlsx"',
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (err: any) {
    return apiServerError("Failed to generate Excel template", err?.message);
  }
}
