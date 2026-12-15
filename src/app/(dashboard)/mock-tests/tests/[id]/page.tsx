'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Pencil, Globe } from 'lucide-react';
import { toast } from 'sonner';
import { getTest, publishTest, unpublishTest } from '@/services/mockTestService';
import type { MockTest } from '@/types/mockTest';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function TestDetailPage() {
  const params = useParams<{ id: string }>();
  const testId = params.id;
  const [test, setTest] = useState<MockTest | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getTest(testId);
      setTest(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load test');
    } finally {
      setLoading(false);
    }
  }, [testId]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const handleTogglePublish = async () => {
    if (!test) return;
    try {
      if (test.status === 'published') {
        await unpublishTest(test.id);
        toast.success('Test unpublished');
      } else {
        await publishTest(test.id);
        toast.success('Test published');
      }
      load();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update publish status');
    }
  };

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              nativeButton={false}
              render={<Link href="/mock-tests" />}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {loading ? 'Loading...' : test?.title || 'Test'}
              </h1>
              <p className="text-sm text-muted-foreground">{test?.description}</p>
            </div>
          </div>

          {test && (
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleTogglePublish}>
                <Globe className="mr-2 h-4 w-4" />
                {test.status === 'published' ? 'Unpublish' : 'Publish'}
              </Button>
              <Button
                size="sm"
                nativeButton={false}
                render={<Link href={`/mock-tests/tests/${test.id}/edit`} />}
              >
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </Button>
            </div>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Test Summary</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-32 w-full" />
            ) : !test ? (
              <p className="text-sm text-muted-foreground">Test not found.</p>
            ) : (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge>{test.status}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Duration</span>
                  <span>{test.durationMinutes} min</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pass Mark</span>
                  <span>{test.passMarkPercent}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sections</span>
                  <span>{test.sections?.length || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Attempts</span>
                  <span>{test.stats?.attempts ?? 0}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
