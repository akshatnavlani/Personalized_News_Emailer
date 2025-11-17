import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Card from '@/components/ui/Card';

describe('Card Component', () => {
  it('renders children correctly', () => {
    render(<Card>Card Content</Card>);
    expect(screen.getByText('Card Content')).toBeTruthy();
  });

  describe('Variants', () => {
    it('applies default variant class', () => {
      const { container } = render(<Card variant="default">Content</Card>);
      const card = container.firstChild;
      expect(card.className).toContain('card-variant-default');
    });

    it('applies elevated variant class', () => {
      const { container } = render(<Card variant="elevated">Content</Card>);
      const card = container.firstChild;
      expect(card.className).toContain('card-variant-elevated');
    });

    it('applies outlined variant class', () => {
      const { container } = render(<Card variant="outlined">Content</Card>);
      const card = container.firstChild;
      expect(card.className).toContain('card-variant-outlined');
    });

    it('applies ghost variant class', () => {
      const { container } = render(<Card variant="ghost">Content</Card>);
      const card = container.firstChild;
      expect(card.className).toContain('card-variant-ghost');
    });
  });

  describe('Padding', () => {
    it('applies no padding class', () => {
      const { container } = render(<Card padding="none">Content</Card>);
      const card = container.firstChild;
      expect(card.className).toContain('card-padding-none');
    });

    it('applies small padding class', () => {
      const { container } = render(<Card padding="sm">Content</Card>);
      const card = container.firstChild;
      expect(card.className).toContain('card-padding-sm');
    });

    it('applies base padding class', () => {
      const { container } = render(<Card padding="base">Content</Card>);
      const card = container.firstChild;
      expect(card.className).toContain('card-padding-base');
    });

    it('applies large padding class', () => {
      const { container } = render(<Card padding="lg">Content</Card>);
      const card = container.firstChild;
      expect(card.className).toContain('card-padding-lg');
    });
  });

  describe('Header', () => {
    it('renders header when provided', () => {
      render(<Card header={<h2>Card Title</h2>}>Content</Card>);
      expect(screen.getByText('Card Title')).toBeTruthy();
    });

    it('header has correct class', () => {
      const { container } = render(<Card header={<span>Title</span>}>Content</Card>);
      const header = container.querySelector('.card-header');
      expect(header).toBeTruthy();
    });

    it('does not render header when not provided', () => {
      const { container } = render(<Card>Content</Card>);
      const header = container.querySelector('.card-header');
      expect(header).toBeNull();
    });
  });

  describe('Footer', () => {
    it('renders footer when provided', () => {
      render(<Card footer={<button>Action</button>}>Content</Card>);
      expect(screen.getByText('Action')).toBeTruthy();
    });

    it('footer has correct class', () => {
      const { container } = render(<Card footer={<span>Footer</span>}>Content</Card>);
      const footer = container.querySelector('.card-footer');
      expect(footer).toBeTruthy();
    });

    it('does not render footer when not provided', () => {
      const { container } = render(<Card>Content</Card>);
      const footer = container.querySelector('.card-footer');
      expect(footer).toBeNull();
    });
  });

  describe('Body', () => {
    it('renders body content', () => {
      const { container } = render(<Card>Body Content</Card>);
      const body = container.querySelector('.card-body');
      expect(body).toBeTruthy();
      expect(body.textContent).toBe('Body Content');
    });
  });

  describe('Hoverable', () => {
    it('applies hoverable class when hoverable prop is true', () => {
      const { container } = render(<Card hoverable>Content</Card>);
      const card = container.firstChild;
      expect(card.className).toContain('card-hoverable');
    });

    it('does not apply hoverable class by default', () => {
      const { container } = render(<Card>Content</Card>);
      const card = container.firstChild;
      expect(card.className).not.toContain('card-hoverable');
    });
  });

  describe('Clickable', () => {
    it('renders as button when clickable prop is true', () => {
      const { container } = render(<Card clickable>Content</Card>);
      const card = container.firstChild;
      expect(card.tagName).toBe('BUTTON');
    });

    it('renders as div by default', () => {
      const { container } = render(<Card>Content</Card>);
      const card = container.firstChild;
      expect(card.tagName).toBe('DIV');
    });

    it('applies clickable class when clickable prop is true', () => {
      const { container } = render(<Card clickable>Content</Card>);
      const card = container.firstChild;
      expect(card.className).toContain('card-clickable');
    });

    it('handles click events when clickable', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const { container } = render(<Card clickable onClick={handleClick}>Content</Card>);
      
      await user.click(container.firstChild);
      expect(handleClick).toHaveBeenCalledOnce();
    });

    it('has button type when clickable', () => {
      const { container } = render(<Card clickable>Content</Card>);
      const card = container.firstChild;
      expect(card).toHaveAttribute('type', 'button');
    });
  });

  it('applies custom className', () => {
    const { container } = render(<Card className="custom-class">Content</Card>);
    const card = container.firstChild;
    expect(card.className).toContain('custom-class');
  });

  it('renders with header, body, and footer', () => {
    render(
      <Card
        header={<h2>Title</h2>}
        footer={<button>Action</button>}
      >
        Body Content
      </Card>
    );
    
    expect(screen.getByText('Title')).toBeTruthy();
    expect(screen.getByText('Body Content')).toBeTruthy();
    expect(screen.getByText('Action')).toBeTruthy();
  });

  describe('Accessibility', () => {
    it('clickable card has button role', () => {
      const { container } = render(<Card clickable>Content</Card>);
      const card = container.firstChild;
      expect(card.tagName).toBe('BUTTON');
    });

    it('clickable card is keyboard accessible', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const { container } = render(<Card clickable onClick={handleClick}>Content</Card>);
      
      const card = container.firstChild;
      card.focus();
      expect(document.activeElement).toBe(card);
      
      await user.keyboard('{Enter}');
      expect(handleClick).toHaveBeenCalled();
    });

    it('non-clickable card is not focusable', () => {
      const { container } = render(<Card>Content</Card>);
      const card = container.firstChild;
      expect(card).not.toHaveAttribute('tabIndex');
    });
  });

  it('forwards additional props correctly', () => {
    const { container } = render(<Card data-testid="test-card">Content</Card>);
    const card = container.firstChild;
    expect(card).toHaveAttribute('data-testid', 'test-card');
  });
});
