import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useRegister } from '@/hooks/useRegister';
import * as authService from '@/services/authService';

// Mock the auth service
vi.mock('@/services/authService', () => ({
  registerUser: vi.fn()
}));

describe('useRegister Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should initialize with default state', () => {
    const { result } = renderHook(() => useRegister());

    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe(null);
    expect(result.current.success).toBe(false);
    expect(typeof result.current.register).toBe('function');
    expect(typeof result.current.resetState).toBe('function');
  });

  it('should set loading to true during registration', async () => {
    authService.registerUser.mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve({ success: true }), 100))
    );

    const { result } = renderHook(() => useRegister());

    result.current.register('test@example.com', 'Password123!', 'Test User');

    await waitFor(() => {
      expect(result.current.loading).toBe(true);
    });
  });

  it('should handle successful registration', async () => {
    const mockResponse = {
      success: true,
      user: { uid: '123', email: 'test@example.com' },
      message: 'Registration successful!'
    };

    authService.registerUser.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useRegister());

    await result.current.register('test@example.com', 'Password123!', 'Test User');

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.success).toBe(true);
      expect(result.current.error).toBe(null);
    });
  });

  it('should handle registration errors', async () => {
    const mockError = {
      success: false,
      error: 'Email already in use'
    };

    authService.registerUser.mockResolvedValue(mockError);

    const { result } = renderHook(() => useRegister());

    await result.current.register('test@example.com', 'Password123!', 'Test User');

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.success).toBe(false);
      expect(result.current.error).toBe('Email already in use');
    });
  });

  it('should reset state when resetState is called', async () => {
    const mockError = {
      success: false,
      error: 'Some error'
    };

    authService.registerUser.mockResolvedValue(mockError);

    const { result } = renderHook(() => useRegister());

    await result.current.register('test@example.com', 'Password123!', 'Test User');

    await waitFor(() => {
      expect(result.current.error).toBe('Some error');
    });

    await waitFor(() => {
      result.current.resetState();
    });

    await waitFor(() => {
      expect(result.current.error).toBe(null);
      expect(result.current.success).toBe(false);
      expect(result.current.loading).toBe(false);
    });
  });

  it('should handle exceptions during registration', async () => {
    authService.registerUser.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useRegister());

    await result.current.register('test@example.com', 'Password123!', 'Test User');

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe('Network error');
      expect(result.current.success).toBe(false);
    });
  });
});
