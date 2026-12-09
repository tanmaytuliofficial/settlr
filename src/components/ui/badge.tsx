import * as React from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'lime' | 'success' | 'danger' | 'warning';
}

export function Badge({
  className,
  variant = 'default',
  ...props
}: BadgeProps) {
  const styles = {
    default: 'bg-[#1B1F24] text-[#939CA6] border-[#262B31]',
    lime: 'bg-[#C8FF29]/15 text-[#C8FF29] border-[#C8FF29]/30',
    success: 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/30',
    danger: 'bg-[#FF5C5C]/15 text-[#FF5C5C] border-[#FF5C5C]/30',
    warning: 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/30',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        styles[variant],
        className
      )}
      {...props}
    />
  );
}
