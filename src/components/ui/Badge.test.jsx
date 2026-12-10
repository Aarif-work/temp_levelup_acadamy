import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from './Badge';

describe('Badge component', () => {
  it('renders children correctly', () => {
    render(<Badge>Active</Badge>);
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('applies custom variant classes', () => {
    const { container } = render(<Badge variant="success">Active</Badge>);
    const span = container.firstChild;
    expect(span).toHaveClass('bg-green-100');
    expect(span).toHaveClass('text-green-800');
  });

  it('applies size classes', () => {
    const { container } = render(<Badge size="lg">Large Badge</Badge>);
    const span = container.firstChild;
    expect(span).toHaveClass('px-4');
    expect(span).toHaveClass('py-2');
  });

  it('handles pill/rounded classes', () => {
    const { container } = render(<Badge rounded>Pill</Badge>);
    const span = container.firstChild;
    expect(span).toHaveClass('rounded-full');
  });
});
