import React from 'react';
import { useCart } from '../context/CartContext';

export default function Toast() {
  const { toast } = useCart();
  if (!toast) return null;

  const isError = toast.type === 'error';
  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-6 z-[70] w-[calc(100%-2rem)] sm:w-auto sm:max-w-md pointer-events-none">
      <div
        className={`pointer-events-auto flex items-center gap-gutter-sm px-gutter-md py-3 rounded-md shadow-xl border ${
          isError
            ? 'bg-red-50 border-red-200 text-error'
            : 'bg-primary text-on-primary border-primary'
        }`}
        role="status"
      >
        <span className="material-symbols-outlined text-[20px]">{isError ? 'error' : 'check_circle'}</span>
        <p className="font-body text-body-md font-medium">{toast.message}</p>
      </div>
    </div>
  );
}
