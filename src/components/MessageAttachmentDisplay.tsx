'use client';

import React, { useState } from 'react';
import { Download, FileText, Play, Maximize2 } from 'lucide-react';
import type { MessageAttachment } from '@/services/messageService';
import { formatFileSize } from '@/services/attachmentService';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface MessageAttachmentDisplayProps {
  attachments: MessageAttachment[];
  compact?: boolean;
}

export const MessageAttachmentDisplay: React.FC<MessageAttachmentDisplayProps> = ({
  attachments,
  compact = false,
}) => {
  const [selected, setSelected] = useState<MessageAttachment | null>(null);

  if (!attachments || attachments.length === 0) return null;

  const handleDownload = (att: MessageAttachment) => {
    const link = document.createElement('a');
    link.href = att.url;
    link.download = att.name || 'download';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {attachments.map((att) => (
          <div
            key={att.id || att.url}
            className="flex items-center justify-between gap-2 rounded-md border bg-background/60 p-2 text-xs"
          >
            <div className="flex min-w-0 items-center gap-2">
              {att.type === 'image' ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={att.url}
                  alt={att.name}
                  className={`${compact ? 'h-9 w-9' : 'h-12 w-12'} cursor-pointer rounded object-cover`}
                  onClick={() => setSelected(att)}
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-muted">
                  {att.type === 'video' ? (
                    <Play className="h-4 w-4 text-primary" />
                  ) : (
                    <FileText className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate font-medium">{att.name}</p>
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Badge variant="outline" className="px-1 py-0 text-[10px]">
                    {att.type}
                  </Badge>
                  {att.size ? <span>{formatFileSize(att.size)}</span> : null}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {(att.type === 'image' || att.type === 'video') && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setSelected(att)}
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => handleDownload(att)}
              >
                <Download className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate">{selected?.name}</DialogTitle>
          </DialogHeader>
          {selected?.type === 'image' && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={selected.url}
              alt={selected.name}
              className="max-h-[70vh] w-full rounded object-contain"
            />
          )}
          {selected?.type === 'video' && (
            <video src={selected.url} controls className="max-h-[70vh] w-full rounded" />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default MessageAttachmentDisplay;
