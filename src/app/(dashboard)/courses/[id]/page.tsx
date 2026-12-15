'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  FolderOpen,
  GripVertical,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getCourseById,
  getModulesByCourseId,
  createModule,
  deleteModule,
  type Course,
  type Module,
} from '@/services/courseService';
import { useAuth } from '@/context/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function CourseDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { isAdmin } = useAuth();
  const courseId = params.id;

  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [modTitle, setModTitle] = useState('');
  const [modDesc, setModDesc] = useState('');
  const [modPublished, setModPublished] = useState(true);
  const [savingMod, setSavingMod] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Module | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [c, mods] = await Promise.all([
        getCourseById(courseId),
        getModulesByCourseId(courseId),
      ]);
      setCourse(c);
      setModules(mods.sort((a, b) => a.order - b.order));
    } catch (err) {
      console.error(err);
      toast.error('Failed to load course details');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, [loadData]);

  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modTitle.trim()) return;
    try {
      setSavingMod(true);
      await createModule({
        courseId,
        title: modTitle.trim(),
        description: modDesc.trim(),
        order: modules.length + 1,
        content: {
          videos: [],
          notes: [],
          pdfs: [],
          images: [],
          audios: [],
          links: [],
        },
        isPublished: modPublished,
        prerequisites: [],
      });
      toast.success('Module created');
      setAddOpen(false);
      setModTitle('');
      setModDesc('');
      loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to create module');
    } finally {
      setSavingMod(false);
    }
  };

  const handleDeleteModule = async () => {
    if (!deleteTarget) return;
    try {
      await deleteModule(deleteTarget.id);
      toast.success('Module deleted');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete module');
    }
  };

  return (
    <ProtectedRoute checkCourseAccess>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" nativeButton={false} render={<Link href="/courses" />}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
            <div>
              {loading ? (
                <Skeleton className="h-7 w-48" />
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight">
                    {course?.title || 'Course'}
                  </h1>
                  {course && (
                    <Badge variant={course.isPublished ? 'default' : 'secondary'}>
                      {course.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                  )}
                </div>
              )}
              <p className="text-sm text-muted-foreground">
                {course?.category} {course?.description ? `— ${course.description}` : ''}
              </p>
            </div>
          </div>

          {isAdmin && (
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/courses/${courseId}/edit`} />}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit Course
                </Button>
              <Button size="sm" onClick={() => setAddOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Module
              </Button>
            </div>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Modules ({modules.length})</CardTitle>
            <CardDescription>Click a module to manage its videos, notes, PDFs, and media.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : modules.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <FolderOpen className="h-10 w-10 text-muted-foreground/50" />
                <p className="mt-3 text-sm text-muted-foreground">No modules yet.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {modules.map((mod) => {
                  const totalItems =
                    (mod.content?.videos?.length || 0) +
                    (mod.content?.notes?.length || 0) +
                    (mod.content?.pdfs?.length || 0) +
                    (mod.content?.images?.length || 0) +
                    (mod.content?.audios?.length || 0) +
                    (mod.content?.links?.length || 0);

                  return (
                    <div
                      key={mod.id}
                      className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/40"
                    >
                      <div
                        onClick={() =>
                          router.push(`/courses/${courseId}/modules/${mod.id}`)
                        }
                        className="flex flex-1 cursor-pointer items-center gap-3"
                      >
                        <GripVertical className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">
                              {mod.order}. {mod.title}
                            </span>
                            <Badge variant={mod.isPublished ? 'default' : 'secondary'}>
                              {mod.isPublished ? 'Published' : 'Draft'}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {totalItems} content item{totalItems === 1 ? '' : 's'}
                            {mod.description ? ` • ${mod.description}` : ''}
                          </p>
                        </div>
                      </div>
                      {isAdmin && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(mod)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Module</DialogTitle>
            <DialogDescription>Create a new module inside this course.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateModule} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="modTitle">Module Title</Label>
              <Input
                id="modTitle"
                value={modTitle}
                onChange={(e) => setModTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="modDesc">Description</Label>
              <Textarea
                id="modDesc"
                rows={3}
                value={modDesc}
                onChange={(e) => setModDesc(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <Label htmlFor="modPub">Published</Label>
              <Switch
                id="modPub"
                checked={modPublished}
                onCheckedChange={setModPublished}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingMod}>
                {savingMod && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Module
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Module</DialogTitle>
            <DialogDescription>
              Delete &ldquo;{deleteTarget?.title}&rdquo;?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteModule}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  );
}
