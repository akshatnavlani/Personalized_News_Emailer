import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import KeywordManager from '../../../../src/frontend/src/components/preferences/KeywordManager';

describe('KeywordManager Component', () => {
  const mockOnChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderComponent = (props = {}) => {
    const defaultProps = {
      keywords: [],
      onChange: mockOnChange,
      maxKeywords: 20,
      maxLength: 50,
      suggestions: [],
      disabled: false
    };
    return render(<KeywordManager {...defaultProps} {...props} />);
  };

  describe('Rendering', () => {
    it('should render the keyword input container', () => {
      renderComponent();
      
      expect(screen.getByPlaceholderText('Type a keyword and press Enter')).toBeInTheDocument();
    });

    it('should render existing keywords as chips', () => {
      renderComponent({ keywords: ['AI', 'startup', 'technology'] });
      
      expect(screen.getByText('AI')).toBeInTheDocument();
      expect(screen.getByText('startup')).toBeInTheDocument();
      expect(screen.getByText('technology')).toBeInTheDocument();
    });

    it('should display keyword count', () => {
      renderComponent({ keywords: ['AI', 'startup'] });
      
      expect(screen.getByText('2 / 20 keywords')).toBeInTheDocument();
    });

    it('should show tips section', () => {
      renderComponent();
      
      expect(screen.getByText(/Press Enter to add a keyword/i)).toBeInTheDocument();
    });
  });

  describe('Adding Keywords', () => {
    it('should add keyword when Enter is pressed', () => {
      renderComponent();
      
      const input = screen.getByPlaceholderText('Type a keyword and press Enter');
      fireEvent.change(input, { target: { value: 'machine learning' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      
      expect(mockOnChange).toHaveBeenCalledWith(['machine learning']);
    });

    it('should add keyword when add button is clicked', () => {
      renderComponent();
      
      const input = screen.getByPlaceholderText('Type a keyword and press Enter');
      const addButton = screen.getByTitle('Add keyword');
      
      fireEvent.change(input, { target: { value: 'blockchain' } });
      fireEvent.click(addButton);
      
      expect(mockOnChange).toHaveBeenCalledWith(['blockchain']);
    });

    it('should trim whitespace from keywords', () => {
      renderComponent();
      
      const input = screen.getByPlaceholderText('Type a keyword and press Enter');
      fireEvent.change(input, { target: { value: '  AI  ' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      
      expect(mockOnChange).toHaveBeenCalledWith(['AI']);
    });

    it('should clear input after adding keyword', () => {
      renderComponent();
      
      const input = screen.getByPlaceholderText('Type a keyword and press Enter');
      fireEvent.change(input, { target: { value: 'AI' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      
      expect(input.value).toBe('');
    });

    it('should not add empty keywords', () => {
      renderComponent();
      
      const input = screen.getByPlaceholderText('Type a keyword and press Enter');
      fireEvent.change(input, { target: { value: '   ' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      
      expect(mockOnChange).not.toHaveBeenCalled();
    });
  });

  describe('Removing Keywords', () => {
    it('should remove keyword when X button is clicked', () => {
      renderComponent({ keywords: ['AI', 'startup'] });
      
      const removeButtons = screen.getAllByRole('button', { name: /Remove/i });
      fireEvent.click(removeButtons[0]); // Remove first keyword
      
      expect(mockOnChange).toHaveBeenCalledWith(['startup']);
    });

    it('should remove last keyword when Backspace is pressed on empty input', () => {
      renderComponent({ keywords: ['AI', 'startup', 'tech'] });
      
      const input = screen.getByPlaceholderText('');
      fireEvent.keyDown(input, { key: 'Backspace' });
      
      expect(mockOnChange).toHaveBeenCalledWith(['AI', 'startup']);
    });

    it('should not remove keyword when Backspace is pressed with text in input', () => {
      renderComponent({ keywords: ['AI'] });
      
      const input = screen.getByPlaceholderText('');
      fireEvent.change(input, { target: { value: 'test' } });
      fireEvent.keyDown(input, { key: 'Backspace' });
      
      expect(mockOnChange).not.toHaveBeenCalled();
    });
  });

  describe('Validation', () => {
    it('should show error for duplicate keywords (case-insensitive)', async () => {
      renderComponent({ keywords: ['AI', 'startup'] });
      
      const input = screen.getByPlaceholderText('');
      fireEvent.change(input, { target: { value: 'ai' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      
      await waitFor(() => {
        expect(screen.getByText(/This keyword already exists/i)).toBeInTheDocument();
      });
      expect(mockOnChange).not.toHaveBeenCalled();
    });

    it('should show error when keyword exceeds max length', async () => {
      renderComponent({ maxLength: 10 });
      
      const input = screen.getByPlaceholderText('Type a keyword and press Enter');
      fireEvent.change(input, { target: { value: 'this is a very long keyword' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      
      await waitFor(() => {
        expect(screen.getByText(/must be 10 characters or less/i)).toBeInTheDocument();
      });
      expect(mockOnChange).not.toHaveBeenCalled();
    });

    it('should show error when max keywords limit is reached', async () => {
      const keywords = Array(20).fill('keyword').map((k, i) => `${k}${i}`);
      renderComponent({ keywords, maxKeywords: 20 });
      
      const input = screen.getByPlaceholderText('');
      fireEvent.change(input, { target: { value: 'new keyword' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      
      await waitFor(() => {
        expect(screen.getByText(/Maximum 20 keywords allowed/i)).toBeInTheDocument();
      });
      expect(mockOnChange).not.toHaveBeenCalled();
    });

    it('should display limit reached message', () => {
      const keywords = Array(20).fill('keyword').map((k, i) => `${k}${i}`);
      renderComponent({ keywords, maxKeywords: 20 });
      
      expect(screen.getByText('(limit reached)')).toBeInTheDocument();
    });

    it('should disable input when max keywords reached', () => {
      const keywords = Array(20).fill('keyword').map((k, i) => `${k}${i}`);
      renderComponent({ keywords, maxKeywords: 20 });
      
      const input = screen.getByPlaceholderText('');
      expect(input).toBeDisabled();
    });

    it('should disable add button when input is empty', () => {
      renderComponent();
      
      const addButton = screen.getByTitle('Add keyword');
      expect(addButton).toBeDisabled();
    });

    it('should show character count while typing', () => {
      renderComponent({ maxLength: 50 });
      
      const input = screen.getByPlaceholderText('Type a keyword and press Enter');
      fireEvent.change(input, { target: { value: 'AI' } });
      
      expect(screen.getByText('48 characters remaining')).toBeInTheDocument();
    });

    it('should show over-limit warning for character count', () => {
      renderComponent({ maxLength: 10 });
      
      const input = screen.getByPlaceholderText('Type a keyword and press Enter');
      fireEvent.change(input, { target: { value: 'this is too long' } });
      
      const characterCount = screen.getByText(/-6 characters remaining/i);
      expect(characterCount).toHaveClass('over-limit');
    });
  });

  describe('Suggestions', () => {
    it('should render suggestion chips', () => {
      const suggestions = ['AI', 'machine learning', 'blockchain'];
      renderComponent({ suggestions });
      
      expect(screen.getByText('Suggested keywords:')).toBeInTheDocument();
      expect(screen.getByText('AI')).toBeInTheDocument();
      expect(screen.getByText('machine learning')).toBeInTheDocument();
      expect(screen.getByText('blockchain')).toBeInTheDocument();
    });

    it('should add keyword when suggestion is clicked', () => {
      const suggestions = ['AI', 'machine learning'];
      renderComponent({ suggestions });
      
      const suggestionButton = screen.getByRole('button', { name: 'AI' });
      fireEvent.click(suggestionButton);
      
      expect(mockOnChange).toHaveBeenCalledWith(['AI']);
    });

    it('should filter out existing keywords from suggestions', () => {
      const suggestions = ['AI', 'machine learning', 'blockchain'];
      renderComponent({ keywords: ['AI'], suggestions });
      
      expect(screen.queryByRole('button', { name: 'AI' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'machine learning' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'blockchain' })).toBeInTheDocument();
    });

    it('should limit suggestions to 8', () => {
      const suggestions = Array(15).fill('keyword').map((k, i) => `${k}${i}`);
      renderComponent({ suggestions });
      
      const suggestionButtons = screen.getAllByRole('button').filter(btn => 
        btn.className.includes('suggestion-chip')
      );
      expect(suggestionButtons.length).toBeLessThanOrEqual(8);
    });

    it('should not show suggestions when max keywords reached', () => {
      const keywords = Array(20).fill('keyword').map((k, i) => `${k}${i}`);
      const suggestions = ['AI', 'machine learning'];
      renderComponent({ keywords, maxKeywords: 20, suggestions });
      
      expect(screen.queryByText('Suggested keywords:')).not.toBeInTheDocument();
    });
  });

  describe('Disabled State', () => {
    it('should disable input when component is disabled', () => {
      renderComponent({ disabled: true });
      
      const input = screen.getByPlaceholderText('Type a keyword and press Enter');
      expect(input).toBeDisabled();
    });

    it('should disable add button when component is disabled', () => {
      renderComponent({ disabled: true });
      
      const addButton = screen.getByTitle('Add keyword');
      expect(addButton).toBeDisabled();
    });

    it('should disable remove buttons when component is disabled', () => {
      renderComponent({ keywords: ['AI', 'startup'], disabled: true });
      
      const removeButtons = screen.getAllByRole('button', { name: /Remove/i });
      removeButtons.forEach(button => {
        expect(button).toBeDisabled();
      });
    });

    it('should disable suggestion buttons when component is disabled', () => {
      const suggestions = ['AI', 'machine learning'];
      renderComponent({ suggestions, disabled: true });
      
      const suggestionButtons = screen.getAllByRole('button').filter(btn =>
        btn.className.includes('suggestion-chip')
      );
      suggestionButtons.forEach(button => {
        expect(button).toBeDisabled();
      });
    });
  });

  describe('Error Handling', () => {
    it('should show error for invalid input', async () => {
      renderComponent({ keywords: ['AI'] });
      
      const input = screen.getByPlaceholderText('');
      fireEvent.change(input, { target: { value: 'AI' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      
      await waitFor(() => {
        expect(screen.getByText(/This keyword already exists/i)).toBeInTheDocument();
      });
      expect(mockOnChange).not.toHaveBeenCalled();
    });

    it('should clear error when input changes', async () => {
      renderComponent({ keywords: ['AI'] });
      
      const input = screen.getByPlaceholderText('');
      
      // Trigger error
      fireEvent.change(input, { target: { value: 'AI' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      
      await waitFor(() => {
        expect(screen.getByText(/This keyword already exists/i)).toBeInTheDocument();
      });
      
      // Type new value - error should clear immediately
      fireEvent.change(input, { target: { value: 'blockchain' } });
      
      // Error should not be visible anymore (cleared by onChange)
      expect(screen.queryByText(/This keyword already exists/i)).not.toBeInTheDocument();
    });
  });
});
