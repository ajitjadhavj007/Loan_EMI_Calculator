import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EmiCalculator } from './EmiCalculator';

describe('EmiCalculator', () => {
  it('renders inputs and calculated default output', () => {
    const html = renderToStaticMarkup(<EmiCalculator />);

    expect(html).toContain('Loan EMI Calculator');
    expect(html).toContain('Monthly EMI');
    expect(html).toContain('Total Interest');
    expect(html).toContain('₹10,258.27');
    expect(html).toContain('₹1,15,495.94');
  });

  it('supports custom currency and default values', () => {
    const html = renderToStaticMarkup(
      <EmiCalculator
        defaultAmount={12000}
        defaultRate={0}
        defaultTenure={12}
        defaultTenureUnit="months"
        currency="USD"
        locale="en-US"
      />,
    );

    expect(html).toContain('$1,000');
    expect(html).toContain('$0');
  });
});
