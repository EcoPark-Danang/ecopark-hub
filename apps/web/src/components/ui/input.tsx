import * as React from 'react';

import { cn } from 'cn';

type InputProps = React.ComponentProps<'input'> & {
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
};

function Input({ className, type, startIcon, endIcon, ...props }: InputProps) {
  const input = (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-10 w-full min-w-0 rounded-md border border-input bg-transparent px-3.5 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30',
        'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
        startIcon && 'pl-10',
        endIcon && 'pr-11',
        className,
      )}
      {...props}
    />
  );

  if (!startIcon && !endIcon) {
    return input;
  }

  return (
    <div className="relative w-full" data-slot="input-wrapper">
      {startIcon ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 flex size-4 -translate-y-1/2 items-center justify-center text-muted-foreground [&>svg]:size-4"
        >
          {startIcon}
        </span>
      ) : null}
      {input}
      {endIcon ? (
        <span className="pointer-events-none absolute right-2 top-1/2 flex -translate-y-1/2 items-center text-muted-foreground [&>svg]:size-4">
          {endIcon}
        </span>
      ) : null}
    </div>
  );
}

export { Input, type InputProps };
