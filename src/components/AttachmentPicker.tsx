'use client';

import React, { useRef, useState } from 'react';
import { Paperclip, Image as ImageIcon, Video, FileText, Music, X, Loader2 } from 'lucide-react';
import type { MessageAttachment } from '@/services/messageService';
import {
  uploadMultipleAttachments,
  validateFile,
  formatFileSize,
  ALLOWED_FILE_TYPES,
} from '@/services/attachmentService';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface AttachmentPickerProps {
  onAttachmentsSelected: (attachments: MessageAttachment[]) => void;
  senderId: string;
  disabled?: boolean;
  maxFiles?: number;
}

export const AttachmentPicker: React.FC<AttachmentPickerProps> = ({
  onAttachmentsSelected,
  senderId,
  disabled = false,
  maxFiles = 5,
}) => {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const documentInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const allFilesInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelection = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);

    const fileArray = Array.from(files).slice(0, maxFiles);
    for (const file of fileArray) {
      const check = validateFile(file);
      if (!check.valid) {
        setError(check.error || `Invalid file: ${file.name}`);
        return;
      }
    }

    setSelectedFiles(fileArray);
    setUploading(true);
    setUploadProgress(20);

    try {
      const uploaded = await uploadMultipleAttachments(fileArray, senderId, (p) => {
        setUploadProgress(Math.round(p));
      });
      setUploadProgress(100);
      onAttachmentsSelected(uploaded);
      setSelectedFiles([]);
    } catch (err) {
      console.error('Upload error:', err);
      setError(err instanceof Error ? err.message : 'Failed to upload attachments');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={imageInputRef}
        type="file"
        multiple
        accept={ALLOWED_FILE_TYPES.image.join(',')}
        className="hidden"
        onChange={(e) => void handleFileSelection(e.target.files)}
      />
      <input
        ref={videoInputRef}
        type="file"
        multiple
        accept={ALLOWED_FILE_TYPES.video.join(',')}
        className="hidden"
        onChange={(e) => void handleFileSelection(e.target.files)}
      />
      <input
        ref={documentInputRef}
        type="file"
        multiple
        accept={ALLOWED_FILE_TYPES.document.join(',')}
        className="hidden"
        onChange={(e) => void handleFileSelection(e.target.files)}
      />
      <input
        ref={audioInputRef}
        type="file"
        multiple
        accept={ALLOWED_FILE_TYPES.audio.join(',')}
        className="hidden"
        onChange={(e) => void handleFileSelection(e.target.files)}
      />
      <input
        ref={allFilesInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => void handleFileSelection(e.target.files)}
      />

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={disabled || uploading}
              title="Attach files"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Paperclip className="h-4 w-4" />
              )}
            </Button>
          }
        />
        <DropdownMenuContent align="start">
          <DropdownMenuItem onClick={() => imageInputRef.current?.click()}>
            <ImageIcon className="mr-2 h-4 w-4" />
            Images
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => videoInputRef.current?.click()}>
            <Video className="mr-2 h-4 w-4" />
            Videos
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => documentInputRef.current?.click()}>
            <FileText className="mr-2 h-4 w-4" />
            Documents
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => audioInputRef.current?.click()}>
            <Music className="mr-2 h-4 w-4" />
            Audio
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => allFilesInputRef.current?.click()}>
            <Paperclip className="mr-2 h-4 w-4" />
            Any File
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {uploading && (
        <div className="space-y-1">
          <div className="flex flex-wrap gap-1">
            {selectedFiles.map((f) => (
              <Badge key={f.name} variant="secondary" className="text-xs">
                {f.name} ({formatFileSize(f.size)})
              </Badge>
            ))}
          </div>
          <Progress value={uploadProgress} className="h-1.5" />
        </div>
      )}

      {error && (
        <Alert variant="destructive" className="py-2">
          <AlertDescription className="flex items-center justify-between text-xs">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)}>
              <X className="h-3.5 w-3.5" />
            </button>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};

export default AttachmentPicker;
