'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getTest, updateTestDraft } from '@/services/mockTestService';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function EditMockTestPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const testId = params.id;

  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tag, setTag] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [passMarkPercent, setPassMarkPercent] = useState(50);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getTest(testId)
      .then((t) => {
        if (!t) {
          toast.error('Test not found');
          router.replace('/mock-tests');
          return;
        }
        setTitle(t.title);
        setDescription(t.description || '');
        setTag(t.tag || '');
        setDurationMinutes(t.durationMinutes);
        setPassMarkPercent(t.passMarkPercent);
      })
      .finally(() => setLoading(false));
  }, [testId, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await updateTestDraft(testId, {
        title: title.trim(),
        description: description.trim(),
        tag: tag.trim(),
        durationMinutes,
        passMarkPercent,
      });
      toast.success('Test updated');
      router.push(`/mock-tests/tests/${testId}`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update test');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            nativeButton={false}
            render={<Link href={`/mock-tests/tests/${testId}`} />}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">Edit Mock Test</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Test Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tag">Tag</Label>
                  <Input id="tag" value={tag} onChange={(e) => setTag(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="desc">Description</Label>
                  <Textarea
                    id="desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="dur">Duration (minutes)</Label>
                    <Input
                      id="dur"
                      type="number"
                      min={1}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pass">Pass Mark (%)</Label>
                    <Input
                      id="pass"
                      type="number"
                      min={0}
                      max={100}
                      value={passMarkPercent}
                      onChange={(e) => setPassMarkPercent(Number(e.target.value))}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={`/mock-tests/tests/${testId}`} />}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
