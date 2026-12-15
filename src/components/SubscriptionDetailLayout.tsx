'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Calendar,
  User as UserIcon,
  RefreshCw,
  Clock,
  XCircle,
  Bell,
} from 'lucide-react';
import type { Subscription } from '@/types/subscription';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

interface UserInfo {
  displayName?: string | null;
  email?: string | null;
  uid?: string;
  id?: string;
}

interface SubscriptionDetailLayoutProps {
  subscription: Subscription;
  user: UserInfo | null;
  isActive: boolean;
  isCancelled: boolean;
  isExpired: boolean;
  daysRemaining: number;
  startDate: Date;
  endDate: Date;
  onRenew: () => void;
  onExtend: (days?: number) => void;
  onCancel: () => void;
  onSendReminder: () => void;
  sentNotification: boolean;
}

export const SubscriptionDetailLayout: React.FC<SubscriptionDetailLayoutProps> = ({
  subscription,
  user,
  isActive,
  isCancelled,
  isExpired,
  daysRemaining,
  startDate,
  endDate,
  onRenew,
  onExtend,
  onCancel,
  onSendReminder,
  sentNotification,
}) => {
  const [nowMs] = useState(() => Date.now());
  const totalMs = Math.max(1, endDate.getTime() - startDate.getTime());
  const elapsedMs = Math.min(totalMs, Math.max(0, nowMs - startDate.getTime()));
  const elapsedPct = Math.round((elapsedMs / totalMs) * 100);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-lg">{subscription.planName}</CardTitle>
            <p className="text-xs text-muted-foreground">Subscription ID: {subscription.id}</p>
          </div>
          <Badge
            variant="outline"
            className={
              isActive
                ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                : isExpired
                  ? 'border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-400'
                  : 'border-muted-foreground/30 bg-muted text-muted-foreground'
            }
          >
            {isActive ? (
              <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
            ) : isCancelled ? (
              <XCircle className="mr-1 h-3.5 w-3.5" />
            ) : (
              <AlertTriangle className="mr-1 h-3.5 w-3.5" />
            )}
            {subscription.status.toUpperCase()}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
            <div>
              <span className="text-xs text-muted-foreground">Student</span>
              <p className="flex items-center gap-1.5 font-medium">
                <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
                {user?.displayName || user?.email || subscription.userId}
              </p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Period</span>
              <p className="flex items-center gap-1.5 font-medium">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                {startDate.toLocaleDateString()} – {endDate.toLocaleDateString()}
              </p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Time Remaining</span>
              <p className="flex items-center gap-1.5 font-medium">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                {isActive ? `${Math.max(0, daysRemaining)} days` : 'Ended'}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Elapsed</span>
              <span>{elapsedPct}%</span>
            </div>
            <Progress value={elapsedPct} className="h-2" />
          </div>

          <div className="flex flex-wrap gap-2 border-t pt-4">
            <Button size="sm" onClick={onRenew}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Renew
            </Button>
            <Button size="sm" variant="outline" onClick={() => onExtend(30)}>
              Extend +30 Days
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={onSendReminder}
              disabled={sentNotification}
            >
              <Bell className="mr-1.5 h-3.5 w-3.5" />
              {sentNotification ? 'Reminder Sent' : 'Send Reminder'}
            </Button>
            {isActive && (
              <Button size="sm" variant="destructive" onClick={onCancel}>
                <XCircle className="mr-1.5 h-3.5 w-3.5" />
                Cancel Subscription
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SubscriptionDetailLayout;
