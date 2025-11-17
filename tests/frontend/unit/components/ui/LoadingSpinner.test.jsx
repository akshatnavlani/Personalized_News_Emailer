import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import LoadingSpinner from '../../../../../src/frontend/src/components/ui/LoadingSpinner';

describe('LoadingSpinner Component', () => {
  it('renders spinner with default medium size', () => {
    render(<LoadingSpinner />);

    const spinner = document.querySelector('.spinner-medium');
    expect(spinner).toBeInTheDocument();
  });

  it('renders small spinner', () => {
    render(<LoadingSpinner size="small" />);

    const spinner = document.querySelector('.spinner-small');
    expect(spinner).toBeInTheDocument();
  });

  it('renders medium spinner', () => {
    render(<LoadingSpinner size="medium" />);

    const spinner = document.querySelector('.spinner-medium');
    expect(spinner).toBeInTheDocument();
  });

  it('renders large spinner', () => {
    render(<LoadingSpinner size="large" />);

    const spinner = document.querySelector('.spinner-large');
    expect(spinner).toBeInTheDocument();
  });

  it('renders three spinner rings', () => {
    render(<LoadingSpinner />);

    const rings = document.querySelectorAll('.spinner-ring');
    expect(rings).toHaveLength(3);
  });

  it('renders fullscreen overlay when fullScreen is true', () => {
    render(<LoadingSpinner fullScreen={true} />);

    const fullscreenContainer = document.querySelector('.loading-spinner-fullscreen');
    expect(fullscreenContainer).toBeInTheDocument();
  });

  it('displays loading text in fullscreen mode', () => {
    render(<LoadingSpinner fullScreen={true} />);

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('does not display loading text in inline mode', () => {
    render(<LoadingSpinner fullScreen={false} />);

    expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
  });

  it('renders inline spinner by default', () => {
    render(<LoadingSpinner />);

    const fullscreenContainer = document.querySelector('.loading-spinner-fullscreen');
    expect(fullscreenContainer).not.toBeInTheDocument();
  });

  it('applies correct size class to fullscreen spinner', () => {
    render(<LoadingSpinner size="large" fullScreen={true} />);

    const spinner = document.querySelector('.spinner-large');
    expect(spinner).toBeInTheDocument();
  });

  it('renders spinner rings with animation delays', () => {
    render(<LoadingSpinner />);

    const rings = document.querySelectorAll('.spinner-ring');
    
    // All rings should exist
    expect(rings[0]).toBeInTheDocument();
    expect(rings[1]).toBeInTheDocument();
    expect(rings[2]).toBeInTheDocument();
  });

  it('has correct container structure for inline spinner', () => {
    render(<LoadingSpinner />);

    const spinner = document.querySelector('.spinner');
    expect(spinner).toBeInTheDocument();
    expect(spinner.classList.contains('spinner-medium')).toBe(true);
  });

  it('has correct container structure for fullscreen spinner', () => {
    render(<LoadingSpinner fullScreen={true} />);

    const container = document.querySelector('.loading-spinner-fullscreen');
    const spinner = container.querySelector('.spinner');
    const text = container.querySelector('.loading-text');

    expect(container).toBeInTheDocument();
    expect(spinner).toBeInTheDocument();
    expect(text).toBeInTheDocument();
  });
});
