import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  restoreSession,
  saveSession,
  signInToAccount,
  signOutFromAccount,
} from '../services/accountService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [restoreError, setRestoreError] = useState('');

  useEffect(() => {
    let active = true;
    restoreSession()
      .then((savedSession) => {
        if (active) setSession(savedSession);
      })
      .catch((error) => {
        if (active) setRestoreError(error.message);
      })
      .finally(() => {
        if (active) setIsRestoring(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (role, credentials) => {
    const signedInSession = await signInToAccount(role, credentials);
    setSession(signedInSession);
    return signedInSession;
  }, []);

  const signOut = useCallback(async () => {
    await signOutFromAccount();
    setSession(null);
  }, []);

  const updateUser = useCallback(async (updates) => {
    if (!session) return;
    const updatedSession = { ...session, user: { ...session.user, ...updates } };
    await saveSession(updatedSession);
    setSession(updatedSession);
  }, [session]);

  const value = useMemo(
    () => ({ session, isRestoring, restoreError, signIn, signOut, updateUser }),
    [session, isRestoring, restoreError, signIn, signOut, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider.');
  }
  return context;
}
