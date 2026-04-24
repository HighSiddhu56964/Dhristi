/**
 * Risk Index Service
 * Computes a composite district risk score (0-100) using weighted metrics
 */

import type { DistrictBaseline } from "../../data/kolhapur_seed.js";

export interface RiskIndex {
  score: number; // 0-100, higher = worse
  rating: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  breakdown: {
    health: number;
    education: number;
    agriculture: number;
    finance: number;
    infrastructure: number;
    environment: number;
  };
}

// National min/max reference for normalization (Census 2011 + NFHS)
const REFERENCE = {
  imr:                 { min: 5,    max: 55 },
  beds_per_1000:       { min: 0.3,  max: 4.0 },
  mmr:                 { min: 20,   max: 200 },
  literacy_rate:       { min: 50,   max: 95 },
  dropout_rate_pct:    { min: 2,    max: 40 },
  teacher_student_ratio: { min: 15, max: 50 },
  agri_workers_pct:    { min: 20,   max: 70 },
  piped_water_pct:     { min: 10,   max: 95 },
  poverty_rate_pct:    { min: 5,    max: 50 },
  bank_branches:       { min: 50,   max: 1200 },
  road_density_per_km2: { min: 0.3, max: 3.0 },
  electrified_pct:     { min: 60,   max: 100 },
  flood_ratio:         { min: 0,    max: 0.5 },
  drought_ratio:       { min: 0,    max: 0.5 },
};

function normalize(value: number, min: number, max: number, invert = false): number {
  const clamped = Math.max(min, Math.min(max, value));
  const norm = (clamped - min) / (max - min);
  return invert ? 1 - norm : norm;
}

export function computeRiskIndex(data: DistrictBaseline): RiskIndex {
  // Health (0.25) — lower IMR/MMR and higher beds = better
  const healthScore =
    (normalize(data.health.imr, REFERENCE.imr.min, REFERENCE.imr.max, true) * 0.4 +
     normalize(data.health.beds_per_1000, REFERENCE.beds_per_1000.min, REFERENCE.beds_per_1000.max) * 0.35 +
     normalize(data.health.mmr, REFERENCE.mmr.min, REFERENCE.mmr.max, true) * 0.25);

  // Education (0.20) — higher literacy, lower dropout = better
  const educationScore =
    (normalize(data.literacy_rate, REFERENCE.literacy_rate.min, REFERENCE.literacy_rate.max) * 0.5 +
     normalize(data.education.dropout_rate_pct, REFERENCE.dropout_rate_pct.min, REFERENCE.dropout_rate_pct.max, true) * 0.3 +
     normalize(data.education.teacher_student_ratio, REFERENCE.teacher_student_ratio.min, REFERENCE.teacher_student_ratio.max, true) * 0.2);

  // Agriculture (0.20) — lower agri dependency = more diversified = better
  const agricultureScore =
    (normalize(data.economy.agri_workers_pct, REFERENCE.agri_workers_pct.min, REFERENCE.agri_workers_pct.max, true) * 0.5 +
     normalize(data.infrastructure.piped_water_pct, REFERENCE.piped_water_pct.min, REFERENCE.piped_water_pct.max) * 0.5);

  // Finance (0.15) — lower poverty, more banks = better
  const financeScore =
    (normalize(data.economy.poverty_rate_pct, REFERENCE.poverty_rate_pct.min, REFERENCE.poverty_rate_pct.max, true) * 0.6 +
     normalize(data.economy.bank_branches, REFERENCE.bank_branches.min, REFERENCE.bank_branches.max) * 0.4);

  // Infrastructure (0.15) — higher density, electrification = better
  const infraScore =
    (normalize(data.infrastructure.road_density_per_km2, REFERENCE.road_density_per_km2.min, REFERENCE.road_density_per_km2.max) * 0.5 +
     normalize(data.infrastructure.electrified_villages_pct, REFERENCE.electrified_pct.min, REFERENCE.electrified_pct.max) * 0.5);

  // Environment (0.05) — fewer flood/drought talukas = better
  const floodRatio = data.environment.flood_prone_talukas.length / data.talukas.length;
  const droughtRatio = data.environment.drought_prone_talukas.length / data.talukas.length;
  const envScore =
    (normalize(floodRatio, REFERENCE.flood_ratio.min, REFERENCE.flood_ratio.max, true) * 0.5 +
     normalize(droughtRatio, REFERENCE.drought_ratio.min, REFERENCE.drought_ratio.max, true) * 0.5);

  // Weighted sum (higher = better performing district)
  const weightedSum =
    healthScore * 0.25 +
    educationScore * 0.20 +
    agricultureScore * 0.20 +
    financeScore * 0.15 +
    infraScore * 0.15 +
    envScore * 0.05;

  // Risk index: higher = worse
  const riskScore = Math.round((1 - weightedSum) * 100);

  let rating: RiskIndex["rating"];
  if (riskScore <= 30) rating = "LOW";
  else if (riskScore <= 55) rating = "MODERATE";
  else if (riskScore <= 75) rating = "HIGH";
  else rating = "CRITICAL";

  return {
    score: riskScore,
    rating,
    breakdown: {
      health: Math.round((1 - healthScore) * 100),
      education: Math.round((1 - educationScore) * 100),
      agriculture: Math.round((1 - agricultureScore) * 100),
      finance: Math.round((1 - financeScore) * 100),
      infrastructure: Math.round((1 - infraScore) * 100),
      environment: Math.round((1 - envScore) * 100),
    },
  };
}
