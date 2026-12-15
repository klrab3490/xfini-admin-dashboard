'use client';

import React from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';

export default function SettingsPage() {
  const { emergencyLogout } = useAuth();

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Application preferences and session controls.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Session & Security</CardTitle>
            <CardDescription>
              Use emergency logout if you need to force-clear local Firebase auth & FCM tokens.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="destructive" onClick={emergencyLogout}>
              Emergency Logout
            </Button>
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
