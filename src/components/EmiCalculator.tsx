import { useId, useMemo, useState } from 'react';
import {
  LIMITS,
  TenureUnit,
  calculateEmi,
  formatCurrency,
  validateLoanInputs,
} from '../utils/emi';
import './EmiCalculator.css';

export interface EmiCalculatorProps {
  defaultAmount?: number;
  defaultRate?: number;
  defaultTenure?: number;
  defaultTenureUnit?: TenureUnit;
  currency?: string;
  locale?: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function EmiCalculator({
  defaultAmount = 500000,
  defaultRate = 8.5,
  defaultTenure = 5,
  defaultTenureUnit = 'years',
  currency = 'INR',
  locale = 'en-IN',
}: EmiCalculatorProps) {
  const baseId = useId();
  const [amount, setAmount] = useState(String(defaultAmount));
  const [annualRate, setAnnualRate] = useState(String(defaultRate));
  const [tenure, setTenure] = useState(String(defaultTenure));
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>(defaultTenureUnit);

  const currencySymbol = useMemo(() => {
    const part = new Intl.NumberFormat(locale, { style: 'currency', currency })
      .formatToParts(0)
      .find((p) => p.type === 'currency');
    return part?.value ?? currency;
  }, [currency, locale]);

  const errors = useMemo(
    () => validateLoanInputs({ amount, annualRate, tenure, tenureUnit }),
    [amount, annualRate, tenure, tenureUnit],
  );

  const hasErrors = Boolean(errors.amount || errors.annualRate || errors.tenure);

  const breakdown = useMemo(() => {
    if (hasErrors) return null;

    const principal = Number(amount);
    const rate = Number(annualRate);
    const parsedTenure = Number(tenure);
    const months = tenureUnit === 'years' ? parsedTenure * 12 : parsedTenure;

    return calculateEmi(principal, rate, months);
  }, [amount, annualRate, tenure, tenureUnit, hasErrors]);

  const handleUnitChange = (nextUnit: TenureUnit) => {
    if (nextUnit === tenureUnit) return;

    const current = Number(tenure);
    if (Number.isFinite(current) && current > 0) {
      if (nextUnit === 'months') {
        const converted = clamp(Math.round(current * 12), LIMITS.minMonths, LIMITS.maxMonths);
        setTenure(String(converted));
      } else {
        const converted = clamp(Math.round(current / 12), LIMITS.minYears, LIMITS.maxYears);
        setTenure(String(converted));
      }
    }
    setTenureUnit(nextUnit);
  };

  const handleReset = () => {
    setAmount(String(defaultAmount));
    setAnnualRate(String(defaultRate));
    setTenure(String(defaultTenure));
    setTenureUnit(defaultTenureUnit);
  };

  const amountSliderValue = clamp(
    Number.isFinite(Number(amount)) ? Number(amount) : LIMITS.minAmount,
    LIMITS.minAmount,
    10_000_000,
  );
  const rateSliderValue = clamp(
    Number.isFinite(Number(annualRate)) ? Number(annualRate) : LIMITS.minRate,
    LIMITS.minRate,
    30,
  );
  const maxTenureSlider = tenureUnit === 'years' ? 30 : 360;
  const minTenureSlider = tenureUnit === 'years' ? LIMITS.minYears : LIMITS.minMonths;
  const tenureSliderValue = clamp(
    Number.isFinite(Number(tenure)) ? Number(tenure) : minTenureSlider,
    minTenureSlider,
    maxTenureSlider,
  );

  const principalShare =
    breakdown && breakdown.totalPayment > 0
      ? (breakdown.principal / breakdown.totalPayment) * 100
      : 100;

  const amountId = `${baseId}-amount`;
  const rateId = `${baseId}-rate`;
  const tenureId = `${baseId}-tenure`;

  return (
    <section className="emi-card" aria-labelledby={`${baseId}-heading`}>
      <header className="emi-header">
        <div>
          <h1 id={`${baseId}-heading`} className="emi-title">
            Loan EMI Calculator
          </h1>
          <p className="emi-subtitle">
            Estimate monthly installments and total interest payable over your loan tenure.
          </p>
        </div>
        <button type="button" className="emi-reset-btn" onClick={handleReset}>
          Reset
        </button>
      </header>

      <div className="emi-layout">
        <form className="emi-inputs" noValidate onSubmit={(e) => e.preventDefault()}>
          <div className="emi-field">
            <div className="emi-label-row">
              <label htmlFor={amountId} className="emi-label">
                Loan Amount
              </label>
              <span className="emi-hint">
                {LIMITS.minAmount.toLocaleString(locale)} – {LIMITS.maxAmount.toLocaleString(locale)}
              </span>
            </div>
            <div className={`emi-input-box ${errors.amount ? 'has-error' : ''}`}>
              <span className="emi-adornment" aria-hidden="true">
                {currencySymbol}
              </span>
              <input
                id={amountId}
                type="number"
                inputMode="decimal"
                min={LIMITS.minAmount}
                max={LIMITS.maxAmount}
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? `${amountId}-error` : undefined}
              />
            </div>
            <input
              type="range"
              aria-label="Loan amount slider"
              className="emi-slider"
              min={LIMITS.minAmount}
              max={10_000_000}
              step={10000}
              value={amountSliderValue}
              onChange={(e) => setAmount(e.target.value)}
            />
            {errors.amount && (
              <p id={`${amountId}-error`} className="emi-error" role="alert">
                {errors.amount}
              </p>
            )}
          </div>

          <div className="emi-field">
            <div className="emi-label-row">
              <label htmlFor={rateId} className="emi-label">
                Interest Rate (p.a.)
              </label>
              <span className="emi-hint">0% – {LIMITS.maxRate}%</span>
            </div>
            <div className={`emi-input-box ${errors.annualRate ? 'has-error' : ''}`}>
              <input
                id={rateId}
                type="number"
                inputMode="decimal"
                min={LIMITS.minRate}
                max={LIMITS.maxRate}
                step="any"
                value={annualRate}
                onChange={(e) => setAnnualRate(e.target.value)}
                aria-invalid={Boolean(errors.annualRate)}
                aria-describedby={errors.annualRate ? `${rateId}-error` : undefined}
              />
              <span className="emi-adornment" aria-hidden="true">
                %
              </span>
            </div>
            <input
              type="range"
              aria-label="Interest rate slider"
              className="emi-slider"
              min={LIMITS.minRate}
              max={30}
              step={0.1}
              value={rateSliderValue}
              onChange={(e) => setAnnualRate(e.target.value)}
            />
            {errors.annualRate && (
              <p id={`${rateId}-error`} className="emi-error" role="alert">
                {errors.annualRate}
              </p>
            )}
          </div>

          <div className="emi-field">
            <div className="emi-label-row">
              <label htmlFor={tenureId} className="emi-label">
                Loan Tenure
              </label>
              <div className="emi-unit-toggle" role="group" aria-label="Tenure unit">
                <button
                  type="button"
                  className={tenureUnit === 'years' ? 'is-active' : ''}
                  aria-pressed={tenureUnit === 'years'}
                  onClick={() => handleUnitChange('years')}
                >
                  Years
                </button>
                <button
                  type="button"
                  className={tenureUnit === 'months' ? 'is-active' : ''}
                  aria-pressed={tenureUnit === 'months'}
                  onClick={() => handleUnitChange('months')}
                >
                  Months
                </button>
              </div>
            </div>
            <div className={`emi-input-box ${errors.tenure ? 'has-error' : ''}`}>
              <input
                id={tenureId}
                type="number"
                inputMode="numeric"
                min={tenureUnit === 'years' ? LIMITS.minYears : LIMITS.minMonths}
                max={tenureUnit === 'years' ? LIMITS.maxYears : LIMITS.maxMonths}
                step="1"
                value={tenure}
                onChange={(e) => setTenure(e.target.value)}
                aria-invalid={Boolean(errors.tenure)}
                aria-describedby={errors.tenure ? `${tenureId}-error` : undefined}
              />
              <span className="emi-adornment" aria-hidden="true">
                {tenureUnit}
              </span>
            </div>
            <input
              type="range"
              aria-label="Loan tenure slider"
              className="emi-slider"
              min={minTenureSlider}
              max={maxTenureSlider}
              step={1}
              value={tenureSliderValue}
              onChange={(e) => setTenure(e.target.value)}
            />
            {errors.tenure && (
              <p id={`${tenureId}-error`} className="emi-error" role="alert">
                {errors.tenure}
              </p>
            )}
          </div>
        </form>

        <aside className="emi-summary" aria-live="polite">
          <div className="emi-primary-metric">
            <span className="emi-metric-label">Monthly EMI</span>
            <strong className="emi-metric-value">
              {breakdown ? formatCurrency(breakdown.monthlyEmi, currency, locale) : '—'}
            </strong>
          </div>

          <div className="emi-bar-wrap" aria-hidden={!breakdown}>
            <div className="emi-bar">
              <div
                className="emi-bar-principal"
                style={{ width: `${breakdown ? principalShare : 100}%` }}
              />
            </div>
            <div className="emi-bar-legend">
              <span>
                <i className="dot dot-principal" /> Principal
              </span>
              <span>
                <i className="dot dot-interest" /> Interest
              </span>
            </div>
          </div>

          <dl className="emi-breakdown-list">
            <div>
              <dt>Principal Amount</dt>
              <dd>{breakdown ? formatCurrency(breakdown.principal, currency, locale) : '—'}</dd>
            </div>
            <div>
              <dt>Total Interest</dt>
              <dd className="is-highlight">
                {breakdown ? formatCurrency(breakdown.totalInterest, currency, locale) : '—'}
              </dd>
            </div>
            <div className="emi-total-row">
              <dt>Total Payable</dt>
              <dd>{breakdown ? formatCurrency(breakdown.totalPayment, currency, locale) : '—'}</dd>
            </div>
          </dl>

          {breakdown ? (
            <p className="emi-footnote">
              Calculated for {breakdown.months}{' '}
              {breakdown.months === 1 ? 'monthly installment' : 'monthly installments'}.
            </p>
          ) : (
            <p className="emi-footnote emi-footnote-warn">
              Fix the highlighted inputs to calculate your EMI.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
