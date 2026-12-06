import { render, screen } from '@testing-library/react';
import { StatCount, StatCountLegend } from '../src';

describe('StatCount (#73)', () => {
    it('zeigt Zahlen mit Tausender-Apostroph und 0 sichtbar', () => {
        const { container, rerender } = render(<StatCount value={1250} />);
        expect(container.textContent).toBe('1’250');
        rerender(<StatCount value={0} />);
        expect(container.textContent).toBe('0');
    });

    it('zeigt Kleinzahl als «< 5» und liest «weniger als 5»', () => {
        render(<StatCount value={{ suppressed: 'small' }} />);
        expect(screen.getByText('< 5')).toHaveAttribute('aria-hidden', 'true');
        expect(screen.getByText('weniger als 5')).toHaveClass('sr-only');
    });

    it('nimmt die Schwelle des Moduls', () => {
        render(<StatCount value={{ suppressed: 'small' }} threshold={10} />);
        expect(screen.getByText('< 10')).toBeInTheDocument();
    });

    it('zeigt sekundär unterdrückte Zellen als «–»', () => {
        render(<StatCount value={{ suppressed: 'secondary' }} />);
        expect(screen.getByText('–')).toHaveAttribute('aria-hidden', 'true');
        expect(screen.getByText('ausgeblendet')).toBeInTheDocument();
    });

    it('Legende erklärt beide Zeichen', () => {
        render(<StatCountLegend />);
        expect(screen.getByText(/weniger als 5 Fälle/)).toBeInTheDocument();
    });
});
