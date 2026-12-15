'use client';

import React, { useState } from 'react';
import { AlertTriangle, Loader2, RotateCcw } from 'lucide-react';
import type { ScreenshotViolation, ViolationResetRequest } from '@/types/violations';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface ResetViolationsDialogProps {
  open: boolean;
  onClose: () => void;
  onReset: (resetRequest: ViolationResetRequest) => Promise<void>;
  violation: ScreenshotViolation | null;
  userEmail?: string;
  loading?: boolean;
}

export const ResetViolationsDialog: React.FC<ResetViolationsDialogProps> = ({
  open,
  onClose,
  onReset,
  violation,
  userEmail,
  loading = false,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const canReset = Boolean(violation && violation.violations.count > 0);

  const handleReset = async () => {
    try {
      setResetting(true);
      setError(null);
      await onReset({ reason: 'support_request' });
      onClose();
    } catch (err) {
      console.error('Error resetting violations:', err);
      setError(err instanceof Error ? err.message : 'Failed to reset violations');
    } finally {
      setResetting(false);
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen && !resetting) {
      setError(null);
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-primary" />
            Reset Screenshot Violations
          </DialogTitle>
          <DialogDescription>
            {userEmail ? `Account: ${userEmail}` : 'Restore account access and clear warnings.'}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {canReset ? (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  This user currently has <strong>{violation?.violations.count ?? 0}</strong>{' '}
                  recorded violation(s)
                  {violation?.violations.isBlocked ? ' and is currently blocked' : ''}. Resetting
                  will restore count to 0 and unblock the account.
                </AlertDescription>
              </Alert>
            ) : (
              <p className="text-sm text-muted-foreground">
                This user currently has no active violations to reset.
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={resetting}>
            Cancel
          </Button>
          <Button onClick={handleReset} disabled={!canReset || loading || resetting}>
            {resetting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirm Reset
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ResetViolationsDialog;
