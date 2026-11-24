import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'green' | 'blue' | 'orange' | 'red' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'green',
  size = 'md',
  fullWidth = false,
  className = '',
  disabled = false,
  ...props
}) => {
  const baseStyles =
    'relative inline-flex items-center justify-center font-bold uppercase tracking-wider rounded-2xl select-none transition-all duration-100 ease-out focus:outline-none';

  const sizeStyles = {
    sm: 'text-xs px-3 py-2 border-b-2 active:border-b-0 active:translate-y-[2px]',
    md: 'text-sm px-5 py-3 border-b-4 active:border-b-0 active:translate-y-1',
    lg: 'text-base px-6 py-4 border-b-4 active:border-b-0 active:translate-y-1',
    icon: 'p-3 border-b-4 active:border-b-0 active:translate-y-1 aspect-square',
  };

  const variantStyles = {
    green:
      'bg-panda-green text-white border-panda-green-dark hover:bg-panda-green-light active:bg-panda-green',
    blue:
      'bg-panda-blue text-white border-panda-blue-dark hover:brightness-110 active:bg-panda-blue',
    orange:
      'bg-panda-orange text-white border-panda-orange-dark hover:brightness-110 active:bg-panda-orange',
    red:
      'bg-panda-red text-white border-panda-red-dark hover:brightness-110 active:bg-panda-red',
    outline:
      'bg-panda-card text-gray-200 border-panda-border hover:bg-panda-border/40 active:bg-panda-border',
    ghost:
      'bg-transparent text-gray-300 border-transparent hover:bg-panda-card active:translate-y-0 active:border-b-0',
  };

  const disabledStyles = disabled
    ? 'opacity-40 cursor-not-allowed border-b-2 active:translate-y-0 active:border-b-2 hover:bg-inherit pointer-events-none'
    : '';

  return (
    <button
      disabled={disabled}
      className={`
        ${baseStyles}
        ${sizeStyles[size]}
        ${variantStyles[variant]}
        ${fullWidth ? 'w-full' : ''}
        ${disabledStyles}
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
};

