'use client';

import React, { useState, useCallback } from 'react';
import { CloudUpload } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DragDropZoneProps {
  onFilesDropped: (files: File[]) => void;
  acceptedTypes?: string;
  multiple?: boolean;
  children?: React.ReactNode;
  disabled?: boolean;
  title?: string;
  subtitle?: string;
  className?: string;
}

export const DragDropZone: React.FC<DragDropZoneProps> = ({
  onFilesDropped,
  acceptedTypes,
  multiple = true,
  children,
  disabled = false,
  title = 'Drop files here',
  subtitle = 'Release to attach',
  className,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const validateFileType = useCallback(
    (file: File): boolean => {
      if (!acceptedTypes) return true;
      const accepted = acceptedTypes.split(',').map((t) => t.trim());
      if (
        accepted.some((t) =>
          t.includes('*') ? file.type.startsWith(t.replace('*', '')) : file.type === t
        )
      ) {
        return true;
      }
      const ext = `.${file.name.split('.').pop()?.toLowerCase()}`;
      return accepted.some((t) => t.startsWith('.') && t.toLowerCase() === ext);
    },
    [acceptedTypes]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (disabled) return;

    const dropped = Array.from(e.dataTransfer.files).filter(validateFileType);
    if (dropped.length > 0) {
      onFilesDropped(multiple ? dropped : [dropped[0]]);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn('relative', className)}
    >
      {children}
      {isDragOver && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-primary bg-background/90 backdrop-blur-xs">
          <CloudUpload className="mb-2 h-10 w-10 text-primary" />
          <p className="text-sm font-semibold">{title}</p>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
      )}
    </div>
  );
};

export default DragDropZone;
