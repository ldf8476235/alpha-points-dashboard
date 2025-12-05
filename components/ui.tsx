import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-[#1e2329] border border-[#2b3139] rounded-xl shadow-xl ${className}`}>
    {children}
  </div>
);

export const Label: React.FC<{ htmlFor: string; children: React.ReactNode }> = ({ htmlFor, children }) => (
  <label htmlFor={htmlFor} className="block text-sm font-medium text-[#848e9c] mb-2">
    {children}
  </label>
);

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
  <input
    {...props}
    className={`w-full bg-[#2b3139] border border-transparent focus:border-[#FCD535] text-white rounded-lg px-4 py-3 focus:outline-none transition-all placeholder-[#474d57] ${props.className}`}
  />
);

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = (props) => (
  <textarea
    {...props}
    className={`w-full bg-[#2b3139] border border-transparent focus:border-[#FCD535] text-white rounded-lg px-4 py-3 focus:outline-none transition-all placeholder-[#474d57] ${props.className}`}
  />
);

export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'outline' }> = ({ variant = 'primary', className = '', ...props }) => {
  const baseStyle = "px-6 py-2.5 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm";
  const variants = {
    primary: "bg-[#FCD535] hover:bg-[#f0ca32] text-[#1e2329]",
    secondary: "bg-[#2b3139] hover:bg-[#3a4149] text-[#EAECEF]",
    outline: "border border-[#474d57] text-[#EAECEF] hover:bg-[#2b3139]"
  };

  return (
    <button className={`${baseStyle} ${variants[variant]} ${className}`} {...props} />
  );
};

export const Modal: React.FC<{ isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }> = ({ isOpen, onClose, title, children }) => {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        ref={modalRef}
        className="bg-[#1e2329] w-full max-w-md rounded-2xl shadow-2xl border border-[#2b3139] transform transition-all animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]"
      >
        <div className="flex items-center justify-between p-6 border-b border-[#2b3139]">
          <h3 className="text-xl font-bold text-[#EAECEF]">{title}</h3>
          <button onClick={onClose} className="text-[#848e9c] hover:text-[#EAECEF] transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto custom-scrollbar">
          {children}
        </div>
      </div>
    </div>
  );
};