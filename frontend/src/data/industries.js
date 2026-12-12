export const SUPPORTED_INDUSTRIES = ['healthcare', 'education', 'finance', 'retail'];

export const DEFAULT_INDUSTRY = 'retail';

export const INDUSTRY_OPTIONS = [
  {
    id: 'healthcare',
    label: 'Healthcare',
    summary: 'Patient privacy, clinical & appointment workflows, access control, compliance',
  },
  {
    id: 'education',
    label: 'Education',
    summary: 'Student & teacher roles, course management, attendance, assessment, privacy',
  },
  {
    id: 'finance',
    label: 'Finance',
    summary: 'Transaction workflows, account security, data protection, auditability',
  },
  {
    id: 'retail',
    label: 'Retail',
    summary: 'Product catalog, inventory, cart & checkout, payments, delivery',
  },
];

export function isSupportedIndustry(value) {
  if (typeof value !== 'string') return false;
  return SUPPORTED_INDUSTRIES.includes(value.trim().toLowerCase());
}

export function normalizeIndustry(value) {
  if (value === undefined || value === null) {
    return DEFAULT_INDUSTRY;
  }
  if (typeof value !== 'string') {
    return DEFAULT_INDUSTRY;
  }
  const normalized = value.trim().toLowerCase();
  return SUPPORTED_INDUSTRIES.includes(normalized) ? normalized : DEFAULT_INDUSTRY;
}

export function getIndustryOption(industry) {
  const normalized = normalizeIndustry(industry);
  return (
    INDUSTRY_OPTIONS.find((item) => item.id === normalized) ||
    INDUSTRY_OPTIONS.find((item) => item.id === DEFAULT_INDUSTRY)
  );
}
