import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  gradient?: 'none' | 'primary' | 'success' | 'warning' | 'danger' | 'accent';
}

export default function Card({ children, className = '', hover = false, gradient = 'none' }: CardProps) {
  const gradientClasses = {
    none: 'bg-white',
    primary: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white',
    success: 'bg-gradient-to-br from-emerald-500 to-green-600 text-white',
    warning: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white',
    danger: 'bg-gradient-to-br from-red-500 to-rose-600 text-white',
    accent: 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white',
  };

  return (
    <div
      className={`rounded-2xl shadow-lg border border-slate-100/50 ${gradientClasses[gradient]} ${hover ? 'card-hover' : ''} transition-all duration-300 ${className}`}
    >
      {children}
    </div>
  );
}
