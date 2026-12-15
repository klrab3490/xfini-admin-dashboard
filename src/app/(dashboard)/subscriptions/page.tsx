'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  CalendarClock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getStudentSubscriptionOverview,
  getExpiringSubscriptions,
  getEffectiveEndDate,
  type StudentSubscriptionOverview,
} from '@/services/subscriptionService';
import type { Subscription } from '@/types/subscription';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

export default function SubscriptionDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<StudentSubscriptionOverview | null>(null);
  const [expiring, setExpiring] = useState<Subscription[]>([]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [ov, exp] = await Promise.all([
        getStudentSubscriptionOverview(),
        getExpiringSubscriptions(7),
      ]);
      setOverview(ov);
      setExpiring(exp);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load subscription overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, [loadData]);

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Subscriptions</h1>
            <p className="text-sm text-muted-foreground">
              Monitor active, expiring, and expired student subscriptions.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button size="sm" nativeButton={false} render={<Link href="/subscriptions/manage" />}>
                Manage All
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Active Students</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{overview?.activeStudents ?? 0}</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Expiring (3d)</CardTitle>
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{overview?.expiringInThreeDays ?? 0}</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Expiring Today</CardTitle>
              <CalendarClock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{overview?.expiringToday ?? 0}</div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Expired Students</CardTitle>
              <XCircle className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">{overview?.expiredStudents ?? 0}</div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Expiring Within 7 Days ({expiring.length})</CardTitle>
            <CardDescription>Subscriptions approaching their effective end date.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-32 w-full" />
            ) : expiring.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No subscriptions expiring in the next 7 days.
              </p>
            ) : (
              <div className="space-y-2">
                {expiring.map((sub) => (
                  <Link
                    key={sub.id}
                    href={`/subscriptions/detail/${sub.id}`}
                    className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/40"
                  >
                    <div>
                      <p className="font-medium">{sub.planName}</p>
                      <p className="text-xs text-muted-foreground">User: {sub.userId}</p>
                    </div>
                    <Badge variant="outline">
                      Ends {getEffectiveEndDate(sub).toLocaleDateString()}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
