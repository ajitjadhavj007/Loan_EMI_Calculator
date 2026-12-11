import { describe, expect, it } from 'vitest';
import { calculateEmi, formatCurrency, validateLoanInputs } from './emi';

describe('calculateEmi', () => {
  it('computes monthly EMI and total interest for a standard loan', () => {
    // 5,00,000 at 8.5% p.a. for 5 years (60 months)
    const result = calculateEmi(500000, 8.5, 60);

    expect(result.monthlyEmi).toBeCloseTo(10258.27, 2);
    expect(result.totalPayment).toBeCloseTo(615495.94, 2);
    expect(result.totalInterest).toBeCloseTo(115495.94, 2);
    expect(result.months).toBe(60);
  });

  it('handles 0% interest rate without dividing by zero', () => {
    const result = calculateEmi(120000, 0, 12);

    expect(result.monthlyEmi).toBe(10000);
    expect(result.totalInterest).toBe(0);
    expect(result.totalPayment).toBe(120000);
  });

  it('throws for invalid numeric arguments', () => {
    expect(() => calculateEmi(0, 8, 12)).toThrow(RangeError);
    expect(() => calculateEmi(10000, -1, 12)).toThrow(RangeError);
    expect(() => calculateEmi(10000, 8, 0)).toThrow(RangeError);
    expect(() => calculateEmi(10000, 8, 12.5)).toThrow(RangeError);
  });
});

describe('validateLoanInputs', () => {
  it('returns no errors for valid inputs', () => {
    const errors = validateLoanInputs({
      amount: '500000',
      annualRate: '8.5',
      tenure: '5',
      tenureUnit: 'years',
    });

    expect(errors).toEqual({});
  });

  it('flags empty or non-positive values', () => {
    const errors = validateLoanInputs({
      amount: '',
      annualRate: '-2',
      tenure: '0',
      tenureUnit: 'months',
    });

    expect(errors.amount).toBeDefined();
    expect(errors.annualRate).toBeDefined();
    expect(errors.tenure).toBeDefined();
  });

  it('enforces whole numbers and bounds on tenure', () => {
    const decimalYears = validateLoanInputs({
      amount: '100000',
      annualRate: '9',
      tenure: '2.5',
      tenureUnit: 'years',
    });
    expect(decimalYears.tenure).toMatch(/whole years/i);

    const excessiveMonths = validateLoanInputs({
      amount: '100000',
      annualRate: '9',
      tenure: '600',
      tenureUnit: 'months',
    });
    expect(excessiveMonths.tenure).toMatch(/between 1 and 480/i);
  });
});

describe('formatCurrency', () => {
  it('formats INR amounts with Indian grouping', () => {
    expect(formatCurrency(500000)).toBe('₹5,00,000');
    expect(formatCurrency(10258.27)).toBe('₹10,258.27');
  });
});
