import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        'flex h-10 w-full rounded-xl border border-[#262B31] bg-[#0B0D0E] px-3.5 py-2 text-sm text-[#F5F7F8] placeholder:text-[#656E78] focus:outline-none focus:ring-2 focus:ring-[#C8FF29]/50 focus:border-[#C8FF29]/50 disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';
