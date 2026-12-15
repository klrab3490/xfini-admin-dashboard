'use client';

import React, { useState, useEffect } from 'react';
import { X, ZoomIn, ZoomOut } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface ImageLightboxProps {
  open: boolean;
  imageUrl: string | null;
  alt: string;
  onClose: () => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({ open, imageUrl, alt, onClose }) => {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (open) {
      void Promise.resolve().then(() => setScale(1));
    }
  }, [open]);

  if (!imageUrl) return null;

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-4xl border-0 bg-black/90 p-2 text-white shadow-2xl sm:p-4">
        <DialogTitle className="sr-only">{alt || 'Image preview'}</DialogTitle>
        <div className="flex items-center justify-between gap-2 pb-2">
          <span className="truncate text-xs text-white/80">{alt}</span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-white hover:bg-white/15 hover:text-white"
              onClick={() => setScale((prev) => Math.max(prev - 0.25, 0.5))}
              aria-label="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-white hover:bg-white/15 hover:text-white"
              onClick={() => setScale((prev) => Math.min(prev + 0.25, 3))}
              aria-label="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-white hover:bg-white/15 hover:text-white"
              onClick={onClose}
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="flex max-h-[75vh] items-center justify-center overflow-auto rounded-md bg-black/40 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={alt}
            style={{ transform: `scale(${scale})` }}
            className="max-h-[70vh] w-auto object-contain transition-transform duration-150"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ImageLightbox;
