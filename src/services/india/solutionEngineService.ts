export function generateSolutions(problemName: string, severity: number): string[] {
  const isHighSeverity = severity >= 3;
  
  const solutionsMap: Record<string, string[]> = {
    "Agricultural Debt Risk": [
      isHighSeverity ? "Deploy emergency micro-credit relief funds" : "Expand farmer subsidy programs",
      "Accelerate PM-KISAN direct benefit transfers",
      "Increase irrigation infrastructure to reduce climate dependence"
    ],
    "Healthcare Infrastructure Gap": [
      isHighSeverity ? "Deploy mobile medical units (MMUs) immediately" : "Upgrade primary health centers (PHCs)",
      "Fast-track Ayushman Bharat enrollments for vulnerable demographics",
      "Incentivize rural postings for medical professionals"
    ],
    "Infrastructure Deficit": [
      "Improve rural road connectivity under PMGSY",
      "Upgrade logistics networks to reduce agricultural supply chain loss",
      isHighSeverity ? "Prioritize immediate bridge and culvert repairs" : "Expand broadband penetration in rural blocks"
    ],
    "Water Scarcity Risk": [
      "Accelerate Jal Jeevan Mission piped water implementation",
      isHighSeverity ? "Deploy emergency district-wide water tankers" : "Enforce industrial water recycling mandates",
      "Construct localized rainwater harvesting structures"
    ],
    "Flood Risk": [
      isHighSeverity ? "Initiate preemptive evacuation of low-lying floodplains" : "Strengthen river embankments and levees",
      "Deploy early warning SMS broadcast systems",
      "Position NDRF response teams proactively"
    ],
    "Educational Underperformance": [
      "Targeted teacher recruitment for single-teacher schools",
      isHighSeverity ? "Launch emergency remedial classes for out-of-school populations" : "Upgrade school infrastructure with Samagra Shiksha funds",
      "Implement midday meal enhancements to boost attendance"
    ],
  };

  return solutionsMap[problemName] || [
    "Conduct immediate block-level granular assessment",
    "Allocate untied funds for localized intervention",
    "Identify and converge relevant state and central schemes"
  ];
}
