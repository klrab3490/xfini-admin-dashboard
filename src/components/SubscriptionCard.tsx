'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  CreditCard,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  CalendarClock,
} from 'lucide-react';
import type { Timestamp } from 'firebase/firestore';
import { computeEffectiveEndDate } from '@/services/subscriptionService';
import { toDate } from '@/utils/dateUtils';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface SubscriptionCardProps {
  subscription: {
    id: string;
    planName: string;
    startDate: Date | Timestamp;
    endDate: Date | Timestamp;
    examDate?: Date | Timestamp | null;
    price: number;
    status: 'active' | 'expired' | 'cancelled';
    userId?: string;
  };
  userName?: string;
  showManageButton?: boolean;
  onSetExamDate?: (subscriptionId: string, currentExamDate?: Date | null) => void;
}

export const SubscriptionCard: React.FC<SubscriptionCardProps> = ({
  subscription,
  userName,
  showManageButton = true,
  onSetExamDate,
}) => {
  const router = useRouter();
  const [nowMs] = useState(() => Date.now());

  const startDate = toDate(subscription.startDate);
  const endDate = toDate(subscription.endDate);
  const examDate = subscription.examDate ? (toDate(subscription.examDate) ?? null) : null;

  const effectiveEndDate = endDate ? computeEffectiveEndDate(endDate, examDate) : endDate;
  const isExamBeforeEnd = Boolean(effectiveEndDate && endDate && effectiveEndDate < endDate);

  const daysRemaining = effectiveEndDate
    ? Math.ceil((effectiveEndDate.getTime() - nowMs) / (1000 * 60 * 60 * 24))
    : 0;

  const statusBadge =
    subscription.status === 'active'
      ? {
          label: daysRemaining <= 7 && daysRemaining > 0 ? 'Expiring Soon' : 'Active',
          icon: daysRemaining <= 7 && daysRemaining > 0 ? AlertTriangle : CheckCircle2,
          className:
            daysRemaining <= 7 && daysRemaining > 0
              ? 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400'
              : 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
        }
      : subscription.status === 'expired'
        ? {
            label: 'Expired',
            icon: XCircle,
            className: 'border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-400',
          }
        : {
            label: 'Cancelled',
            icon: XCircle,
            className: 'border-muted-foreground/30 bg-muted text-muted-foreground',
          };

  const StatusIcon = statusBadge.icon;

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold">{subscription.planName}</h3>
            {userName && <p className="text-xs text-muted-foreground">{userName}</p>}
          </div>
          <Badge variant="outline" className={statusBadge.className}>
            <StatusIcon className="mr-1 h-3 w-3" />
            {statusBadge.label}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            <span>Start: {startDate ? startDate.toLocaleDateString() : '—'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5" />
            <span>
              End: {effectiveEndDate ? effectiveEndDate.toLocaleDateString() : '—'}
              {isExamBeforeEnd ? ' (Exam)' : ''}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <CreditCard className="h-3.5 w-3.5" />
            <span>Price: ₹{subscription.price ?? 0}</span>
          </div>
          <div>
            {subscription.status === 'active'
              ? `${Math.max(0, daysRemaining)} days remaining`
              : `Status: ${subscription.status}`}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-3">
          {onSetExamDate && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onSetExamDate(subscription.id, examDate)}
            >
              {examDate ? 'Update Exam Date' : 'Set Exam Date'}
            </Button>
          )}
          {showManageButton && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => router.push(`/subscriptions/detail/${subscription.id}`)}
            >
              Manage
              <ChevronRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default SubscriptionCard;
