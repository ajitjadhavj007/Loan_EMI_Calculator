export type TenureUnit = 'years' | 'months';

export interface LoanInputStrings {
  amount: string;
  annualRate: string;
  tenure: string;
  tenureUnit: TenureUnit;
}

export interface ValidationErrors {
  amount?: string;
  annualRate?: string;
  tenure?: string;
}

export interface EmiBreakdown {
  principal: number;
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
  months: number;
}

export const LIMITS = {
  minAmount: 1000,
  maxAmount: 100_000_000,
  minRate: 0,
  maxRate: 50,
  minMonths: 1,
  maxMonths: 480,
  minYears: 1,
  maxYears: 40,
} as const;

function parseNumber(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return Number.NaN;
  return Number(trimmed);
}

export function validateLoanInputs(inputs: LoanInputStrings): ValidationErrors {
  const errors: ValidationErrors = {};

  const amount = parseNumber(inputs.amount);
  if (!inputs.amount.trim()) {
    errors.amount = 'Enter a loan amount.';
  } else if (!Number.isFinite(amount) || amount <= 0) {
    errors.amount = 'Loan amount must be greater than 0.';
  } else if (amount < LIMITS.minAmount) {
    errors.amount = `Minimum loan amount is ${LIMITS.minAmount.toLocaleString('en-IN')}.`;
  } else if (amount > LIMITS.maxAmount) {
    errors.amount = `Maximum loan amount is ${LIMITS.maxAmount.toLocaleString('en-IN')}.`;
  }

  const rate = parseNumber(inputs.annualRate);
  if (!inputs.annualRate.trim()) {
    errors.annualRate = 'Enter an annual interest rate.';
  } else if (!Number.isFinite(rate) || rate < LIMITS.minRate) {
    errors.annualRate = 'Interest rate cannot be negative.';
  } else if (rate > LIMITS.maxRate) {
    errors.annualRate = `Interest rate cannot exceed ${LIMITS.maxRate}%.`;
  }

  const tenure = parseNumber(inputs.tenure);
  const isYears = inputs.tenureUnit === 'years';
  const minTenure = isYears ? LIMITS.minYears : LIMITS.minMonths;
  const maxTenure = isYears ? LIMITS.maxYears : LIMITS.maxMonths;

  if (!inputs.tenure.trim()) {
    errors.tenure = 'Enter a loan tenure.';
  } else if (!Number.isFinite(tenure) || tenure <= 0) {
    errors.tenure = 'Tenure must be greater than 0.';
  } else if (!Number.isInteger(tenure)) {
    errors.tenure = `Enter tenure in whole ${inputs.tenureUnit}.`;
  } else if (tenure < minTenure || tenure > maxTenure) {
    errors.tenure = `Tenure must be between ${minTenure} and ${maxTenure} ${inputs.tenureUnit}.`;
  }

  return errors;
}

export function calculateEmi(
  principal: number,
  annualRatePercent: number,
  months: number,
): EmiBreakdown {
  if (principal <= 0 || !Number.isFinite(principal)) {
    throw new RangeError('Principal must be a positive number.');
  }
  if (annualRatePercent < 0 || !Number.isFinite(annualRatePercent)) {
    throw new RangeError('Annual interest rate cannot be negative.');
  }
  if (!Number.isInteger(months) || months <= 0) {
    throw new RangeError('Tenure in months must be a positive integer.');
  }

  if (annualRatePercent === 0) {
    const monthlyEmi = principal / months;
    return {
      principal,
      monthlyEmi,
      totalInterest: 0,
      totalPayment: principal,
      months,
    };
  }

  const monthlyRate = annualRatePercent / 12 / 100;
  const growthFactor = Math.pow(1 + monthlyRate, months);
  const monthlyEmi = (principal * monthlyRate * growthFactor) / (growthFactor - 1);
  const totalPayment = monthlyEmi * months;
  const totalInterest = totalPayment - principal;

  return {
    principal,
    monthlyEmi,
    totalInterest,
    totalPayment,
    months,
  };
}

export function formatCurrency(value: number, currency = 'INR', locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}
