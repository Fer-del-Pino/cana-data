import React from 'react';

interface LoadingSpinnerProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: 'h-6 w-6 border-2',
  md: 'h-10 w-10 border-[3px]',
  lg: 'h-12 w-12 border-4',
};

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  className = '',
  size = 'lg',
}) => (
  <div className={`flex items-center justify-center ${className}`}>
    <div
      className={`animate-spin rounded-full border-accent border-t-transparent ${sizeClasses[size]}`}
    />
  </div>
);