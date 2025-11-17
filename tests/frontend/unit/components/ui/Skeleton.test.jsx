import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Skeleton from '../../../../../src/frontend/src/components/ui/Skeleton';

describe('Skeleton Component', () => {
  describe('Basic Skeleton', () => {
    it('renders single skeleton by default', () => {
      render(<Skeleton />);

      const skeletons = document.querySelectorAll('.skeleton');
      expect(skeletons).toHaveLength(1);
    });

    it('renders multiple skeletons with count prop', () => {
      render(<Skeleton count={3} />);

      const skeletons = document.querySelectorAll('.skeleton');
      expect(skeletons).toHaveLength(3);
    });

    it('renders text skeleton by default', () => {
      render(<Skeleton />);

      const skeleton = document.querySelector('.skeleton-text');
      expect(skeleton).toBeInTheDocument();
    });

    it('renders title skeleton', () => {
      render(<Skeleton type="title" />);

      const skeleton = document.querySelector('.skeleton-title');
      expect(skeleton).toBeInTheDocument();
    });

    it('renders circle skeleton', () => {
      render(<Skeleton type="circle" />);

      const skeleton = document.querySelector('.skeleton-circle');
      expect(skeleton).toBeInTheDocument();
    });

    it('renders rect skeleton', () => {
      render(<Skeleton type="rect" />);

      const skeleton = document.querySelector('.skeleton-rect');
      expect(skeleton).toBeInTheDocument();
    });

    it('applies custom width', () => {
      render(<Skeleton width="200px" />);

      const skeleton = document.querySelector('.skeleton');
      expect(skeleton).toHaveStyle({ width: '200px' });
    });

    it('applies custom height', () => {
      render(<Skeleton height="50px" />);

      const skeleton = document.querySelector('.skeleton');
      expect(skeleton).toHaveStyle({ height: '50px' });
    });

    it('applies both custom width and height', () => {
      render(<Skeleton width="100px" height="100px" />);

      const skeleton = document.querySelector('.skeleton');
      expect(skeleton).toHaveStyle({ width: '100px', height: '100px' });
    });

    it('wraps skeletons in container', () => {
      render(<Skeleton count={2} />);

      const container = document.querySelector('.skeleton-container');
      expect(container).toBeInTheDocument();
    });
  });

  describe('Skeleton.ProfileCard', () => {
    it('renders profile card skeleton', () => {
      render(<Skeleton.ProfileCard />);

      const profileCard = document.querySelector('.skeleton-profile-card');
      expect(profileCard).toBeInTheDocument();
    });

    it('renders profile header with avatar', () => {
      render(<Skeleton.ProfileCard />);

      const header = document.querySelector('.skeleton-profile-header');
      expect(header).toBeInTheDocument();
      
      const circle = document.querySelector('.skeleton-circle');
      expect(circle).toBeInTheDocument();
    });

    it('renders profile info section', () => {
      render(<Skeleton.ProfileCard />);

      const info = document.querySelector('.skeleton-profile-info');
      expect(info).toBeInTheDocument();
    });

    it('renders profile fields section', () => {
      render(<Skeleton.ProfileCard />);

      const fields = document.querySelector('.skeleton-profile-fields');
      expect(fields).toBeInTheDocument();
    });

    it('renders title and text skeletons in profile', () => {
      render(<Skeleton.ProfileCard />);

      const title = document.querySelector('.skeleton-title');
      const texts = document.querySelectorAll('.skeleton-text');
      
      expect(title).toBeInTheDocument();
      expect(texts.length).toBeGreaterThan(0);
    });
  });

  describe('Skeleton.NewsCard', () => {
    it('renders news card skeleton', () => {
      render(<Skeleton.NewsCard />);

      const newsCard = document.querySelector('.skeleton-news-card');
      expect(newsCard).toBeInTheDocument();
    });

    it('renders news image placeholder', () => {
      render(<Skeleton.NewsCard />);

      const rect = document.querySelector('.skeleton-rect');
      expect(rect).toBeInTheDocument();
    });

    it('renders news content section', () => {
      render(<Skeleton.NewsCard />);

      const content = document.querySelector('.skeleton-news-content');
      expect(content).toBeInTheDocument();
    });

    it('renders news footer', () => {
      render(<Skeleton.NewsCard />);

      const footer = document.querySelector('.skeleton-news-footer');
      expect(footer).toBeInTheDocument();
    });

    it('renders title in news card', () => {
      render(<Skeleton.NewsCard />);

      const title = document.querySelector('.skeleton-title');
      expect(title).toBeInTheDocument();
    });
  });

  describe('Skeleton.Form', () => {
    it('renders form skeleton', () => {
      render(<Skeleton.Form />);

      const form = document.querySelector('.skeleton-form');
      expect(form).toBeInTheDocument();
    });

    it('renders form title', () => {
      render(<Skeleton.Form />);

      const title = document.querySelector('.skeleton-title');
      expect(title).toBeInTheDocument();
    });

    it('renders multiple rect skeletons for form fields', () => {
      render(<Skeleton.Form />);

      const rects = document.querySelectorAll('.skeleton-rect');
      expect(rects.length).toBeGreaterThan(0);
    });
  });

  describe('Animation', () => {
    it('applies skeleton base class for animation', () => {
      render(<Skeleton />);

      const skeleton = document.querySelector('.skeleton');
      expect(skeleton).toHaveClass('skeleton');
    });

    it('all skeleton types have animation class', () => {
      const { rerender } = render(<Skeleton type="text" />);
      expect(document.querySelector('.skeleton')).toBeInTheDocument();

      rerender(<Skeleton type="title" />);
      expect(document.querySelector('.skeleton')).toBeInTheDocument();

      rerender(<Skeleton type="circle" />);
      expect(document.querySelector('.skeleton')).toBeInTheDocument();

      rerender(<Skeleton type="rect" />);
      expect(document.querySelector('.skeleton')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('handles invalid type gracefully', () => {
      render(<Skeleton type="invalid" />);

      // Should fall back to text skeleton
      const skeleton = document.querySelector('.skeleton-text');
      expect(skeleton).toBeInTheDocument();
    });

    it('handles count of 0', () => {
      render(<Skeleton count={0} />);

      const skeletons = document.querySelectorAll('.skeleton');
      expect(skeletons).toHaveLength(0);
    });

    it('renders container even with no skeletons', () => {
      render(<Skeleton count={0} />);

      const container = document.querySelector('.skeleton-container');
      expect(container).toBeInTheDocument();
    });
  });
});
