'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { getUserViolations, resetUserViolations } from '@/services/violationService';
import type { ScreenshotViolation, ViolationResetRequest } from '@/types/violations';
import { useAuth } from '@/context/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { ViolationsDashboard } from '@/components/ViolationsDashboard';
import { UserViolationDetail } from '@/components/UserViolationDetail';
import { ResetViolationsDialog } from '@/components/ResetViolationsDialog';

export default function PiracyTrackingPage() {
  const { currentUser } = useAuth();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetTargetUserId, setResetTargetUserId] = useState<string | null>(null);
  const [resetViolation, setResetViolation] = useState<ScreenshotViolation | null>(null);
  const [loadingViolation, setLoadingViolation] = useState(false);

  const handleOpenReset = async (userId: string) => {
    setResetTargetUserId(userId);
    setResetDialogOpen(true);
    setLoadingViolation(true);
    try {
      const data = await getUserViolations(userId);
      setResetViolation(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load user violation details');
    } finally {
      setLoadingViolation(false);
    }
  };

  const handleConfirmReset = async (resetRequest: ViolationResetRequest) => {
    if (!currentUser || !resetTargetUserId) return;
    await resetUserViolations(resetTargetUserId, resetRequest, currentUser.uid);
    toast.success('Violations reset successfully');
  };

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Piracy &amp; Violations</h1>
          <p className="text-sm text-muted-foreground">
            Monitor screenshot violations in real time, inspect user history, and reset blocked
            accounts.
          </p>
        </div>

        {selectedUserId ? (
          <UserViolationDetail
            userId={selectedUserId}
            onBack={() => setSelectedUserId(null)}
            onReset={(uid) => void handleOpenReset(uid)}
          />
        ) : (
          <ViolationsDashboard
            onViewUser={(uid) => setSelectedUserId(uid)}
            onResetUser={(uid) => void handleOpenReset(uid)}
          />
        )}

        <ResetViolationsDialog
          open={resetDialogOpen}
          onClose={() => {
            setResetDialogOpen(false);
            setResetTargetUserId(null);
            setResetViolation(null);
          }}
          onReset={handleConfirmReset}
          violation={resetViolation}
          userEmail={resetViolation?.userEmail}
          loading={loadingViolation}
        />
      </div>
    </ProtectedRoute>
  );
}
