/**
 * Kolhapur District Baseline Data — Census 2011 + NFHS-5
 * Pilot district for the India Intelligence Layer
 */

export interface DistrictBaseline {
  name: string;
  state: string;
  state_code: string;
  population: number;
  area_km2: number;
  density_per_km2: number;
  literacy_rate: number;
  sex_ratio: number;
  rural_population_pct: number;
  urban_population_pct: number;
  talukas: string[];
  villages: number;
  economy: {
    primary_crop: string;
    secondary_crops: string[];
    gdp_estimate_cr: number;
    sugar_mills: number;
    agri_workers_pct: number;
    industry_workers_pct: number;
    poverty_rate_pct: number;
    bank_branches: number;
  };
  health: {
    hospitals_govt: number;
    phcs: number;
    beds_per_1000: number;
    imr: number;
    mmr: number;
    doctor_per_1000: number;
    vaccination_pct: number;
  };
  education: {
    schools_total: number;
    teacher_student_ratio: number;
    dropout_rate_pct: number;
    higher_ed_institutes: number;
  };
  infrastructure: {
    road_length_km: number;
    road_density_per_km2: number;
    electrified_villages_pct: number;
    piped_water_pct: number;
    internet_penetration_pct: number;
  };
  environment: {
    avg_rainfall_mm: number;
    historical_avg_rainfall: number;
    flood_prone_talukas: string[];
    drought_prone_talukas: string[];
    major_rivers: string[];
    forest_cover_pct: number;
  };
}

export const KOLHAPUR_BASELINE: DistrictBaseline = {
  name: "Kolhapur",
  state: "Maharashtra",
  state_code: "MH",
  population: 3876001,
  area_km2: 7685,
  density_per_km2: 504,
  literacy_rate: 81.5,
  sex_ratio: 954,
  rural_population_pct: 61.3,
  urban_population_pct: 38.7,
  talukas: [
    "Karvir", "Hatkanangle", "Shirol", "Panhala",
    "Shahuwadi", "Kagal", "Radhanagari", "Gaganbawda",
    "Bhudargad", "Ajara", "Chandgad", "Gadhinglaj"
  ],
  villages: 1209,
  economy: {
    primary_crop: "Sugarcane",
    secondary_crops: ["Rice", "Jowar", "Groundnut", "Soybean"],
    gdp_estimate_cr: 42000,
    sugar_mills: 18,
    agri_workers_pct: 48.2,
    industry_workers_pct: 24.6,
    poverty_rate_pct: 17.4,
    bank_branches: 520,
  },
  health: {
    hospitals_govt: 14,
    phcs: 76,
    beds_per_1000: 1.2,
    imr: 24,
    mmr: 78,
    doctor_per_1000: 0.8,
    vaccination_pct: 82.3,
  },
  education: {
    schools_total: 3420,
    teacher_student_ratio: 28,
    dropout_rate_pct: 11.2,
    higher_ed_institutes: 48,
  },
  infrastructure: {
    road_length_km: 8240,
    road_density_per_km2: 1.07,
    electrified_villages_pct: 98.1,
    piped_water_pct: 61.0,
    internet_penetration_pct: 38.5,
  },
  environment: {
    avg_rainfall_mm: 1250,
    historical_avg_rainfall: 1200,
    flood_prone_talukas: ["Karvir", "Hatkanangle", "Shirol"],
    drought_prone_talukas: ["Chandgad", "Ajara", "Bhudargad"],
    major_rivers: ["Panchganga", "Krishna", "Warna", "Dudhganga"],
    forest_cover_pct: 18.6,
  },
};

// National averages for comparison (Census 2011 + NFHS-5)
export const NATIONAL_AVERAGES = {
  literacy_rate: 74.0,
  sex_ratio: 943,
  imr: 32,
  mmr: 103,
  beds_per_1000: 1.4,
  piped_water_pct: 41.0,
  electrified_villages_pct: 94.0,
  poverty_rate_pct: 21.9,
  road_density_per_km2: 1.66,
  dropout_rate_pct: 16.0,
  vaccination_pct: 76.4,
  doctor_per_1000: 0.6,
  internet_penetration_pct: 42.0,
};

// Maharashtra state averages
export const MAHARASHTRA_AVERAGES = {
  literacy_rate: 82.3,
  sex_ratio: 929,
  imr: 19,
  mmr: 46,
  beds_per_1000: 1.8,
  piped_water_pct: 52.0,
  electrified_villages_pct: 99.2,
  poverty_rate_pct: 17.3,
  road_density_per_km2: 1.2,
  dropout_rate_pct: 10.8,
  vaccination_pct: 84.1,
  doctor_per_1000: 1.1,
  internet_penetration_pct: 48.0,
};

// District lookup for quick access
export const DISTRICT_DATABASE: Record<string, DistrictBaseline> = {
  "Kolhapur": KOLHAPUR_BASELINE,
};
