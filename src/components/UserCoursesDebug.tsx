'use client';

import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { getUserById } from '@/services/userService';
import { getCourseById, type Course } from '@/services/courseService';
import { NotificationStatusIndicator } from './NotificationStatusIndicator';

interface UserCoursesDebugProps {
  userId: string;
  refreshKey?: number;
}

export const UserCoursesDebug: React.FC<UserCoursesDebugProps> = ({ userId, refreshKey = 0 }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);

  useEffect(() => {
    let active = true;
    const fetchUserAndCourses = async () => {
      try {
        setLoading(true);
        setError(null);
        const user = await getUserById(userId);
        if (!user) {
          if (active) setError('User not found');
          return;
        }
        const courseIds = user.assignedCourseIds || [];
        const coursesData = await Promise.all(courseIds.map((id) => getCourseById(id)));
        const valid = coursesData
          .filter((c): c is Course => c !== null)
          .sort((a, b) => a.title.localeCompare(b.title));
        if (active) setCourses(valid);
      } catch (err) {
        console.error('Error loading courses:', err);
        if (active) setError('Failed to load courses');
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchUserAndCourses();
    return () => {
      active = false;
    };
  }, [userId, refreshKey]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading assigned courses...
      </div>
    );
  }

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (courses.length === 0) {
    return <p className="text-sm text-muted-foreground">No courses assigned to this user.</p>;
  }

  return (
    <div className="space-y-2">
      {courses.map((course) => (
        <div
          key={course.id}
          className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
        >
          <span className="font-medium">{course.title}</span>
          <NotificationStatusIndicator courseId={course.id} userId={userId} />
        </div>
      ))}
    </div>
  );
};

export default UserCoursesDebug;
