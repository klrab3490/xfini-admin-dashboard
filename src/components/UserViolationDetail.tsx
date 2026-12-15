'use client';

import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Ban,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  User as UserIcon,
  Mail,
  Clock,
} from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import type { ScreenshotViolation } from '@/types/violations';
import { getUserViolations } from '@/services/violationService';
import { getUserById, type UserDetails } from '@/services/userService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';

interface UserViolationDetailProps {
  userId: string;
  onBack: () => void;
  onReset: (userId: string) => void;
}

export const UserViolationDetail: React.FC<UserViolationDetailProps> = ({
  userId,
  onBack,
  onReset,
}) => {
  const [violation, setViolation] = useState<ScreenshotViolation | null>(null);
  const [user, setUser] = useState<UserDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        const [violationData, userData] = await Promise.all([
          getUserViolations(userId),
          getUserById(userId),
        ]);
        if (!active) return;
        setViolation(violationData);
        setUser(userData);
      } catch (err) {
        console.error('Error fetching violation details:', err);
        if (active) setError('Failed to load violation details');
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchData();
    return () => {
      active = false;
    };
  }, [userId]);

  const formatDate = (date?: Date | Timestamp) => {
    if (!date) return 'Never';
    const d = date instanceof Timestamp ? date.toDate() : date;
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  };

  const getStatusBadge = () => {
    if (violation?.violations.isBlocked) {
      return (
        <Badge
          variant="outline"
          className="border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-400"
        >
          <Ban className="mr-1 h-3.5 w-3.5" />
          BLOCKED
        </Badge>
      );
    }
    if ((violation?.violations.count ?? 0) > 0) {
      return (
        <Badge
          variant="outline"
          className="border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400"
        >
          <AlertTriangle className="mr-1 h-3.5 w-3.5" />
          WARNING
        </Badge>
      );
    }
    return (
      <Badge
        variant="outline"
        className="border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
      >
        <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
        CLEAN
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Violations
        </Button>

        {(violation?.violations.count ?? 0) > 0 && (
          <Button size="sm" onClick={() => onReset(userId)}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset Violations
          </Button>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserIcon className="h-4 w-4" />
              Student Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <span className="text-xs text-muted-foreground">Name</span>
              <p className="font-medium">{user?.displayName || violation?.userName || 'Unknown'}</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Email</span>
              <p className="flex items-center gap-1.5 font-medium">
                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                {user?.email || violation?.userEmail || 'Unknown'}
              </p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">User ID</span>
              <p className="font-mono text-xs">{userId}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-base">
              <span>Violation Status</span>
              {getStatusBadge()}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-xs text-muted-foreground">Violation Count</span>
                <p className="text-xl font-bold">{violation?.violations.count ?? 0}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Blocked At</span>
                <p className="font-medium">{formatDate(violation?.violations.blockedAt)}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">First Warning</span>
                <p className="font-medium">{formatDate(violation?.violations.firstWarning)}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Last Reset</span>
                <p className="font-medium">{formatDate(violation?.violations.lastReset)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4" />
            Reset History ({violation?.violations.resetHistory?.length ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {violation?.violations.resetHistory && violation.violations.resetHistory.length > 0 ? (
            <div className="space-y-3">
              {violation.violations.resetHistory.map((entry, idx) => (
                <div key={idx} className="space-y-1 text-sm">
                  {idx > 0 && <Separator className="mb-3" />}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      Reset by {entry.resetByEmail || entry.resetBy}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(entry.resetAt)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Reason: {entry.reason}
                    {entry.notes ? ` — ${entry.notes}` : ''}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No violation resets recorded.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UserViolationDetail;
