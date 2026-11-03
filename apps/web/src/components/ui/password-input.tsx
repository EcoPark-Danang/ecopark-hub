'use client';

import { useState } from 'react';

import { cn } from 'cn';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';

import { Input, type InputProps } from './input';

type PasswordInputProps = Omit<InputProps, 'type'>;

function PasswordInput({ className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      {...props}
      className={className}
      type={visible ? 'text' : 'password'}
      startIcon={<LockKeyhole />}
      endIcon={
        <button
          aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          aria-pressed={visible}
          className={cn(
            'pointer-events-auto flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors',
            'hover:bg-muted hover:text-foreground',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
          )}
          onClick={() => setVisible((current) => !current)}
          type="button"
        >
          {visible ? (
            <EyeOff aria-hidden="true" className="size-4" />
          ) : (
            <Eye aria-hidden="true" className="size-4" />
          )}
        </button>
      }
    />
  );
}

export { PasswordInput };
