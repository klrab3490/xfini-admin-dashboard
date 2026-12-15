'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { ShieldAlert, RefreshCw, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { getAllViolations, resetUserViolations } from '@/services/violationService';
import type { ViolationSummary } from '@/types/violations';
import { useAuth } from '@/context/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';

export default function PiracyTrackingPage() {
  const { currentUser } = useAuth();
  const [violations, setViolations] = useState<ViolationSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAllViolations();
      setViolations(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load screenshot violations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const handleReset = async (v: ViolationSummary) => {
    if (!currentUser) return;
    try {
      await resetUserViolations(
        v.userId,
        { reason: 'admin_discretion', notes: 'Reset from Admin UI' },
        currentUser.uid
      );
      toast.success(`Reset violations for ${v.userEmail}`);
      load();
    } catch (err) {
      console.error(err);
      toast.error('Failed to reset violations');
    }
  };

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Piracy & Violations</h1>
            <p className="text-sm text-muted-foreground">
              Monitor screenshot violations and reset blocked student accounts.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="h-4 w-4" />
              Violation Records ({violations.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-40 w-full" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Count</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {violations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                        No violations recorded.
                      </TableCell>
                    </TableRow>
                  ) : (
                    violations.map((v, index) => (
                      <TableRow key={`${v.userId}-${index}`}>
                        <TableCell>
                          <div className="font-medium">{v.userName || v.userEmail}</div>
                          <div className="text-xs text-muted-foreground">{v.userEmail}</div>
                        </TableCell>
                        <TableCell>{v.count}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              v.status === 'BLOCKED'
                                ? 'border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-400'
                                : v.status === 'WARNING'
                                  ? 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400'
                                  : 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            }
                          >
                            {v.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleReset(v)}
                            disabled={v.count === 0}
                          >
                            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                            Reset
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
