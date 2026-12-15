'use client';

import React, { useState, useEffect } from 'react';
import { Bell, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import {
  getCourseNotificationStats,
  getNotificationTrackingRecords,
  checkUserNotificationStatus,
  type NotificationTrackingRecord,
} from '@/services/courseAssignmentNotificationService';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface NotificationStatusIndicatorProps {
  courseId?: string;
  userId?: string;
  variant?: 'compact' | 'detailed';
  showDialog?: boolean;
}

export const NotificationStatusIndicator: React.FC<NotificationStatusIndicatorProps> = ({
  courseId,
  userId,
  variant = 'compact',
  showDialog = false,
}) => {
  const [loading, setLoading] = useState(true);
  const [userStatus, setUserStatus] = useState<{ hasReceived: boolean; status?: string } | null>(
    null
  );
  const [stats, setStats] = useState<{
    totalNotificationsSent: number;
    totalUsersNotified: number;
  } | null>(null);
  const [records, setRecords] = useState<NotificationTrackingRecord[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        if (courseId && userId) {
          const status = await checkUserNotificationStatus(userId, courseId);
          if (active) setUserStatus(status);
        } else if (courseId) {
          const [s, r] = await Promise.all([
            getCourseNotificationStats(courseId),
            getNotificationTrackingRecords(courseId, 20),
          ]);
          if (active) {
            setStats(s);
            setRecords(r);
          }
        }
      } catch (err) {
        console.error('Error loading notification status:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [courseId, userId]);

  if (loading) {
    return (
      <Badge variant="outline" className="text-[10px]">
        Checking...
      </Badge>
    );
  }

  if (courseId && userId) {
    const sent = Boolean(userStatus?.hasReceived);
    return (
      <Badge
        variant="outline"
        className={
          sent
            ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
            : 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400'
        }
      >
        {sent ? (
          <CheckCircle2 className="mr-1 h-3 w-3" />
        ) : (
          <AlertTriangle className="mr-1 h-3 w-3" />
        )}
        {sent ? 'Notified' : 'Pending'}
      </Badge>
    );
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-7 gap-1.5 text-xs"
        onClick={() => showDialog && setDialogOpen(true)}
      >
        <Bell className="h-3 w-3" />
        {variant === 'detailed'
          ? `Sent: ${stats?.totalNotificationsSent ?? 0} · Users: ${stats?.totalUsersNotified ?? 0}`
          : `${stats?.totalNotificationsSent ?? 0} sent`}
      </Button>

      {showDialog && (
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Course Notification Tracking</DialogTitle>
            </DialogHeader>
            {records.length === 0 ? (
              <p className="text-sm text-muted-foreground">No notification records found.</p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto text-xs">
                {records.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between rounded border px-3 py-2"
                  >
                    <span className="font-mono">{rec.courseId}</span>
                    <Badge variant="outline">
                      {rec.summary.failed === 0 ? (
                        <CheckCircle2 className="mr-1 h-3 w-3 text-emerald-600" />
                      ) : (
                        <XCircle className="mr-1 h-3 w-3 text-destructive" />
                      )}
                      {rec.summary.successful}/{rec.summary.totalUsers} sent
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};

export default NotificationStatusIndicator;
