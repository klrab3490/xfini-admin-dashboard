'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Search, RefreshCw, Eye, Pencil, Trash2, RotateCcw, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getUsers, type UserDetails } from '@/services/userService';
import { deleteUser } from '@/services/authService';
import { resetUserDevice, toggleDeviceRestriction } from '@/services/deviceRestrictionService';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<UserDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'student'>('all');
  const [deleteTarget, setDeleteTarget] = useState<UserDetails | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingDeviceUserId, setUpdatingDeviceUserId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      const list = await getUsers();
      setUsers(list);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadUsers());
  }, [loadUsers]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await deleteUser(deleteTarget.uid);
      toast.success('User deleted');
      setDeleteTarget(null);
      loadUsers();
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete user');
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleDeviceRestriction = async (userId: string, enabled: boolean) => {
    try {
      setUpdatingDeviceUserId(userId);
      await toggleDeviceRestriction(userId, enabled);
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === userId
            ? {
                ...u,
                deviceRestriction: enabled
                  ? { ...(u.deviceRestriction || {}), enabled: true }
                  : { enabled: false },
              }
            : u
        )
      );
      toast.success(`Device restriction ${enabled ? 'enabled' : 'disabled'}`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update device restriction');
    } finally {
      setUpdatingDeviceUserId(null);
    }
  };

  const handleResetDevice = async (userId: string) => {
    try {
      setUpdatingDeviceUserId(userId);
      await resetUserDevice(userId);
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === userId
            ? {
                ...u,
                deviceRestriction: {
                  enabled: u.deviceRestriction?.enabled ?? false,
                },
              }
            : u
        )
      );
      toast.success('Registered device reset');
    } catch (err) {
      console.error(err);
      toast.error('Failed to reset registered device');
    } finally {
      setUpdatingDeviceUserId(null);
    }
  };

  const filtered = users.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      (u.displayName || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Users</h1>
            <p className="text-sm text-muted-foreground">Manage admin and student user accounts.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={loadUsers} disabled={loading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button size="sm" nativeButton={false} render={<Link href="/users/create" />}>
              <Plus className="mr-2 h-4 w-4" />
              Create User
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative max-w-sm flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or email..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            value={roleFilter}
            onValueChange={(v) => setRoleFilter(v as 'all' | 'admin' | 'student')}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Filter role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="admin">Admins</SelectItem>
              <SelectItem value="student">Students</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">All Users ({filtered.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Courses</TableHead>
                    <TableHead>Device Restriction</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                        No users match your filters.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((user) => (
                      <TableRow
                        key={user.uid}
                        onClick={() => router.push(`/users/${user.uid}`)}
                        className="cursor-pointer"
                      >
                        <TableCell className="font-medium">
                          {user.displayName || 'Unnamed'}
                        </TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                            {user.role}
                          </Badge>
                        </TableCell>
                        <TableCell>{user.assignedCourseIds?.length || 0}</TableCell>
                        <TableCell>
                          <div
                            className="flex items-center gap-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Button
                              size="xs"
                              onClick={() =>
                                handleToggleDeviceRestriction(
                                  user.uid,
                                  !user.deviceRestriction?.enabled
                                )
                              }
                              disabled={updatingDeviceUserId === user.uid}
                              className={
                                user.deviceRestriction?.enabled
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                  : 'bg-red-600 text-white hover:bg-red-700'
                              }
                            >
                              {updatingDeviceUserId === user.uid && (
                                <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
                              )}
                              {user.deviceRestriction?.enabled ? 'Active' : 'Disabled'}
                            </Button>
                            {user.deviceRestriction?.enabled &&
                              user.deviceRestriction?.registeredDeviceId && (
                                <Button
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={() => handleResetDevice(user.uid)}
                                  disabled={updatingDeviceUserId === user.uid}
                                  title="Reset registered device"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                </Button>
                              )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div
                            className="flex justify-end gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => router.push(`/users/${user.uid}`)}
                              title="View"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => router.push(`/users/${user.uid}/edit`)}
                              title="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteTarget(user)}
                              title="Delete"
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete User</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {deleteTarget?.email}?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  );
}
