import { CircleAlert, CircleCheck } from 'lucide-react';
import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(null);
const VISIBLE_MS = 4000;

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef();

  const showToast = useCallback((message, tone = 'success') => {
    clearTimeout(timer.current);
    setToast({ message, tone });
    timer.current = setTimeout(() => setToast(null), VISIBLE_MS);
  }, []);

  const Icon = toast?.tone === 'error' ? CircleAlert : CircleCheck;
  return (
    <ToastContext value={showToast}>
      {children}
      <div className="toast-region" role="status">
        {toast && (
          <div className={`toast toast-${toast.tone}`}>
            <Icon size={16} aria-hidden="true" />
            {toast.message}
          </div>
        )}
      </div>
    </ToastContext>
  );
}

export const useToast = () => useContext(ToastContext);
