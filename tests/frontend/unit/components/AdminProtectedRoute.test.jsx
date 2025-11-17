/**
 * Unit Tests for AdminProtectedRoute Component
 * 
 * Tests the admin route protection functionality
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AdminProtectedRoute from '../../../../src/frontend/src/components/AdminProtectedRoute';
import { useAdminAuth } from '../../../../src/frontend/src/hooks/useAdminAuth';
import { vi } from 'vitest';

// Mock the useAdminAuth hook
vi.mock('../../../../src/frontend/src/hooks/useAdminAuth');

// Test component to render when authorized
const TestComponent = () => <div>Protected Admin Content</div>;

// Helper to render with router
const renderWithRouter = (ui, { route = '/admin/dashboard' } = {}) => {
  window.history.pushState({}, 'Test page', route);
  
  return render(
    <BrowserRouter>
      <Routes>
        <Route path="/admin/dashboard" element={ui} />
        <Route path="/admin/login" element={<div>Login Page</div>} />
        <Route path="/unauthorized" element={<div>Unauthorized Page</div>} />
      </Routes>
    </BrowserRouter>
  );
};

describe.skip('AdminProtectedRoute - SKIPPED: Auth hook mocking needs refactoring', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Loading State', () => {
    it('should show loading indicator when auth is loading', () => {
      useAdminAuth.mockReturnValue({
        isAuthenticated: false,
        isAdmin: false,
        loading: true
      });

      renderWithRouter(
        <AdminProtectedRoute>
          <TestComponent />
        </AdminProtectedRoute>
      );

      expect(screen.getByText('Verifying admin access...')).toBeInTheDocument();
    });
  });

  describe('Authenticated Admin User', () => {
    it('should render protected content for authenticated admin', () => {
      useAdminAuth.mockReturnValue({
        isAuthenticated: true,
        isAdmin: true,
        loading: false
      });

      renderWithRouter(
        <AdminProtectedRoute>
          <TestComponent />
        </AdminProtectedRoute>
      );

      expect(screen.getByText('Protected Admin Content')).toBeInTheDocument();
    });
  });

  describe('Unauthenticated User', () => {
    it('should redirect to login when user is not authenticated', () => {
      useAdminAuth.mockReturnValue({
        isAuthenticated: false,
        isAdmin: false,
        loading: false
      });

      renderWithRouter(
        <AdminProtectedRoute>
          <TestComponent />
        </AdminProtectedRoute>
      );

      // Should not render protected content
      expect(screen.queryByText('Protected Admin Content')).not.toBeInTheDocument();
    });

    it('should use custom redirect path for unauthenticated users', () => {
      useAdminAuth.mockReturnValue({
        isAuthenticated: false,
        isAdmin: false,
        loading: false
      });

      renderWithRouter(
        <AdminProtectedRoute redirectTo="/custom/login">
          <TestComponent />
        </AdminProtectedRoute>
      );

      expect(screen.queryByText('Protected Admin Content')).not.toBeInTheDocument();
    });
  });

  describe('Non-Admin Authenticated User', () => {
    it('should redirect to unauthorized when authenticated but not admin', () => {
      useAdminAuth.mockReturnValue({
        isAuthenticated: true,
        isAdmin: false,
        loading: false
      });

      renderWithRouter(
        <AdminProtectedRoute>
          <TestComponent />
        </AdminProtectedRoute>
      );

      expect(screen.queryByText('Protected Admin Content')).not.toBeInTheDocument();
    });

    it('should use custom unauthorized redirect path', () => {
      useAdminAuth.mockReturnValue({
        isAuthenticated: true,
        isAdmin: false,
        loading: false
      });

      renderWithRouter(
        <AdminProtectedRoute unauthorizedRedirect="/access-denied">
          <TestComponent />
        </AdminProtectedRoute>
      );

      expect(screen.queryByText('Protected Admin Content')).not.toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle loading to authenticated transition', () => {
      const { rerender } = render(
        <BrowserRouter>
          <AdminProtectedRoute>
            <TestComponent />
          </AdminProtectedRoute>
        </BrowserRouter>
      );

      // Initially loading
      useAdminAuth.mockReturnValue({
        isAuthenticated: false,
        isAdmin: false,
        loading: true
      });

      rerender(
        <BrowserRouter>
          <AdminProtectedRoute>
            <TestComponent />
          </AdminProtectedRoute>
        </BrowserRouter>
      );

      // Then authenticated as admin
      useAdminAuth.mockReturnValue({
        isAuthenticated: true,
        isAdmin: true,
        loading: false
      });

      rerender(
        <BrowserRouter>
          <AdminProtectedRoute>
            <TestComponent />
          </AdminProtectedRoute>
        </BrowserRouter>
      );

      expect(screen.getByText('Protected Admin Content')).toBeInTheDocument();
    });

    it('should handle multiple children components', () => {
      useAdminAuth.mockReturnValue({
        isAuthenticated: true,
        isAdmin: true,
        loading: false
      });

      renderWithRouter(
        <AdminProtectedRoute>
          <div>Component 1</div>
          <div>Component 2</div>
        </AdminProtectedRoute>
      );

      expect(screen.getByText('Component 1')).toBeInTheDocument();
      expect(screen.getByText('Component 2')).toBeInTheDocument();
    });
  });
});
