import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useLogin } from '@/hooks/useLogin';
import * as authService from '@/services/authService';

// Mock the auth service
vi.mock('@/services/authService', () => ({
  loginUser: vi.fn(),
  loginWithGoogle: vi.fn()
}));

describe('useLogin Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should initialize with default state', () => {
    const { result } = renderHook(() => useLogin());

    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe(null);
    expect(typeof result.current.login).toBe('function');
    expect(typeof result.current.loginWithGoogle).toBe('function');
    expect(typeof result.current.resetState).toBe('function');
  });

  it('should set loading to true during login', async () => {
    authService.loginUser.mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve({ success: true }), 100))
    );

    const { result } = renderHook(() => useLogin());

    result.current.login('test@example.com', 'Password123!');

    await waitFor(() => {
      expect(result.current.loading).toBe(true);
    });
  });

  it('should handle successful login', async () => {
    const mockResponse = {
      success: true,
      user: { uid: '123', email: 'test@example.com' },
      message: 'Login successful!'
    };

    authService.loginUser.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useLogin());

    await result.current.login('test@example.com', 'Password123!');

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe(null);
    });
  });

  it('should handle login errors', async () => {
    const mockError = {
      success: false,
      error: 'Invalid credentials'
    };

    authService.loginUser.mockResolvedValue(mockError);

    const { result } = renderHook(() => useLogin());

    await result.current.login('test@example.com', 'WrongPassword');

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe('Invalid credentials');
    });
  });

  it('should handle Google login success', async () => {
    const mockResponse = {
      success: true,
      user: { uid: '123', email: 'test@example.com' },
      message: 'Login successful!'
    };

    authService.loginWithGoogle.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useLogin());

    await result.current.loginWithGoogle();

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe(null);
    });
  });

  it('should handle Google login errors', async () => {
    const mockError = {
      success: false,
      error: 'Google login failed'
    };

    authService.loginWithGoogle.mockResolvedValue(mockError);

    const { result } = renderHook(() => useLogin());

    await result.current.loginWithGoogle();

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe('Google login failed');
    });
  });

  it('should reset state when resetState is called', async () => {
    const mockError = {
      success: false,
      error: 'Some error'
    };

    authService.loginUser.mockResolvedValue(mockError);

    const { result } = renderHook(() => useLogin());

    await result.current.login('test@example.com', 'Password123!');

    await waitFor(() => {
      expect(result.current.error).toBe('Some error');
    });

    await waitFor(() => {
      result.current.resetState();
    });

    await waitFor(() => {
      expect(result.current.error).toBe(null);
      expect(result.current.loading).toBe(false);
    });
  });

  it('should handle exceptions during login', async () => {
    authService.loginUser.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useLogin());

    await result.current.login('test@example.com', 'Password123!');

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe('Network error');
    });
  });
});
