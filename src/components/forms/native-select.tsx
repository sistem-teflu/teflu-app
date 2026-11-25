import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Lista desplegable NATIVA con el aspecto del Input de shadcn.
 * Se usa en lugar del <Select> de Radix porque dentro de formularios con Server Actions el <select>
 * nativo envía su valor sin código extra y en móviles abre el selector del sistema.
 */
const NativeSelect = React.forwardRef<HTMLSelectElement, React.ComponentProps<'select'>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
NativeSelect.displayName = 'NativeSelect';

export { NativeSelect };
