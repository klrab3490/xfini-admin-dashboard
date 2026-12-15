'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import {
  getUserById,
  getUserLoginLogs,
  type UserDetails,
  type LoginLog,
} from '@/services/userService';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function UserDetailPage() {
  const params = useParams<{ id: string }>();
  const userId = params.id;
  const [user, setUser] = useState<UserDetails | null>(null);
  const [logs, setLogs] = useState<LoginLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [u, l] = await Promise.all([
          getUserById(userId),
          getUserLoginLogs(userId).catch(() => []),
        ]);
        setUser(u);
        setLogs(l);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load user details');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userId]);

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              nativeButton={false}
              render={<Link href="/users" />}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {loading ? 'Loading...' : user?.displayName || 'User Details'}
              </h1>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href={`/users/${userId}/edit`} />}
          >
            <Pencil className="mr-2 h-4 w-4" />
            Edit User
          </Button>
        </div>

        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : !user ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              User not found.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">UID</span>
                  <span className="font-mono text-xs">{user.uid}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Role</span>
                  <Badge>{user.role}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Assigned Courses</span>
                  <span>{user.assignedCourseIds?.length || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Device Restriction</span>
                  <Badge variant={user.deviceRestriction?.enabled ? 'default' : 'secondary'}>
                    {user.deviceRestriction?.enabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Login Logs ({logs.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {logs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No login history.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {logs.slice(0, 6).map((log, i) => (
                      <div key={log.id || i} className="rounded border p-2">
                        <p className="font-medium">{log.ipAddress || 'Unknown IP'}</p>
                        <p className="truncate text-muted-foreground">{log.deviceInfo}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
