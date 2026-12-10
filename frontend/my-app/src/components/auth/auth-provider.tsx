"use client";

import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { getFirebaseAuth, getFirebaseConfigError } from "@/lib/firebase-client";

export interface SessionProfile {
  email: string | null;
  displayName: string | null;
}

interface AuthContextValue {
  user: User | null;
  profile: SessionProfile | null;
  loading: boolean;
  configError: string | null;
  signUp: (email: string, password: string, username: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
}

function toProfile(user: User | null): SessionProfile | null {
  if (user === null) return null;
  return { email: user.email, displayName: user.displayName };
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [configError] = useState<string | null>(getFirebaseConfigError);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<SessionProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(
    () => getFirebaseConfigError() === null,
  );

  useEffect(() => {
    if (getFirebaseConfigError() !== null) return;
    const unsubscribe = onAuthStateChanged(getFirebaseAuth(), (next) => {
      setUser(next);
      setProfile(toProfile(next));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  async function signUp(email: string, password: string, username: string): Promise<void> {
    const auth = getFirebaseAuth();
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: username });
    // reload() mutates the same User object in place, so update the display
    // snapshot explicitly — setUser alone would bail out on same reference.
    await auth.currentUser?.reload();
    setUser(auth.currentUser);
    setProfile(toProfile(auth.currentUser));
  }

  async function signIn(email: string, password: string): Promise<void> {
    await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
  }

  async function signOutUser(): Promise<void> {
    await signOut(getFirebaseAuth());
  }

  return (
    <AuthContext.Provider
      value={{ user, profile, loading, configError, signUp, signIn, signOutUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (value === null) throw new Error("useAuth must be used inside AuthProvider.");
  return value;
}
