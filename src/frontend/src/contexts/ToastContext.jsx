import { createContext, useState, useCallback, useRef } from 'react';
import Toast from '../components/ui/Toast';
import '../components/ui/ToastContainer.css';

/**
 * Toast Context
 * Provides global access to toast notifications throughout the app
 */
const ToastContext = createContext();

let toastId = 0;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  // Keep track of timeout IDs so we can clear them if a toast is removed manually
  const timersRef = useRef(new Map());

  const removeToast = useCallback((id) => {
    // Allow id to be string (from dataset) or number; coerce to number for comparison
    const targetId = typeof id === 'string' ? Number(id) : id;

    // Clear any pending timer for this toast
    const timer = timersRef.current.get(targetId);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(targetId);
    }

    setToasts((prevToasts) => prevToasts.filter((toast) => toast.id !== targetId));
  }, []);

  const addToast = useCallback((message, type = 'info', duration = 5000) => {
    const id = toastId++;
    const toast = { id, message, type, duration };

    setToasts((prevToasts) => [...prevToasts, toast]);

    // Auto-dismiss after duration
    if (duration > 0) {
      const timerId = setTimeout(() => {
        // remove from timers map when it fires
        timersRef.current.delete(id);
        removeToast(id);
      }, duration);
      timersRef.current.set(id, timerId);
    }

    return id;
  }, [removeToast]);

  const success = useCallback((message, duration) => {
    return addToast(message, 'success', duration);
  }, [addToast]);

  const error = useCallback((message, duration) => {
    return addToast(message, 'error', duration);
  }, [addToast]);

  const warning = useCallback((message, duration) => {
    return addToast(message, 'warning', duration);
  }, [addToast]);

  const info = useCallback((message, duration) => {
    return addToast(message, 'info', duration);
  }, [addToast]);

  const value = {
    toasts,
    addToast,
    removeToast,
    success,
    error,
    warning,
    info
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-container">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            {...toast}
            onClose={removeToast}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export default ToastContext;
