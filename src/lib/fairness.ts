/**
 * Fairness Metrics Utility
 * Implements standard metrics for bias detection in datasets and model predictions.
 */

export interface FairnessStats {
  disparateImpact: number;
  statisticalParityDifference: number;
  equalOpportunityDifference?: number;
  averageOddsDifference?: number;
}

export interface GroupStats {
  count: number;
  positiveOutcomes: number;
  rate: number;
  tpr?: number; // True Positive Rate
  fpr?: number; // False Positive Rate
}

export function calculateFairnessMetrics(
  data: any[],
  sensitiveAttr: string,
  unprivilegedValue: any,
  privilegedValue: any,
  outcomeAttr: string,
  favorableOutcome: any,
  groundTruthAttr?: string
): FairnessStats {
  const groups: Record<string, GroupStats> = {
    unprivileged: { count: 0, positiveOutcomes: 0, rate: 0 },
    privileged: { count: 0, positiveOutcomes: 0, rate: 0 },
  };

  data.forEach((row) => {
    const isUnprivileged = row[sensitiveAttr] === unprivilegedValue;
    const isPrivileged = row[sensitiveAttr] === privilegedValue;
    const isFavorable = row[outcomeAttr] === favorableOutcome;

    if (isUnprivileged) {
      groups.unprivileged.count++;
      if (isFavorable) groups.unprivileged.positiveOutcomes++;
    } else if (isPrivileged) {
      groups.privileged.count++;
      if (isFavorable) groups.privileged.positiveOutcomes++;
    }
  });

  groups.unprivileged.rate = groups.unprivileged.positiveOutcomes / (groups.unprivileged.count || 1);
  groups.privileged.rate = groups.privileged.positiveOutcomes / (groups.privileged.count || 1);

  const disparateImpact = groups.unprivileged.rate / (groups.privileged.rate || 0.00001);
  const statisticalParityDifference = groups.unprivileged.rate - groups.privileged.rate;

  const stats: FairnessStats = {
    disparateImpact,
    statisticalParityDifference,
  };

  // Additional metrics if ground truth is provided
  if (groundTruthAttr) {
    // Add logic for TPR/FPR based metrics
    // ...
  }

  return stats;
}

export function detectSensitiveAttributes(data: any[]): string[] {
  if (data.length === 0) return [];
  const keys = Object.keys(data[0]);
  const sensitiveKeywords = ['race', 'gender', 'age', 'sex', 'ethnicity', 'religion', 'disability', 'nationality', 'sexual_orientation'];
  
  return keys.filter(key => 
    sensitiveKeywords.some(keyword => key.toLowerCase().includes(keyword))
  );
}
