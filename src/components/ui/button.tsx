import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8FF29]/60 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-[#C8FF29] text-[#0B0D0E] hover:bg-[#D8FF61] font-semibold shadow-sm',
        secondary:
          'bg-[#1B1F24] text-[#F5F7F8] border border-[#262B31] hover:bg-[#232830]',
        outline:
          'border border-[#262B31] bg-transparent text-[#F5F7F8] hover:bg-[#14171A]',
        ghost: 'text-[#939CA6] hover:text-[#F5F7F8] hover:bg-[#14171A]',
        destructive:
          'bg-[#FF5C5C]/15 text-[#FF5C5C] border border-[#FF5C5C]/30 hover:bg-[#FF5C5C]/25',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-11 rounded-xl px-6 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = 'Button';
