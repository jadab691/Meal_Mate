import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import { api } from '@/services/api';
import type { Mess } from '@/services/api.types';

interface MessContextValue {
  mess: Mess | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const MessContext = createContext<MessContextValue | null>(null);

export function MessProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [mess, setMess] = useState<Mess | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setMess(null);
      setError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const messes = await api.getMesses();
      const activeMess = messes.find((item) => !item.deleted_at) ?? null;
      setMess(activeMess);
      if (!activeMess) {
        setError('No mess is linked to this account. Please contact support.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load your mess.');
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({ mess, isLoading, error, refresh }),
    [mess, isLoading, error, refresh],
  );

  return <MessContext.Provider value={value}>{children}</MessContext.Provider>;
}

export function useMess() {
  const context = useContext(MessContext);
  if (!context) throw new Error('useMess must be used inside MessProvider.');
  return context;
}
