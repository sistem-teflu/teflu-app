'use client';

import * as React from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ImageUploadFieldProps {
  name?: string;
  currentUrl?: string | null;
  label?: string;
  /** Si se pasa, habilita el botón para quitar la imagen actual. */
  onRemove?: () => void;
  removing?: boolean;
  shape?: 'circle' | 'rounded';
}

export function ImageUploadField({
  name = 'image',
  currentUrl,
  label = 'Seleccionar imagen',
  onRemove,
  removing = false,
  shape = 'rounded',
}: ImageUploadFieldProps) {
  const [preview, setPreview] = React.useState<string | null>(currentUrl ?? null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setPreview(currentUrl ?? null);
  }, [currentUrl]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
  };

  const handleClearSelection = () => {
    if (inputRef.current) inputRef.current.value = '';
    setPreview(currentUrl ?? null);
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div
        className={cn(
          'flex size-20 shrink-0 items-center justify-center overflow-hidden border bg-muted',
          shape === 'circle' ? 'rounded-full' : 'rounded-lg',
        )}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Vista previa" className="size-full object-cover" />
        ) : (
          <ImagePlus className="size-6 text-muted-foreground" aria-hidden />
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            id={name}
            name={name}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleChange}
            className="sr-only"
          />
          <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
            <ImagePlus /> {preview ? 'Cambiar foto' : label}
          </Button>

          {preview && preview !== currentUrl && (
            <Button type="button" variant="ghost" size="sm" onClick={handleClearSelection}>
              Deshacer
            </Button>
          )}

          {currentUrl && onRemove && (
            <Button type="button" variant="destructive" size="sm" onClick={onRemove} disabled={removing}>
              <Trash2 /> {removing ? 'Eliminando…' : 'Quitar'}
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">JPG, PNG o WebP. Máximo 5 MB.</p>
      </div>
    </div>
  );
}