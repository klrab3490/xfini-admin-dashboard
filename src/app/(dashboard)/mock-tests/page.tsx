'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Plus, RefreshCw, FileQuestion, BarChart3, History, Flag, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { getTests } from '@/services/mockTestService';
import type { MockTest } from '@/types/mockTest';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Button } from '@/components/ui/button';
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
import { Skeleton } from '@/components/ui/skeleton';

export default function MockTestDashboardPage() {
  const [tests, setTests] = useState<MockTest[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTests = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getTests({ pageSize: 50 });
      setTests(res.tests);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load mock tests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadTests());
  }, [loadTests]);

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Mock Tests</h1>
            <p className="text-sm text-muted-foreground">
              Manage mock tests, question bank, attempts, and analytics.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={loadTests} disabled={loading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/mock-tests/questions" />}
            >
              <FileQuestion className="mr-2 h-4 w-4" />
              Question Bank
            </Button>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/mock-tests/attempts" />}
            >
              <History className="mr-2 h-4 w-4" />
              Attempts
            </Button>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/mock-tests/analytics" />}
            >
              <BarChart3 className="mr-2 h-4 w-4" />
              Analytics
            </Button>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/mock-tests/reports" />}
            >
              <Flag className="mr-2 h-4 w-4" />
              Reports
            </Button>
            <Button size="sm" nativeButton={false} render={<Link href="/mock-tests/tests/new" />}>
              <Plus className="mr-2 h-4 w-4" />
              New Test
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">All Mock Tests ({tests.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Tag</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Attempts</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                        No mock tests found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    tests.map((test) => (
                      <TableRow key={test.id}>
                        <TableCell className="font-medium">{test.title}</TableCell>
                        <TableCell>{test.tag || '—'}</TableCell>
                        <TableCell>{test.durationMinutes} min</TableCell>
                        <TableCell>
                          <Badge variant={test.status === 'published' ? 'default' : 'secondary'}>
                            {test.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{test.stats?.attempts ?? 0}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            nativeButton={false}
                            render={<Link href={`/mock-tests/tests/${test.id}`} />}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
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
    </ProtectedRoute>
  );
}
