import { render, screen } from '@testing-library/react';

import Button from './Button';

// packages/ui/src/components/ui/Button/Button.test.tsx

describe('Button', () => {
  test('renders with default props', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole('button')).toBeInTheDocument();
    expect(screen.getByText('Click me')).toBeVisible();
  });

  // test-jsdom.test.js
  test('jsdom environment', () => {
    expect(typeof window).toBe('object');
    expect(typeof document).toBe('object');
  });
});