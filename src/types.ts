export interface AuditData {
  id: string;
  name: string;
  timestamp: string;
  data: any[];
  config?: AuditConfig;
  results?: AuditResults;
  insights?: string;
}

export type AuditCategory = 'loan' | 'hr' | 'general';

export interface AuditConfig {
  category: AuditCategory;
  sensitiveAttribute: string;
  unprivilegedValue: string;
  privilegedValue: string;
  outcomeAttribute: string;
  favorableOutcome: string;
}

export interface AuditResults {
  disparateImpact: number;
  statisticalParityDifference: number;
  biasVerdict: 'biased' | 'unbiased' | 'warning';
  detectedSensitive: string[];
  dataSummary: {
    totalRows: number;
    columns: string[];
  };
}

export type AuditStep = 'upload' | 'config' | 'analysis' | 'mitigation' | 'individual' | 'guidance';
export type View = 'dashboard' | 'history' | 'settings' | 'guidance';
