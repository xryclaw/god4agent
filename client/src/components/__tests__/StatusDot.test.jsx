import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';

function StatusDot({ status }) {
  const colors = {
    active: '#4ade80',
    idle: '#6b7280',
    unknown: '#4b5563',
  };
  return (
    <span
      data-testid="status-dot"
      className="inline-block w-2 h-2 rounded-full"
      style={{ background: colors[status] || colors.unknown }}
    />
  );
}

describe('StatusDot', () => {
  it('renders with active status', () => {
    render(<StatusDot status="active" />);
    const dot = screen.getByTestId('status-dot');
    expect(dot).toBeInTheDocument();
    expect(dot).toHaveStyle({ background: '#4ade80' });
  });

  it('renders with idle status', () => {
    render(<StatusDot status="idle" />);
    expect(screen.getByTestId('status-dot')).toHaveStyle({ background: '#6b7280' });
  });

  it('renders with unknown status for invalid value', () => {
    render(<StatusDot status="invalid" />);
    expect(screen.getByTestId('status-dot')).toHaveStyle({ background: '#4b5563' });
  });
});
