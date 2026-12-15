'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import { onIdTokenChanged } from 'firebase/auth';
import { auth } from '@/firebase/config';
import { logOut, emergencyLogOut } from '@/services/authService';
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
  const [loading, setLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [assignedCourseIds, setAssignedCourseIds] = useState<string[]>([]);
  const [customClaims, setCustomClaims] = useState<Record<string, unknown> | null>(null);

  const setUserAfterLogin = useCallback((user: User) => {
    setCurrentUser(user);
    setIsAdmin(user.role === 'admin');
    setAssignedCourseIds(user.assignedCourseIds || []);
  }, []);

  useEffect(() => {
    const unsubscribeToken = onIdTokenChanged(auth, async (firebaseUser) => {
      if (firebaseUser && currentUser) {
        try {
          const tokenResult = await firebaseUser.getIdTokenResult();
          setCustomClaims(tokenResult.claims as Record<string, unknown>);

          if (tokenResult.claims.role === 'admin') {
            setIsAdmin(true);
          }

          if (tokenResult.claims.assignedCourseIds) {
            setAssignedCourseIds(tokenResult.claims.assignedCourseIds as string[]);
          }
        } catch (error) {
          console.error('Error getting token claims:', error);
        }
      } else if (!firebaseUser) {
        setCustomClaims(null);
      }
    });

    return () => {
      unsubscribeToken();
    };
  }, [currentUser]);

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
  }, [currentUser?.uid]);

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
  }, [currentUser?.uid, emergencyLogout]);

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
