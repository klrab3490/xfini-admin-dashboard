'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Search, RefreshCw, RotateCcw, Eye } from 'lucide-react';
import type { ViolationSummary } from '@/types/violations';
import {
  getAllViolations,
  getViolationStats,
  listenToViolations,
} from '@/services/violationService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';

interface ViolationsDashboardProps {
  onViewUser: (userId: string) => void;
  onResetUser: (userId: string) => void;
}

export const ViolationsDashboard: React.FC<ViolationsDashboardProps> = ({
  onViewUser,
  onResetUser,
}) => {
  const [violations, setViolations] = useState<ViolationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({
    total: 0,
    warnings: 0,
    blocked: 0,
    recentResets: 0,
  });

  const computeStats = (list: ViolationSummary[]) => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return {
      total: list.length,
      warnings: list.filter((v) => v.status === 'WARNING').length,
      blocked: list.filter((v) => v.status === 'BLOCKED').length,
      recentResets: list.filter((v) => v.lastReset && v.lastReset > sevenDaysAgo).length,
    };
  };

  useEffect(() => {
    let active = true;
    const unsubscribe = listenToViolations(
      (violationsData) => {
        if (!active) return;
        setViolations(violationsData);
        setStats(computeStats(violationsData));
        setLoading(false);
        setRefreshing(false);
      },
      (err) => {
        console.error('Violations listener error:', err);
        if (active) {
          setError('Failed to listen for violations');
          setLoading(false);
        }
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      setError(null);
      const [violationsData, statsData] = await Promise.all([
        getAllViolations(),
        getViolationStats(),
      ]);
      setViolations(violationsData);
      setStats(statsData);
    } catch (err) {
      console.error('Error fetching violations:', err);
      setError('Failed to load violations. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filteredViolations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return violations;
    return violations.filter(
      (v) =>
        (v.userEmail || '').toLowerCase().includes(q) ||
        (v.userName || '').toLowerCase().includes(q) ||
        v.userId.toLowerCase().includes(q)
    );
  }, [violations, searchTerm]);

  const getStatusClassName = (status: ViolationSummary['status']) => {
    if (status === 'BLOCKED') {
      return 'border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-400';
    }
    if (status === 'WARNING') {
      return 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400';
    }
    return 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400';
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Tracked
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{stats.total}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Warnings</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-amber-600 dark:text-amber-400">
            {stats.warnings}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Blocked</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-red-600 dark:text-red-400">
            {stats.blocked}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Resets (7d)</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {stats.recentResets}
          </CardContent>
        </Card>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by student name, email, or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-44 w-full" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Count</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredViolations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                      No violations recorded.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredViolations.map((v, index) => (
                    <TableRow key={`${v.userId}-${index}`}>
                      <TableCell>
                        <div className="font-medium">{v.userName || v.userEmail}</div>
                        <div className="text-xs text-muted-foreground">{v.userEmail}</div>
                      </TableCell>
                      <TableCell>{v.count}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getStatusClassName(v.status)}>
                          {v.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => onViewUser(v.userId)}>
                            <Eye className="mr-1.5 h-3.5 w-3.5" />
                            Details
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onResetUser(v.userId)}
                            disabled={v.count === 0}
                          >
                            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                            Reset
                          </Button>
                        </div>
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
  );
};

export default ViolationsDashboard;
