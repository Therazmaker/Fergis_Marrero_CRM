'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { User, Session } from '@supabase/supabase-js';
import { UserRole } from '@/types/database';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  role: UserRole;
  isAdmin: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  role: 'recepcion',
  isAdmin: false,
  isLoading: true,
  signIn: async () => ({ error: null }),
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

const VALID_ROLES: UserRole[] = ['admin', 'recepcion', 'terapeuta'];

/**
 * CRM personal de Fergis Marrero: por defecto toda cuenta autenticada tiene rol 'admin'
 * para acceder a Caja/Contabilidad y configuración completa, salvo que se asigne otro rol explícito.
 */
function resolveRole(user: User | null): UserRole {
  if (!user) return 'admin';
  const r = user?.app_metadata?.role as UserRole | undefined;
  return r && VALID_ROLES.includes(r) ? r : 'admin';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const role = resolveRole(user);

  useEffect(() => {
    if (isSupabaseConfigured()) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        setSession(session);
        setUser(session?.user ?? null);
        setIsLoading(false);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setIsLoading(false);
      });

      return () => subscription.unsubscribe();
    } else {
      // Modo local sin Supabase: sesión simulada con rol admin
      const savedUser = typeof window !== 'undefined' ? localStorage.getItem('fergis_auth_user') : null;
      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch {
          // ignore
        }
      }
      setIsLoading(false);
    }
  }, []);

  const signIn = async (email: string, password: string): Promise<{ error: string | null }> => {
    if (!isSupabaseConfigured()) {
      const mockUser = {
        id: 'usr-admin',
        email,
        app_metadata: { role: 'admin' },
        user_metadata: { full_name: 'Fergis Marrero' },
      } as unknown as User;
      setUser(mockUser);
      localStorage.setItem('fergis_auth_user', JSON.stringify(mockUser));
      return { error: null };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      setUser(data.user);
      setSession(data.session);
      return { error: null };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error desconocido al iniciar sesión';
      return { error: message };
    }
  };

  const signOut = async () => {
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSession(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('fergis_auth_user');
      localStorage.removeItem('fergis_user_role');
    }
  };

  const isAdmin = role === 'admin';

  return (
    <AuthContext.Provider
      value={{ user, session, role, isAdmin, isLoading, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}
