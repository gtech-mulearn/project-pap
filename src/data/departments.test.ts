import { describe, expect, it } from "vitest";
import { portfolioLabel } from "./departments";

/** Every portfolio of the 16th KLA council, as niyamasabha.org/codes/cmin-new.htm prints it (30 Dec 2026). */
const COUNCIL = [
  "Finance , National Savings , Stores Purchase , Commercial Taxes, Agricultural Income Tax, Treasuries , Lotteries , State Audit , Kerala State Financial Enterprises , State Insurance , Kerala Financial Corporation , Stamps and Stamp Duties , Ports , Law , Planning and Economic Affairs , General Administration , All India Services , Science, Technology , Disaster Management , Non-Resident Keralites Affairs , Pollution Control , Scientific Institutes , Personnel and Administrative Reforms , Election , Integration , Sainik Welfare , Distress Relief , State Hospitality , Administration of Civil & Criminal Justice , Airports , Metro Rail , Inter-State River Waters , Coastal Shipping and Inland Navigation , Kerala State Inland Navigation Corporation , Information and Public Relations",
  "Minister for Home , Vigilance , Fire and Rescue Services , Prisons and Coir",
  "Minister for Electricity , Environment , Parliamentary Affairs and ANERT",
  "Minister for Health , Medical Education , Medical University , Indigenous Medicine , Ayush , Drugs Control , Food Safety and Devaswoms",
  "Minister for Land Revenue , Survey and Land Records and Land Reforms",
  "Minister for Tourism , Culture , Kerala State Film Development Corporation (KSFDC) , Kerala Chalachithra Academy and Kerala Cultural Activist Welfare Fund Board",
  "Minister for Co-operation and Excise",
  "Minister for Collegiate Education , Technical Education , Universities (Except Agricultural, Veterinary, Fisheries, Medical and Digital Universities) , Entrance Examination , National Cadet Corps and Additional Skill Acquisition Programme (ASAP) Kerala",
  "Minister for Agriculture , Soil Survey & Soil Conservation, Kerala Agricultural University and Warehousing Corporation",
  "Minister for Development of Scheduled Castes, Scheduled Tribes and Backward Classes",
  "Minister for Labour , Animal Husbandry , Dairy Development, Milk Co-operatives, Woman & Child Development and Kerala Veterinary & Animal Sciences University",
  "Minister for Sports, Youth Affairs , Zoos , Museum , Registration , Archaeology and Archives",
  "Minister for Industries & Commerce , Information Technology , Artificial Intelligence , Start ups , Mining and Geology and Handlooms & Textiles",
  "Minister for General Education , Literacy Movement , Wakf and Haj , Pilgrimage and Minority Welfare",
  "Minister for Panchayat , Municipality , Corporation , Town Planning , Rural development , Regional Development Authorities and KILA",
  "Minister for Public Works Department",
  "Minister for Fisheries, Harbour Engineering and Social Justice",
  "Minister for Irrigation , Command Area Development Authority (CADA) , Ground Water Department , Water Supply & Sanitation and Housing",
  "Minister for Food & Civil Supplies, Consumer Affairs and Legal Metrology",
  "Minister for Forests & Wild Life Protection , Skill Development and Kerala Academy for Skills Excellence (KASE)",
  "Minister for Road Transport , Motor Vehicles and Water Transport",
];

describe("portfolioLabel", () => {
  it.each(COUNCIL)("has the Malayalam of every department: %s", (en) => {
    const ml = portfolioLabel({ en })?.ml;
    expect(ml).toBeTruthy();
    expect(ml).not.toMatch(/[a-z]/i);
    expect(ml!.endsWith(" വകുപ്പ് മന്ത്രി")).toBe(en.startsWith("Minister for "));
  });

  it("keeps a name with \"and\" in it whole", () => {
    expect(portfolioLabel({ en: "Minister for Land Revenue, Survey and Land Records and Land Reforms" })?.ml).toBe(
      "ലാൻഡ് റവന്യൂ, സർവേ-ഭൂരേഖ, ഭൂപരിഷ്കരണം വകുപ്പ് മന്ത്രി",
    );
  });
});
