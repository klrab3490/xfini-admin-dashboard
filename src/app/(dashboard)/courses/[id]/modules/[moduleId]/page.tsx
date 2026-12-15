'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Video,
  FileText,
  File,
  Image as ImageIcon,
  Music,
  Link2,
  Plus,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getModuleById,
  createTextNote,
  uploadContentWithProgress,
  deleteContent,
  updateContentOrder,
  type Module,
  type ContentItem,
} from '@/services/courseService';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { SortableContentList } from '@/components/SortableContentList';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

const CONTENT_TYPES: Array<{
  key: keyof Module['content'];
  label: string;
  icon: React.ElementType;
}> = [
  { key: 'videos', label: 'Videos', icon: Video },
  { key: 'pdfs', label: 'PDFs', icon: File },
  { key: 'notes', label: 'Notes', icon: FileText },
  { key: 'images', label: 'Images', icon: ImageIcon },
  { key: 'audios', label: 'Audio', icon: Music },
  { key: 'links', label: 'Links', icon: Link2 },
];

export default function ModuleDetailPage() {
  const params = useParams<{ id: string; moduleId: string }>();
  const { id: courseId, moduleId } = params;

  const [mod, setMod] = useState<Module | null>(null);
  const [loading, setLoading] = useState(true);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadType, setUploadType] = useState<'video' | 'pdf' | 'image' | 'audio'>('pdf');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  const loadModule = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getModuleById(moduleId);
      setMod(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load module');
    } finally {
      setLoading(false);
    }
  }, [moduleId]);

  useEffect(() => {
    void Promise.resolve().then(() => loadModule());
  }, [loadModule]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteText.trim()) return;
    try {
      setSavingNote(true);
      await createTextNote(moduleId, noteTitle.trim(), noteText.trim());
      toast.success('Note added');
      setNoteOpen(false);
      setNoteTitle('');
      setNoteText('');
      loadModule();
    } catch (err) {
      console.error(err);
      toast.error('Failed to add note');
    } finally {
      setSavingNote(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !uploadTitle.trim()) return;
    try {
      setUploading(true);
      setUploadProgress(0);
      await uploadContentWithProgress(
        courseId,
        moduleId,
        uploadFile,
        uploadType,
        uploadTitle.trim(),
        undefined,
        (_fileName, pct) => setUploadProgress(pct)
      );
      toast.success('Content uploaded');
      setUploadOpen(false);
      setUploadTitle('');
      setUploadFile(null);
      loadModule();
    } catch (err) {
      console.error(err);
      toast.error('Failed to upload content');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteItem = async (
    type: 'video' | 'note' | 'pdf' | 'image' | 'audio',
    item: ContentItem
  ) => {
    if (!item.url) {
      toast.error('Text notes cannot be deleted via file URL');
      return;
    }
    try {
      await deleteContent(courseId, moduleId, type, item.url);
      toast.success('Content deleted');
      loadModule();
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete content');
    }
  };

  return (
    <ProtectedRoute checkCourseAccess>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              nativeButton={false}
              render={<Link href={`/courses/${courseId}`} />}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              {loading ? (
                <Skeleton className="h-7 w-48" />
              ) : (
                <h1 className="text-2xl font-bold tracking-tight">{mod?.title || 'Module'}</h1>
              )}
              <p className="text-sm text-muted-foreground">{mod?.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setNoteOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Note
            </Button>
            <Button size="sm" onClick={() => setUploadOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Upload File
            </Button>
          </div>
        </div>

        <Tabs defaultValue="videos">
          <TabsList className="flex flex-wrap">
            {CONTENT_TYPES.map(({ key, label, icon: Icon }) => (
              <TabsTrigger key={key} value={key} className="gap-1.5">
                <Icon className="h-3.5 w-3.5" />
                {label}
                <Badge variant="secondary" className="ml-1 text-[10px]">
                  {mod?.content?.[key]?.length || 0}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>

          {CONTENT_TYPES.map(({ key, label }) => {
            const items = mod?.content?.[key] || [];
            const singularType = key.slice(0, -1) as 'video' | 'note' | 'pdf' | 'image' | 'audio';
            return (
              <TabsContent key={key} value={key} className="mt-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{label}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {loading ? (
                      <Skeleton className="h-24 w-full" />
                    ) : (
                      <SortableContentList
                        items={items}
                        contentType={key}
                        emptyMessage={`No ${label.toLowerCase()} in this module yet.`}
                        onReorder={async (reordered) => {
                          try {
                            await updateContentOrder(moduleId, key, reordered);
                            toast.success('Order updated');
                            void loadModule();
                          } catch (err) {
                            console.error(err);
                            toast.error('Failed to reorder content');
                          }
                        }}
                        onDelete={(id) => {
                          const target = items.find((i) => i.id === id);
                          if (target && key !== 'links') {
                            void handleDeleteItem(singularType, target);
                          }
                        }}
                        onTogglePublish={async (id, isPublished) => {
                          try {
                            const updated = items.map((i) =>
                              i.id === id ? { ...i, isPublished } : i
                            );
                            await updateContentOrder(moduleId, key, updated);
                            toast.success(isPublished ? 'Published' : 'Set to draft');
                            void loadModule();
                          } catch (err) {
                            console.error(err);
                            toast.error('Failed to update publish status');
                          }
                        }}
                        onToggleOneTimeView={async (id, isOneTimeView) => {
                          try {
                            const updated = items.map((i) =>
                              i.id === id ? { ...i, isOneTimeView } : i
                            );
                            await updateContentOrder(moduleId, key, updated);
                            toast.success(
                              isOneTimeView ? 'One-Time View enabled' : 'One-Time View disabled'
                            );
                            void loadModule();
                          } catch (err) {
                            console.error(err);
                            toast.error('Failed to update view mode');
                          }
                        }}
                      />
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            );
          })}
        </Tabs>
      </div>

      <Dialog open={noteOpen} onOpenChange={setNoteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Text Note</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddNote} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="noteTitle">Title</Label>
              <Input
                id="noteTitle"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="noteText">Content</Label>
              <Textarea
                id="noteText"
                rows={5}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNoteOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingNote}>
                {savingNote && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Note
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Content</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={uploadType}
                onValueChange={(v) => setUploadType(v as 'video' | 'pdf' | 'image' | 'audio')}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="video">Video</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="image">Image</SelectItem>
                  <SelectItem value="audio">Audio</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="upTitle">Title</Label>
              <Input
                id="upTitle"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="upFile">File</Label>
              <Input
                id="upFile"
                type="file"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                required
              />
            </div>
            {uploading && <Progress value={uploadProgress} />}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={uploading}>
                {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Upload
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  );
}
