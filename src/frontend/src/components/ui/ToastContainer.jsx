import { useToast } from '../../hooks/useToast';
import Toast from './Toast';
import './ToastContainer.css';

/**
 * Toast Container Component
 * Renders all active toast notifications
 */
const ToastContainer = () => {
  const { toasts, removeToast } = useToast();

  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          {...toast}
          onClose={removeToast}
        />
      ))}
    </div>
  );
};

export default ToastContainer;
