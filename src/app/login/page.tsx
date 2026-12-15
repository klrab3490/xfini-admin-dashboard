'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { signInWithEmail, isAdmin as checkIsAdmin, logOut } from '@/services/authService';
import { useAuth } from '@/context/AuthContext';
import { initializeMessaging, cleanupAllTokensExceptCurrent } from '@/services/fcmService';
import { logUserLogin } from '@/services/userService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { currentUser, isAdmin, loading: authLoading, setUserAfterLogin } = useAuth();

  useEffect(() => {
    if (!authLoading && currentUser && isAdmin) {
      router.replace('/dashboard');
    }
  }, [authLoading, currentUser, isAdmin, router]);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (!email || !password) {
        setError('Please enter both email and password');
        setLoading(false);
        return;
      }

      const user = await signInWithEmail(email, password);

      if (user && (await checkIsAdmin(user.uid))) {
        setUserAfterLogin(user);

        try {
          const deviceInfo = navigator.userAgent;
          await logUserLogin(user.uid, 'browser', deviceInfo);
        } catch (err) {
          console.error('Error logging user login:', err);
        }

        try {
          const token = await initializeMessaging(user.uid);
          if (token && user.uid) {
            cleanupAllTokensExceptCurrent(token, user.uid).catch((err) =>
              console.error('Error cleaning up tokens:', err)
            );
          }
        } catch (err) {
          console.error('Error initializing messaging:', err);
        }

        router.replace('/dashboard');
      } else {
        await logOut();
        setError('Access denied. Only admin users can access this application.');
      }
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'code' in err) {
        const firebaseError = err as { code: string };
        switch (firebaseError.code) {
          case 'auth/user-not-found':
            setError('No user found with this email address');
            break;
          case 'auth/wrong-password':
          case 'auth/invalid-credential':
            setError('Invalid email or password');
            break;
          case 'auth/invalid-email':
            setError('Invalid email format');
            break;
          case 'auth/user-disabled':
            setError('This account has been disabled');
            break;
          case 'auth/too-many-requests':
            setError('Too many failed login attempts. Try again later');
            break;
          default:
            setError('Failed to sign in. Please check your credentials.');
        }
      } else if (err instanceof Error) {
        setError(err.message.replace(/^ADMIN_ONLY:\s*/, ''));
      } else {
        setError('An unexpected error occurred during sign in.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || (currentUser && isAdmin)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">AdminBriffini</CardTitle>
          <CardDescription>Sign in with your administrator credentials to continue</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleEmailLogin} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@example.com"
                  className="pl-9"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(null);
                  }}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="pl-9 pr-9"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(null);
                  }}
                  disabled={loading}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
