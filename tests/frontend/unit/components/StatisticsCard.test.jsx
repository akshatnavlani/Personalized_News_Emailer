import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import StatisticsCard from '../../../../src/frontend/src/components/admin/StatisticsCard';

const mockIcon = (
  <svg data-testid="mock-icon" width="24" height="24">
    <circle cx="12" cy="12" r="10" />
  </svg>
);

describe('StatisticsCard', () => {
  describe('Rendering', () => {
    it('should render title and value', () => {
      render(
        <StatisticsCard
          title="Test Statistic"
          value="100"
          icon={mockIcon}
        />
      );

      expect(screen.getByText('Test Statistic')).toBeInTheDocument();
      expect(screen.getByText('100')).toBeInTheDocument();
    });

    it('should render icon', () => {
      render(
        <StatisticsCard
          title="Test"
          value="50"
          icon={mockIcon}
        />
      );

      expect(screen.getByTestId('mock-icon')).toBeInTheDocument();
    });

    it('should render subtitle when provided', () => {
      render(
        <StatisticsCard
          title="Test"
          value="50"
          icon={mockIcon}
          subtitle="Additional info"
        />
      );

      expect(screen.getByText('Additional info')).toBeInTheDocument();
    });
  });

  describe('Loading State', () => {
    it('should render loading skeleton when loading is true', () => {
      render(
        <StatisticsCard
          title="Test"
          value="100"
          icon={mockIcon}
          loading={true}
        />
      );

      // Should have animate-pulse elements
      const loadingElements = document.querySelectorAll('.animate-pulse');
      expect(loadingElements.length).toBeGreaterThan(0);
    });

    it('should not render actual content when loading', () => {
      render(
        <StatisticsCard
          title="Test Statistic"
          value="100"
          icon={mockIcon}
          loading={true}
        />
      );

      expect(screen.queryByText('Test Statistic')).not.toBeInTheDocument();
      expect(screen.queryByText('100')).not.toBeInTheDocument();
    });

    it('should render content when not loading', () => {
      render(
        <StatisticsCard
          title="Test Statistic"
          value="100"
          icon={mockIcon}
          loading={false}
        />
      );

      expect(screen.getByText('Test Statistic')).toBeInTheDocument();
      expect(screen.getByText('100')).toBeInTheDocument();
    });
  });

  describe('Icon Colors', () => {
    it('should apply blue color class by default', () => {
      const { container } = render(
        <StatisticsCard
          title="Test"
          value="50"
          icon={mockIcon}
        />
      );

      const iconWrapper = container.querySelector('.bg-blue-500');
      expect(iconWrapper).toBeInTheDocument();
    });

    it('should apply green color class', () => {
      const { container } = render(
        <StatisticsCard
          title="Test"
          value="50"
          icon={mockIcon}
          iconColor="green"
        />
      );

      const iconWrapper = container.querySelector('.bg-green-500');
      expect(iconWrapper).toBeInTheDocument();
    });

    it('should apply red color class', () => {
      const { container } = render(
        <StatisticsCard
          title="Test"
          value="50"
          icon={mockIcon}
          iconColor="red"
        />
      );

      const iconWrapper = container.querySelector('.bg-red-500');
      expect(iconWrapper).toBeInTheDocument();
    });

    it('should apply yellow color class', () => {
      const { container } = render(
        <StatisticsCard
          title="Test"
          value="50"
          icon={mockIcon}
          iconColor="yellow"
        />
      );

      const iconWrapper = container.querySelector('.bg-yellow-500');
      expect(iconWrapper).toBeInTheDocument();
    });

    it('should apply purple color class', () => {
      const { container } = render(
        <StatisticsCard
          title="Test"
          value="50"
          icon={mockIcon}
          iconColor="purple"
        />
      );

      const iconWrapper = container.querySelector('.bg-purple-500');
      expect(iconWrapper).toBeInTheDocument();
    });

    it('should apply gray color class', () => {
      const { container } = render(
        <StatisticsCard
          title="Test"
          value="50"
          icon={mockIcon}
          iconColor="gray"
        />
      );

      const iconWrapper = container.querySelector('.bg-gray-500');
      expect(iconWrapper).toBeInTheDocument();
    });
  });

  describe('Trend Display', () => {
    it('should display upward trend', () => {
      render(
        <StatisticsCard
          title="Test"
          value="50"
          icon={mockIcon}
          trend={{ type: 'up', value: '+10%' }}
        />
      );

      expect(screen.getByText('+10%')).toBeInTheDocument();
      const trendElement = screen.getByText('+10%');
      expect(trendElement).toHaveClass('text-green-600');
    });

    it('should display downward trend', () => {
      render(
        <StatisticsCard
          title="Test"
          value="50"
          icon={mockIcon}
          trend={{ type: 'down', value: '-5%' }}
        />
      );

      expect(screen.getByText('-5%')).toBeInTheDocument();
      const trendElement = screen.getByText('-5%');
      expect(trendElement).toHaveClass('text-red-600');
    });

    it('should display neutral trend', () => {
      render(
        <StatisticsCard
          title="Test"
          value="50"
          icon={mockIcon}
          trend={{ type: 'neutral', value: '0%' }}
        />
      );

      expect(screen.getByText('0%')).toBeInTheDocument();
      const trendElement = screen.getByText('0%');
      expect(trendElement).toHaveClass('text-gray-600');
    });

    it('should not display trend when not provided', () => {
      const { container } = render(
        <StatisticsCard
          title="Test"
          value="50"
          icon={mockIcon}
        />
      );

      const trendElements = container.querySelectorAll('.text-green-600, .text-red-600, .text-gray-600');
      expect(trendElements.length).toBe(0);
    });
  });

  describe('Value Types', () => {
    it('should render numeric value', () => {
      render(
        <StatisticsCard
          title="Test"
          value={12345}
          icon={mockIcon}
        />
      );

      expect(screen.getByText('12345')).toBeInTheDocument();
    });

    it('should render string value', () => {
      render(
        <StatisticsCard
          title="Test"
          value="100K"
          icon={mockIcon}
        />
      );

      expect(screen.getByText('100K')).toBeInTheDocument();
    });

    it('should render formatted string value', () => {
      render(
        <StatisticsCard
          title="Test"
          value="$1,234.56"
          icon={mockIcon}
        />
      );

      expect(screen.getByText('$1,234.56')).toBeInTheDocument();
    });
  });

  describe('Hover Effect', () => {
    it('should have hover transition class', () => {
      const { container } = render(
        <StatisticsCard
          title="Test"
          value="50"
          icon={mockIcon}
        />
      );

      const card = container.querySelector('.transition-shadow');
      expect(card).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper semantic structure', () => {
      render(
        <StatisticsCard
          title="Total Users"
          value="100"
          icon={mockIcon}
        />
      );

      // Should use dl/dt/dd for statistics
      const dt = screen.getByText('Total Users');
      expect(dt.tagName).toBe('DT');

      const dd = screen.getByText('100').closest('dd');
      expect(dd).toBeInTheDocument();
    });

    it('should have screen reader text for trend', () => {
      render(
        <StatisticsCard
          title="Test"
          value="50"
          icon={mockIcon}
          trend={{ type: 'up', value: '+10%' }}
        />
      );

      const srText = screen.getByText('Increased by');
      expect(srText).toHaveClass('sr-only');
    });
  });
});
