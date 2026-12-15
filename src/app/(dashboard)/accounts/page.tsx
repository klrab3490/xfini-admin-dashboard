'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { RefreshCw, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { fetchAllStudents, fetchStudentDetails, getProfileStatus } from '@/services/studentService';
import { getActiveCourses } from '@/services/courseService';
import type {
  StudentAccount,
  StudentFilters,
  SortOption,
  StudentWithCourses,
} from '@/types/student';
import { toMillis } from '@/utils/dateUtils';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { SearchAndFilterBar } from '@/components/SearchAndFilterBar';
import { StudentCard } from '@/components/StudentCard';
import { StudentDetailsModal } from '@/components/StudentDetailsModal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function AccountsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<StudentAccount[]>([]);
  const [courses, setCourses] = useState<Array<{ id: string; title: string }>>([]);
  const [selectedStudent, setSelectedStudent] = useState<StudentWithCourses | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [filters, setFilters] = useState<StudentFilters>({
    searchQuery: '',
    profileStatus: 'all',
    subscriptionPeriod: '',
    assignedCourse: '',
  });
  const [sortOption, setSortOption] = useState<SortOption>('name-asc');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [studentsList, activeCourses] = await Promise.all([
        fetchAllStudents(),
        getActiveCourses(),
      ]);
      setStudents(studentsList);
      setCourses(activeCourses.map((c) => ({ id: c.id, title: c.title })));
    } catch (err) {
      console.error(err);
      toast.error('Failed to load student accounts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, [loadData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleViewDetails = async (student: StudentAccount) => {
    try {
      const details = await fetchStudentDetails(student.uid);
      setSelectedStudent(details);
      setDetailsOpen(true);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load student details');
    }
  };

  const filteredAndSorted = useMemo(() => {
    let result = [...students];

    if (filters.searchQuery) {
      const q = filters.searchQuery.toLowerCase();
      result = result.filter(
        (s) =>
          (s.displayName || '').toLowerCase().includes(q) ||
          (s.email || '').toLowerCase().includes(q) ||
          (s.mobile && s.mobile.includes(q))
      );
    }

    if (filters.profileStatus !== 'all') {
      result = result.filter((s) => getProfileStatus(s) === filters.profileStatus);
    }

    if (filters.subscriptionPeriod) {
      result = result.filter((s) => s.subscriptionPeriod === filters.subscriptionPeriod);
    }

    if (filters.assignedCourse) {
      result = result.filter((s) => s.assignedCourseIds.includes(filters.assignedCourse));
    }

    result.sort((a, b) => {
      switch (sortOption) {
        case 'name-asc':
          return (a.displayName || '').localeCompare(b.displayName || '');
        case 'name-desc':
          return (b.displayName || '').localeCompare(a.displayName || '');
        case 'joined-newest':
          return toMillis(b.createdAt) - toMillis(a.createdAt);
        case 'joined-oldest':
          return toMillis(a.createdAt) - toMillis(b.createdAt);
        case 'exam-upcoming':
          return toMillis(a.examDate) - toMillis(b.examDate);
        default:
          return 0;
      }
    });

    return result;
  }, [students, filters, sortOption]);

  const stats = useMemo(() => {
    const complete = students.filter((s) => getProfileStatus(s) === 'complete').length;
    const incomplete = students.filter((s) => getProfileStatus(s) === 'incomplete').length;
    const notStarted = students.filter((s) => getProfileStatus(s) === 'not-started').length;
    return { total: students.length, complete, incomplete, notStarted };
  }, [students]);

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Student Accounts</h1>
            <p className="text-sm text-muted-foreground">
              Manage student profiles, course assignments, and exam readiness.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button size="sm" nativeButton={false} render={<Link href="/users/create" />}>
              <UserPlus className="mr-2 h-4 w-4" />
              New Student
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Total Students
              </CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold">{stats.total}</CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">Complete</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {stats.complete}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Incomplete
              </CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {stats.incomplete}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                Not Started
              </CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-red-600 dark:text-red-400">
              {stats.notStarted}
            </CardContent>
          </Card>
        </div>

        <SearchAndFilterBar
          filters={filters}
          onFiltersChange={setFilters}
          sortOption={sortOption}
          onSortChange={setSortOption}
          courses={courses}
        />

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
        ) : filteredAndSorted.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              No student accounts match your filters.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredAndSorted.map((student) => (
              <StudentCard
                key={student.uid}
                student={student}
                onViewDetails={() => void handleViewDetails(student)}
                onEdit={() => router.push(`/users/${student.uid}/edit`)}
                onAssignCourses={() => router.push(`/users/${student.uid}`)}
                onSendMessage={() => router.push(`/chat?user=${student.uid}`)}
              />
            ))}
          </div>
        )}

        <StudentDetailsModal
          student={selectedStudent}
          open={detailsOpen}
          onClose={() => setDetailsOpen(false)}
          onEdit={() => {
            if (selectedStudent) router.push(`/users/${selectedStudent.uid}/edit`);
          }}
          onAssignCourses={() => {
            if (selectedStudent) router.push(`/users/${selectedStudent.uid}`);
          }}
          onSendMessage={() => {
            if (selectedStudent) router.push(`/chat?user=${selectedStudent.uid}`);
          }}
        />
      </div>
    </ProtectedRoute>
  );
}
