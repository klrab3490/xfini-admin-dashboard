'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import { onIdTokenChanged } from 'firebase/auth';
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

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [assignedCourseIds, setAssignedCourseIds] = useState<string[]>([]);
  const [customClaims, setCustomClaims] = useState<Record<string, unknown> | null>(null);

  const setUserAfterLogin = useCallback((user: User) => {
    setCurrentUser(user);
    setIsAdmin(user.role === 'admin');
    setAssignedCourseIds(user.assignedCourseIds || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const unsubscribeToken = onIdTokenChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          const [tokenResult, mappedUser] = await Promise.all([
            firebaseUser.getIdTokenResult(),
            mapFirebaseUser(firebaseUser),
          ]);

          if (!isMounted) return;

          const claims = tokenResult.claims as Record<string, unknown>;
          setCustomClaims(claims);

          if (mappedUser) {
            setCurrentUser(mappedUser);
            setIsAdmin(mappedUser.role === 'admin' || claims.role === 'admin');
            setAssignedCourseIds(
              (claims.assignedCourseIds as string[] | undefined) ??
                mappedUser.assignedCourseIds ??
                []
            );
          } else {
            setCurrentUser(null);
            setIsAdmin(false);
            setAssignedCourseIds([]);
          }
        } else if (isMounted) {
          setCurrentUser(null);
          setIsAdmin(false);
          setAssignedCourseIds([]);
          setCustomClaims(null);
        }
      } catch (error) {
        console.error('Error syncing auth session:', error);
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
  }, []);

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
        setUserAfterLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
