'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import { onIdTokenChanged, type IdTokenResult, type User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/firebase/config';
import { logOut, emergencyLogOut, mapFirebaseUser } from '@/services/authService';
import { emergencyMarkTokensInactive } from '@/services/fcmService';
import type { User } from '@/services/authService';

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  logout: () => Promise<void>;
  emergencyLogout: () => Promise<void>;
  isAdmin: boolean;
  assignedCourseIds: string[];
  customClaims: Record<string, unknown> | null;
  idToken: string | null;
  tokenExpiresAt: Date | null;
  refreshAuthToken: () => Promise<string | null>;
  setUserAfterLogin: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

const TOKEN_REFRESH_BUFFER_MS = 5 * 60 * 1000;

async function getValidTokenResult(
  firebaseUser: FirebaseUser,
  forceRefresh = false
): Promise<IdTokenResult> {
  const tokenResult = await firebaseUser.getIdTokenResult(forceRefresh);
  const expiresAtMs = Date.parse(tokenResult.expirationTime);

  if (!forceRefresh && (!Number.isFinite(expiresAtMs) || expiresAtMs - Date.now() <= 60_000)) {
    return firebaseUser.getIdTokenResult(true);
  }

  return tokenResult;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [assignedCourseIds, setAssignedCourseIds] = useState<string[]>([]);
  const [customClaims, setCustomClaims] = useState<Record<string, unknown> | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [tokenExpiresAt, setTokenExpiresAt] = useState<Date | null>(null);

  const clearAuthState = useCallback(() => {
    setCurrentUser(null);
    setIsAdmin(false);
    setAssignedCourseIds([]);
    setCustomClaims(null);
    setIdToken(null);
    setTokenExpiresAt(null);
  }, []);

  const setUserAfterLogin = useCallback((user: User) => {
    setCurrentUser(user);
    setIsAdmin(user.role === 'admin');
    setAssignedCourseIds(user.assignedCourseIds || []);
    setLoading(false);
  }, []);

  const refreshAuthToken = useCallback(async (): Promise<string | null> => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) {
      clearAuthState();
      return null;
    }

    try {
      const tokenResult = await getValidTokenResult(firebaseUser, true);
      const claims = tokenResult.claims as Record<string, unknown>;
      const expiresAtMs = Date.parse(tokenResult.expirationTime);

      setIdToken(tokenResult.token);
      setTokenExpiresAt(Number.isFinite(expiresAtMs) ? new Date(expiresAtMs) : null);
      setCustomClaims(claims);

      return tokenResult.token;
    } catch (error) {
      console.error('Failed to refresh auth token:', error);
      await logOut().catch(() => undefined);
      clearAuthState();
      return null;
    }
  }, [clearAuthState]);

  useEffect(() => {
    let isMounted = true;

    const unsubscribeToken = onIdTokenChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          const [tokenResult, mappedUser] = await Promise.all([
            getValidTokenResult(firebaseUser),
            mapFirebaseUser(firebaseUser),
          ]);

          if (!isMounted) return;

          const claims = tokenResult.claims as Record<string, unknown>;
          const expiresAtMs = Date.parse(tokenResult.expirationTime);
          const hasAdminAccess = mappedUser?.role === 'admin' || claims.role === 'admin';

          if (
            !mappedUser ||
            !hasAdminAccess ||
            !Number.isFinite(expiresAtMs) ||
            expiresAtMs <= Date.now()
          ) {
            await logOut().catch(() => undefined);
            if (isMounted) {
              clearAuthState();
            }
            return;
          }

          setIdToken(tokenResult.token);
          setTokenExpiresAt(new Date(expiresAtMs));
          setCustomClaims(claims);
          setCurrentUser(mappedUser);
          setIsAdmin(true);
          setAssignedCourseIds(
            (claims.assignedCourseIds as string[] | undefined) ?? mappedUser.assignedCourseIds ?? []
          );
        } else if (isMounted) {
          clearAuthState();
        }
      } catch (error) {
        console.error('Error syncing auth session:', error);
        await logOut().catch(() => undefined);
        if (isMounted) {
          clearAuthState();
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribeToken();
    };
  }, [clearAuthState]);

  // Proactively refresh the ID token before expiry and when the tab regains focus
  useEffect(() => {
    if (!currentUser || !tokenExpiresAt) return;

    const msUntilRefresh = Math.max(
      10_000,
      tokenExpiresAt.getTime() - Date.now() - TOKEN_REFRESH_BUFFER_MS
    );
    const refreshTimer = window.setTimeout(() => {
      void refreshAuthToken();
    }, msUntilRefresh);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const remainingMs = tokenExpiresAt.getTime() - Date.now();
        if (remainingMs <= TOKEN_REFRESH_BUFFER_MS) {
          void refreshAuthToken();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearTimeout(refreshTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [currentUser, tokenExpiresAt, refreshAuthToken]);

  const emergencyLogout = useCallback(async () => {
    try {
      setLoading(true);
      if (currentUser?.uid) {
        emergencyMarkTokensInactive(currentUser.uid);
      }
      await emergencyLogOut();
      setCurrentUser(null);
      setIsAdmin(false);
      setAssignedCourseIds([]);
      setCustomClaims(null);
      setIdToken(null);
      setTokenExpiresAt(null);
    } catch (error) {
      console.error('Emergency logout error:', error);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  const logout = useCallback(async () => {
    try {
      setLoading(true);
      const timeoutPromise = new Promise<void>((_, reject) => {
        setTimeout(() => {
          reject(new Error('Logout timeout exceeded'));
        }, 5000);
      });

      await Promise.race([logOut(), timeoutPromise]);

      if (currentUser?.uid) {
        emergencyMarkTokensInactive(currentUser.uid);
      }

      setCurrentUser(null);
      setIsAdmin(false);
      setAssignedCourseIds([]);
      setCustomClaims(null);
      setIdToken(null);
      setTokenExpiresAt(null);
      setLoading(false);
    } catch (error) {
      console.error('Logout error:', error);
      await emergencyLogout();
      setLoading(false);
    }
  }, [currentUser, emergencyLogout]);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        logout,
        emergencyLogout,
        isAdmin,
        assignedCourseIds,
        customClaims,
        idToken,
        tokenExpiresAt,
        refreshAuthToken,
        setUserAfterLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
