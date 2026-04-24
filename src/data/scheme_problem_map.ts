/**
 * Problem → Government Scheme Mapping
 * Maps detected district problems to applicable central/state government schemes
 */

export interface SchemeInfo {
  name: string;
  ministry: string;
  description: string;
  benefit: string;
  url: string;
  active: boolean;
}

export const SCHEME_PROBLEM_MAP: Record<string, SchemeInfo[]> = {
  WATER_SCARCITY: [
    {
      name: "Jal Jeevan Mission",
      ministry: "Ministry of Jal Shakti",
      description: "Functional household tap connections to every rural household by 2024",
      benefit: "Piped drinking water supply to all rural homes",
      url: "https://jaljeevanmission.gov.in/",
      active: true,
    },
    {
      name: "Atal Bhujal Yojana",
      ministry: "Ministry of Jal Shakti",
      description: "Community-led groundwater management in water-stressed blocks",
      benefit: "Groundwater recharge and sustainable water use",
      url: "https://atalbhujal.gov.in/",
      active: true,
    },
    {
      name: "PMKSY - Har Khet Ko Pani",
      ministry: "Ministry of Agriculture",
      description: "Pradhan Mantri Krishi Sinchayee Yojana for irrigation expansion",
      benefit: "Micro-irrigation and water use efficiency",
      url: "https://pmksy.gov.in/",
      active: true,
    },
  ],
  FLOOD_RISK: [
    {
      name: "National Disaster Management Plan",
      ministry: "Ministry of Home Affairs (NDMA)",
      description: "Comprehensive flood risk management and early warning systems",
      benefit: "Flood forecasting, relief, and rehabilitation",
      url: "https://ndma.gov.in/",
      active: true,
    },
    {
      name: "SDRF/NDRF Assistance",
      ministry: "Ministry of Finance",
      description: "State/National Disaster Response Fund for flood relief",
      benefit: "Emergency financial assistance for flood-affected families",
      url: "https://ndma.gov.in/",
      active: true,
    },
  ],
  FARMER_DEBT: [
    {
      name: "PM-KISAN Samman Nidhi",
      ministry: "Ministry of Agriculture",
      description: "Direct income support of ₹6,000/year to farmer families",
      benefit: "₹6,000 per year in 3 instalments",
      url: "https://pmkisan.gov.in/",
      active: true,
    },
    {
      name: "Kisan Credit Card (KCC)",
      ministry: "Ministry of Agriculture",
      description: "Short-term credit for crop production at subsidized interest rates",
      benefit: "Loans at 4% interest rate with prompt repayment incentive",
      url: "https://www.pmkisan.gov.in/",
      active: true,
    },
    {
      name: "PM Fasal Bima Yojana",
      ministry: "Ministry of Agriculture",
      description: "Crop insurance scheme covering all food and oilseed crops",
      benefit: "Insurance coverage against crop loss due to natural calamities",
      url: "https://pmfby.gov.in/",
      active: true,
    },
  ],
  HEALTHCARE_GAP: [
    {
      name: "Ayushman Bharat PM-JAY",
      ministry: "Ministry of Health",
      description: "Health insurance of ₹5 lakh/family/year for secondary and tertiary care",
      benefit: "Free treatment at empanelled hospitals",
      url: "https://pmjay.gov.in/",
      active: true,
    },
    {
      name: "National Health Mission (NHM)",
      ministry: "Ministry of Health",
      description: "Strengthening healthcare delivery in rural and urban areas",
      benefit: "PHC upgrades, mobile medical units, ASHA workers",
      url: "https://nhm.gov.in/",
      active: true,
    },
    {
      name: "PM National Dialysis Programme",
      ministry: "Ministry of Health",
      description: "Free dialysis services at district hospitals through PPP model",
      benefit: "Free dialysis for BPL patients",
      url: "https://nhm.gov.in/",
      active: true,
    },
  ],
  EDUCATION_DEFICIT: [
    {
      name: "Samagra Shiksha Abhiyan",
      ministry: "Ministry of Education",
      description: "Integrated scheme for school education from pre-primary to Class XII",
      benefit: "Teacher training, digital classrooms, mid-day meals",
      url: "https://samagra.education.gov.in/",
      active: true,
    },
    {
      name: "PM SHRI Schools",
      ministry: "Ministry of Education",
      description: "Upgrading 14,500 schools as model schools showcasing NEP 2020",
      benefit: "Smart classrooms, green infrastructure, vocational training",
      url: "https://www.education.gov.in/",
      active: true,
    },
  ],
  INFRA_GAP: [
    {
      name: "PMGSY (Gram Sadak Yojana)",
      ministry: "Ministry of Rural Development",
      description: "All-weather road connectivity to unconnected habitations",
      benefit: "Rural road construction and upgradation",
      url: "https://pmgsy.nic.in/",
      active: true,
    },
    {
      name: "Saubhagya (Electrification)",
      ministry: "Ministry of Power",
      description: "Last-mile electrification to all remaining un-electrified households",
      benefit: "Free electricity connection to BPL households",
      url: "https://saubhagya.gov.in/",
      active: true,
    },
    {
      name: "BharatNet (Digital India)",
      ministry: "Ministry of Electronics & IT",
      description: "Optical fiber connectivity to all gram panchayats",
      benefit: "Broadband internet in rural areas",
      url: "https://bharatnet.gov.in/",
      active: true,
    },
  ],
};
