'use client';

import React, { useState } from 'react';
import { BellRing, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { manualTriggerSubscriptionNotifications } from '@/services/subscriptionNotificationService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

export const SubscriptionTools: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    success?: boolean;
    message?: string;
    stats?: Record<string, unknown>;
    error?: string;
  } | null>(null);

  const handleManualCheck = async () => {
    setLoading(true);
    setResult(null);
    try {
      const response = await manualTriggerSubscriptionNotifications();
      setResult({
        success: response.success,
        message: response.message,
        stats: response.stats,
      });
    } catch (error) {
      console.error('Error triggering subscription check:', error);
      setResult({
        success: false,
        error: error instanceof Error ? error.message : 'An unknown error occurred',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <BellRing className="h-4 w-4" />
          Subscription Management Tools
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Manually run subscription expiry checks and dispatch pending pre-expiry notifications.
        </p>

        <Button onClick={() => void handleManualCheck()} disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Run Expiry &amp; Notification Check
        </Button>

        {result && (
          <Alert variant={result.success ? 'default' : 'destructive'}>
            {result.success ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            <AlertDescription>
              {result.message || result.error}
              {result.stats && (
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                  {Object.entries(result.stats).map(([k, v]) => (
                    <div key={k} className="rounded border bg-background/60 px-2 py-1">
                      <span className="text-muted-foreground">{k}: </span>
                      <span className="font-semibold">{String(v)}</span>
                    </div>
                  ))}
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
};

export default SubscriptionTools;
