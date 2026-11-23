import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';

describe('Button component', () => {
  it('renders children correctly', () => {
    render(<Button>Cliccami</Button>);
    expect(screen.getByRole('button', { name: /cliccami/i })).toBeInTheDocument();
  });

  it('applies primary variant styling by default', () => {
    render(<Button>Salva</Button>);
    const button = screen.getByRole('button', { name: /salva/i });
    expect(button.className).toContain('bg-accent');
  });

  it('applies danger variant styling when specified', () => {
    render(<Button variant="danger">Elimina</Button>);
    const button = screen.getByRole('button', { name: /elimina/i });
    expect(button.className).toContain('bg-red-900/60');
  });

  it('applies ghost variant styling when specified', () => {
    render(<Button variant="ghost">Annulla</Button>);
    const button = screen.getByRole('button', { name: /annulla/i });
    expect(button.className).toContain('bg-surface-3');
  });

  it('handles click events', async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();

    render(<Button onClick={handleClick}>Azione</Button>);
    const button = screen.getByRole('button', { name: /azione/i });
    await user.click(button);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled and prevents click when disabled prop is true', async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();

    render(<Button disabled onClick={handleClick}>Disabilitato</Button>);
    const button = screen.getByRole('button', { name: /disabilitato/i });
    expect(button).toBeDisabled();

    await user.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });
});
