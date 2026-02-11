import type { RiskLevel } from '@grc-sentinel/shared';

export const calculateRiskScore = (
  criticality: number,
  likelihood: number,
  impact: number
): number => {
  return (criticality || 0) * (likelihood || 0) * (impact || 0);
};

export const determineRiskLevel = (score: number): RiskLevel => {
  if (score <= 6) return 'Low';
  if (score <= 12) return 'Medium';
  return 'High';
};

export const sanitizeString = (input: string): string => {
  if (typeof input !== 'string') return '';
  return input
    .trim()
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/javascript:/gi, '')
    .slice(0, 10000);
};

export const parseMs = (duration: string): number => {
  const match = duration.match(/^(\d+)(s|m|h|d)$/);
  if (!match) return 15 * 60 * 1000; // default 15 minutes

  const value = parseInt(match[1], 10);
  const unit = match[2];

  switch (unit) {
    case 's': return value * 1000;
    case 'm': return value * 60 * 1000;
    case 'h': return value * 60 * 60 * 1000;
    case 'd': return value * 24 * 60 * 60 * 1000;
    default: return value * 60 * 1000;
  }
};
