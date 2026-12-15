'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, Plus, Search, Pin, PinOff, Pencil, Trash2, Eye, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import {
  getCourses,
  getAssignedCourses,
  deleteCourse,
  toggleCoursePinStatus,
  getModuleStatsForCourses,
  type Course,
  type ModuleStats,
} from '@/services/courseService';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function CoursesPage() {
  const { currentUser, isAdmin } = useAuth();
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [moduleStats, setModuleStats] = useState<Record<string, ModuleStats>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCourses = useCallback(async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      const list = isAdmin ? await getCourses() : await getAssignedCourses(currentUser.uid);

      list.sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return b.createdAt.getTime() - a.createdAt.getTime();
      });

      setCourses(list);

      if (list.length > 0) {
        const stats = await getModuleStatsForCourses(list.map((c) => c.id));
        setModuleStats(stats);
      }
    } catch (err) {
      console.error('Failed to load courses:', err);
      toast.error('Failed to load courses');
    } finally {
      setLoading(false);
    }
  }, [currentUser, isAdmin]);

  useEffect(() => {
    void Promise.resolve().then(() => loadCourses());
  }, [loadCourses]);

  const handleTogglePin = async (course: Course) => {
    try {
      const nextPin = await toggleCoursePinStatus(course.id);
      toast.success(nextPin ? 'Course pinned' : 'Course unpinned');
      loadCourses();
    } catch (err) {
      console.error('Error toggling pin:', err);
      toast.error('Failed to update pin status');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await deleteCourse(deleteTarget.id);
      toast.success(`Deleted "${deleteTarget.title}"`);
      setDeleteTarget(null);
      loadCourses();
    } catch (err) {
      console.error('Error deleting course:', err);
      toast.error('Failed to delete course');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = courses.filter(
    (c) =>
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Courses</h1>
          <p className="text-sm text-muted-foreground">
            Manage courses, modules, and learning content.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadCourses} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          {isAdmin && (
            <Button size="sm" nativeButton={false} render={<Link href="/courses/create" />}>
              <Plus className="mr-2 h-4 w-4" />
              Create Course
            </Button>
          )}
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search courses by title or category..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-64 w-full rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <BookOpen className="h-10 w-10 text-muted-foreground/60" />
            <h3 className="mt-4 text-lg font-semibold">No courses found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {search
                ? 'Try adjusting your search query.'
                : 'Create your first course to get started.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => {
            const stats = moduleStats[course.id];
            return (
              <Card key={course.id} className="flex flex-col overflow-hidden">
                <div
                  onClick={() => router.push(`/courses/${course.id}`)}
                  className="relative h-36 w-full cursor-pointer bg-muted"
                >
                  {course.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={course.thumbnailUrl}
                      alt={course.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <BookOpen className="h-10 w-10 text-muted-foreground/50" />
                    </div>
                  )}
                  <div className="absolute right-2 top-2 flex gap-1">
                    {course.isPinned && <Badge>Pinned</Badge>}
                    <Badge variant={course.isPublished ? 'default' : 'secondary'}>
                      {course.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                  </div>
                </div>

                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle
                      onClick={() => router.push(`/courses/${course.id}`)}
                      className="cursor-pointer text-base hover:underline"
                    >
                      {course.title}
                    </CardTitle>
                  </div>
                  <Badge variant="outline" className="w-fit text-[11px]">
                    {course.category || 'Uncategorized'}
                  </Badge>
                </CardHeader>

                <CardContent className="flex-1 pb-3">
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {course.description || 'No description provided.'}
                  </p>
                  {stats && (
                    <p className="mt-3 text-xs text-muted-foreground">
                      {stats.total} modules ({stats.published} published)
                    </p>
                  )}
                </CardContent>

                <CardFooter className="flex items-center justify-between border-t bg-muted/20 px-4 py-2.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    nativeButton={false}
                    render={<Link href={`/courses/${course.id}`} />}
                  >
                    <Eye className="mr-1.5 h-3.5 w-3.5" />
                    Open
                  </Button>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleTogglePin(course)}
                        title={course.isPinned ? 'Unpin' : 'Pin'}
                      >
                        {course.isPinned ? (
                          <PinOff className="h-4 w-4" />
                        ) : (
                          <Pin className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Edit"
                        nativeButton={false}
                        render={<Link href={`/courses/${course.id}/edit`} />}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(course)}
                        title="Delete"
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Course</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{deleteTarget?.title}&rdquo;? This will
              deactivate or remove the course.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
