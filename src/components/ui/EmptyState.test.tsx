import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { EmptyState } from './EmptyState';

describe('EmptyState component', () => {
  it('renders title', () => {
    render(<EmptyState title="Nessun elemento trovato" />);
    expect(screen.getByText('Nessun elemento trovato')).toBeInTheDocument();
  });

  it('renders description when provided', () => {
    render(
      <EmptyState
        title="Nessun promemoria"
        description="Aggiungi il tuo primo promemoria con il pulsante in alto"
      />
    );
    expect(screen.getByText('Nessun promemoria')).toBeInTheDocument();
    expect(
      screen.getByText('Aggiungi il tuo primo promemoria con il pulsante in alto')
    ).toBeInTheDocument();
  });

  it('does not render description paragraph when omitted', () => {
    const { container } = render(<EmptyState title="Lista vuota" />);
    const paragraphs = container.querySelectorAll('p');
    expect(paragraphs.length).toBe(1);
  });
});
