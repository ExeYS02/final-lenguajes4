import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './useAuth';
import {
  fetchPerfilByUserId,
  logoutSession,
} from '../services/authService';
import { supabase } from '../services/supabaseClient';

const RECOVERY_STORAGE_KEY = 'hm_recovery_flow';

function readRecoveryFlag() {
  try {
    return sessionStorage.getItem(RECOVERY_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeRecoveryFlag(active) {
  try {
    if (active) {
      sessionStorage.setItem(RECOVERY_STORAGE_KEY, '1');
    } else {
      sessionStorage.removeItem(RECOVERY_STORAGE_KEY);
    }
  } catch {
    // Ignorar errores de almacenamiento privado
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [loadedUserId, setLoadedUserId] = useState(null);
  const [isRecoveryFlow, setIsRecoveryFlowState] = useState(readRecoveryFlag);

  const setIsRecoveryFlow = useCallback((active) => {
    const normalized = Boolean(active);
    setIsRecoveryFlowState(normalized);
    writeRecoveryFlag(normalized);
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data?.session ?? null);
        setSessionLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setSession(null);
        setSessionLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryFlow(true);
      }
      if (event === 'SIGNED_OUT') {
        setPerfil(null);
        setLoadedUserId(null);
      }
      setSession(nextSession ?? null);
      setSessionLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [setIsRecoveryFlow]);

  const user = session?.user ?? null;
  const userId = user?.id ?? null;

  useEffect(() => {
    let cancelled = false;

    if (!userId) {
      return undefined;
    }

    if (loadedUserId === userId) {
      return undefined;
    }

    fetchPerfilByUserId(userId)
      .then((nextPerfil) => {
        if (cancelled) return;
        if (nextPerfil && nextPerfil.activo === false) {
          setPerfil(null);
          setLoadedUserId(null);
          logoutSession().catch(() => {});
          return;
        }
        setPerfil(nextPerfil ?? null);
        setLoadedUserId(userId);
      })
      .catch(() => {
        if (cancelled) return;
        setPerfil(null);
        setLoadedUserId(userId);
      });

    return () => {
      cancelled = true;
    };
  }, [userId, loadedUserId]);

  const syncAuthenticatedState = useCallback(
    ({ session: nextSession, perfil: nextPerfil }) => {
      if (nextSession) {
        setSession(nextSession);
      }
      if (nextPerfil) {
        setPerfil(nextPerfil);
        setLoadedUserId(nextPerfil.id || nextSession?.user?.id || null);
      }
    },
    []
  );

  const refreshPerfil = useCallback(async () => {
    if (!userId) return null;
    const nextPerfil = await fetchPerfilByUserId(userId);
    setPerfil(nextPerfil ?? null);
    setLoadedUserId(userId);
    return nextPerfil;
  }, [userId]);

  const signOut = useCallback(async () => {
    setIsRecoveryFlow(false);
    setPerfil(null);
    setLoadedUserId(null);
    setSession(null);
    await logoutSession();
  }, [setIsRecoveryFlow]);

  const isProfilePending = Boolean(userId && loadedUserId !== userId);
  const loading = sessionLoading || isProfilePending;

  const value = useMemo(
    () => ({
      session,
      user,
      perfil: userId ? perfil : null,
      loading,
      isRecoveryFlow,
      setIsRecoveryFlow,
      syncAuthenticatedState,
      refreshPerfil,
      signOut,
    }),
    [
      session,
      user,
      userId,
      perfil,
      loading,
      isRecoveryFlow,
      setIsRecoveryFlow,
      syncAuthenticatedState,
      refreshPerfil,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
