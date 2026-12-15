'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getUserById, updateUser } from '@/services/userService';
import { getCourses, type Course } from '@/services/courseService';
import { updateUserAssignedCourses, updateUserRole } from '@/services/authService';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

export default function EditUserPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const userId = params.id;

  const [loading, setLoading] = useState(true);
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<'admin' | 'student'>('student');
  const [assignedCourseIds, setAssignedCourseIds] = useState<string[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [u, allCourses] = await Promise.all([getUserById(userId), getCourses()]);
        if (!u) {
          toast.error('User not found');
          router.replace('/users');
          return;
        }
        setDisplayName(u.displayName || '');
        setRole(u.role);
        setAssignedCourseIds(u.assignedCourseIds || []);
        setCourses(allCourses);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load user');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userId, router]);

  const toggleCourse = (courseId: string) => {
    setAssignedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await updateUser(userId, { displayName: displayName.trim() });
      await updateUserRole(userId, role);
      await updateUserAssignedCourses(userId, assignedCourseIds);
      toast.success('User updated');
      router.push(`/users/${userId}`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update user');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            nativeButton={false}
            render={<Link href={`/users/${userId}`} />}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">Edit User</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>User Settings</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Display Name</Label>
                  <Input
                    id="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select value={role} onValueChange={(v) => setRole(v as 'admin' | 'student')}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="student">Student</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Assigned Courses</Label>
                  <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border p-3">
                    {courses.map((c) => (
                      <label key={c.id} className="flex cursor-pointer items-center gap-2 text-sm">
                        <Checkbox
                          checked={assignedCourseIds.includes(c.id)}
                          onCheckedChange={() => toggleCourse(c.id)}
                        />
                        <span>{c.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={`/users/${userId}`} />}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
