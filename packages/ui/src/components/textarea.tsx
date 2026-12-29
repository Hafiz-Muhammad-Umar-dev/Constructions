import * as React from 'react';
import { cn } from '../lib/utils';

export function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      className={cn(
        'flex min-h-28 w-full rounded-xl border border-sand-300 bg-white px-4 py-3 text-[15px] text-ink shadow-sm transition-colors placeholder:text-slate-400 hover:border-sand-400 focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20 disabled:cursor-not-allowed disabled:bg-sand-100 disabled:opacity-60',
        className,
      )}
      {...props}
    />
  );
}
