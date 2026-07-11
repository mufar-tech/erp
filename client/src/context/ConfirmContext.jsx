import { createContext, useContext, useState, useCallback } from 'react';
import { FiAlertTriangle, FiX } from 'react-icons/fi';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Delete',
    variant: 'danger',
    resolve: null,
  });

  const confirm = useCallback((message, title) => {
    if (typeof message === 'object') {
      const opts = message;
      return new Promise((resolve) => {
        setState({
          open: true,
          title: opts.title || 'Confirm',
          message: opts.message || '',
          confirmLabel: opts.confirmLabel || 'Delete',
          variant: opts.variant || 'danger',
          resolve,
        });
      });
    }
    return new Promise((resolve) => {
      setState({ open: true, title: title || 'Confirm', message, confirmLabel: 'Delete', variant: 'danger', resolve });
    });
  }, []);

  const handleConfirm = () => {
    state.resolve(true);
    setState({ open: false, resolve: null });
  };

  const handleCancel = () => {
    state.resolve(false);
    setState({ open: false, resolve: null });
  };

  const isDanger = state.variant === 'danger';

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state.open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={handleCancel} />
          <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-sm p-6 text-center">
            <button onClick={handleCancel} className="absolute top-3 right-3 p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400">
              <FiX className="w-4 h-4" />
            </button>
            <div className={`w-14 h-14 ${isDanger ? 'bg-red-100 dark:bg-red-900/30' : 'bg-yellow-100 dark:bg-yellow-900/30'} rounded-full flex items-center justify-center mx-auto mb-4`}>
              <FiAlertTriangle className={`w-7 h-7 ${isDanger ? 'text-red-600' : 'text-yellow-600'}`} />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{state.title}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 whitespace-pre-line">{state.message}</p>
            <div className="flex gap-3 justify-center">
              <button onClick={handleCancel} className="btn-secondary px-6">Cancel</button>
              <button onClick={handleConfirm} className={isDanger ? 'btn-danger px-6' : 'btn-primary px-6'}>{state.confirmLabel}</button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error('useConfirm must be used within ConfirmProvider');
  return context;
};
