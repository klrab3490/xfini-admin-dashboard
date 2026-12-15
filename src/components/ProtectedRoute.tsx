'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, Lock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { hasAccessToCourse } from '@/services/courseService';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: 'admin' | 'student';
  checkCourseAccess?: boolean;
}

export function ProtectedRoute({
  children,
  requiredRole = 'admin',
  checkCourseAccess = false,
}: ProtectedRouteProps) {
  const { currentUser, loading, isAdmin, customClaims, logout } = useAuth();
  const router = useRouter();
  const params = useParams<{ id?: string; courseId?: string }>();
  const [accessChecking, setAccessChecking] = useState(false);
  const [hasAccess, setHasAccess] = useState(true);

  const courseId = params?.id || params?.courseId;
  const resolvedRole = (customClaims?.role as string | undefined) || currentUser?.role;
  const isAuthorizedAdmin = Boolean(currentUser && (isAdmin || resolvedRole === 'admin'));

  useEffect(() => {
    if (loading) return;
    if (!currentUser) {
      router.replace('/login');
      return;
    }
    if (!isAuthorizedAdmin) {
      void logout().finally(() => {
        router.replace('/login');
      });
    }
  }, [loading, currentUser, isAuthorizedAdmin, logout, router]);

  useEffect(() => {
    const checkAccess = async () => {
      if (!currentUser || !checkCourseAccess || !courseId) return;

      if (customClaims && customClaims.assignedCourseIds) {
        const assignedCourses = customClaims.assignedCourseIds as string[];
        if (assignedCourses.includes(courseId)) {
          setHasAccess(true);
          return;
        }
      }

      try {
        setAccessChecking(true);
        const access = await hasAccessToCourse(currentUser.uid, courseId);
        setHasAccess(access);
      } catch (error) {
        console.error('Error checking course access:', error);
        setHasAccess(false);
      } finally {
        setAccessChecking(false);
      }
    };

    checkAccess();
  }, [currentUser, checkCourseAccess, courseId, customClaims]);

  if (loading || accessChecking || !currentUser || !isAuthorizedAdmin) {
    return (
      <div className="flex h-[80vh] w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (requiredRole) {
    const role = (customClaims?.role as string | undefined) || currentUser.role;
    if (role !== 'admin' && role !== requiredRole) {
      return (
        <div className="mx-auto max-w-lg p-6">
          <Alert variant="destructive">
            <Lock className="h-4 w-4" />
            <AlertTitle>Access Denied</AlertTitle>
            <AlertDescription>
              You do not have permission to access this page. This page requires {requiredRole}{' '}
              privileges.
            </AlertDescription>
          </Alert>
          <Button className="mt-4" nativeButton={false} render={<Link href="/dashboard" />}>
            Go to Dashboard
          </Button>
        </div>
      );
    }
  }

  if (checkCourseAccess && !hasAccess && !isAdmin) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <Alert variant="destructive">
          <Lock className="h-4 w-4" />
          <AlertTitle>Course Access Denied</AlertTitle>
          <AlertDescription>
            You do not have access to this course. Please contact an administrator.
          </AlertDescription>
        </Alert>
        <Button className="mt-4" nativeButton={false} render={<Link href="/courses" />}>
          Back to Courses
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}
