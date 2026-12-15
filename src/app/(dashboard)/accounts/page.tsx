'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, RefreshCw, Eye } from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchAllStudents,
  getProfileStatus,
  formatDate,
  getDaysUntilExam,
} from '@/services/studentService';
import type { StudentAccount } from '@/types/student';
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
import { Skeleton } from '@/components/ui/skeleton';

export default function AccountsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<StudentAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadStudents = useCallback(async () => {
    try {
      setLoading(true);
      const list = await fetchAllStudents();
      setStudents(list);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load student accounts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadStudents());
  }, [loadStudents]);

  const filtered = students.filter((s) => {
    const q = search.toLowerCase();
    return (
      !q ||
      (s.displayName || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q) ||
      (s.mobile || '').toLowerCase().includes(q)
    );
  });

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Student Accounts</h1>
            <p className="text-sm text-muted-foreground">
              View student profiles, exam dates, and assigned courses.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={loadStudents} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search students by name, email, or mobile..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Students ({filtered.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Profile</TableHead>
                    <TableHead>Subscription</TableHead>
                    <TableHead>Exam Date</TableHead>
                    <TableHead>Courses</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                        No students found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((s) => {
                      const status = getProfileStatus(s);
                      const days = getDaysUntilExam(s.examDate);
                      return (
                        <TableRow key={s.uid}>
                          <TableCell>
                            <div className="font-medium">{s.displayName || 'Unnamed'}</div>
                            <div className="text-xs text-muted-foreground">{s.email}</div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                status === 'complete'
                                  ? 'default'
                                  : status === 'incomplete'
                                    ? 'secondary'
                                    : 'outline'
                              }
                            >
                              {status}
                            </Badge>
                          </TableCell>
                          <TableCell>{s.subscriptionPeriod || '—'}</TableCell>
                          <TableCell>
                            <div>{formatDate(s.examDate)}</div>
                            {days !== null && (
                              <div className="text-xs text-muted-foreground">
                                {days >= 0 ? `${days}d left` : 'Passed'}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>{s.assignedCourseIds?.length || 0}</TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => router.push(`/users/${s.uid}`)}
                              title="View user"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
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
