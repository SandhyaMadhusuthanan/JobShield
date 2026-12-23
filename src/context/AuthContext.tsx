import React, { createContext, useContext, useEffect, useState } from "react";
import {
  User,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType } from "../firebase";

export type UserRole = "candidate" | "employer" | "college";

export interface UserProfile {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  organization?: string;
  approvalStatus?: "pending" | "approved" | "rejected" | "suspended";
}

interface SessionCheckOutcome {
  ok: boolean;
  isAdmin: boolean;
  needsRoleSelection: boolean;
}

interface AuthContextValue {
  user: User | null;
  userProfile: UserProfile | null;
  role: UserRole;
  isAdmin: boolean;
  needsRoleSelection: boolean;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  signInWithGoogleFirst: () => Promise<SessionCheckOutcome>;
  completeRoleSelection: (selectedRole: UserRole, organization?: string) => Promise<boolean>;
  signOutUser: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function verifySessionWithServer(fbUser: User): Promise<{
  isAdmin: boolean;
  needsRoleSelection: boolean;
  profile: UserProfile | null;
}> {
  const token = await fbUser.getIdToken();
  const res = await fetch("/api/auth/check-session", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error("Unable to verify account session with server.");
  }

  const data = await res.json();
  const profile: UserProfile | null = data.profile
    ? {
        id: data.profile.id || fbUser.uid,
        role: (data.profile.role as UserRole) || "candidate",
        name: data.profile.name || fbUser.displayName || "JobShield User",
        email: data.profile.email || fbUser.email || "",
        organization: data.profile.organization,
        approvalStatus: data.profile.approvalStatus,
      }
    : null;

  return {
    isAdmin: Boolean(data.isAdmin),
    needsRoleSelection: Boolean(data.needsRoleSelection),
    profile,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [needsRoleSelection, setNeedsRoleSelection] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const check = await verifySessionWithServer(firebaseUser);
          setIsAdmin(check.isAdmin);
          if (check.isAdmin) {
            setNeedsRoleSelection(false);
            setUserProfile(
              check.profile || {
                id: firebaseUser.uid,
                role: "candidate",
                name: firebaseUser.displayName || "Account",
                email: firebaseUser.email || "",
              }
            );
          } else if (check.profile) {
            setNeedsRoleSelection(false);
            setUserProfile(check.profile);
          } else {
            setUserProfile(null);
            setNeedsRoleSelection(true);
          }
        } catch (err) {
          console.error("Failed to verify session with server:", err);
          setIsAdmin(false);
          setUserProfile(null);
          setNeedsRoleSelection(true);
        }
      } else {
        setUserProfile(null);
        setIsAdmin(false);
        setNeedsRoleSelection(false);
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogleFirst = async (): Promise<SessionCheckOutcome> => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const cred = await signInWithPopup(auth, provider);
      const fbUser = cred.user;

      const check = await verifySessionWithServer(fbUser);
      setIsAdmin(check.isAdmin);

      if (check.isAdmin) {
        setNeedsRoleSelection(false);
        setUserProfile(
          check.profile || {
            id: fbUser.uid,
            role: "candidate",
            name: fbUser.displayName || "Account",
            email: fbUser.email || "",
          }
        );
        return { ok: true, isAdmin: true, needsRoleSelection: false };
      }

      if (check.profile) {
        setNeedsRoleSelection(false);
        setUserProfile(check.profile);
        return { ok: true, isAdmin: false, needsRoleSelection: false };
      }

      setUserProfile(null);
      setNeedsRoleSelection(true);
      return { ok: true, isAdmin: false, needsRoleSelection: true };
    } catch (err: any) {
      console.error("Sign-in error:", err);
      setAuthError(err?.message || "Sign-in cancelled or failed.");
      return { ok: false, isAdmin: false, needsRoleSelection: false };
    } finally {
      setIsSigningIn(false);
    }
  };

  const completeRoleSelection = async (
    selectedRole: UserRole,
    organization?: string
  ): Promise<boolean> => {
    const fbUser = auth.currentUser;
    if (!fbUser) {
      setAuthError("Please sign in with Google first.");
      return false;
    }

    setIsSigningIn(true);
    setAuthError(null);

    try {
      const userRef = doc(db, "users", fbUser.uid);
      const existingSnap = await getDoc(userRef);

      if (!existingSnap.exists()) {
        const cleanProfile: Record<string, any> = {
          id: fbUser.uid,
          role: selectedRole,
          name: (fbUser.displayName || "JobShield User").slice(0, 120),
          email: (fbUser.email || "").slice(0, 200),
          createdAt: serverTimestamp(),
        };
        if (organization && organization.trim()) {
          cleanProfile.organization = organization.trim().slice(0, 160);
        }
        if (selectedRole === "college") {
          cleanProfile.approvalStatus = "pending";
        }
        try {
          await setDoc(userRef, cleanProfile);
        } catch (writeErr) {
          handleFirestoreError(writeErr, OperationType.CREATE, `users/${fbUser.uid}`);
        }
        setUserProfile({
          id: fbUser.uid,
          role: selectedRole,
          name: cleanProfile.name,
          email: cleanProfile.email,
          organization: cleanProfile.organization,
          approvalStatus: cleanProfile.approvalStatus,
        });
      } else {
        const data = existingSnap.data();
        setUserProfile({
          id: data.id,
          role: (data.role as UserRole) || selectedRole,
          name: data.name || fbUser.displayName || "JobShield User",
          email: data.email || fbUser.email || "",
          organization: data.organization,
          approvalStatus: data.approvalStatus,
        });
      }
      setNeedsRoleSelection(false);
      return true;
    } catch (err: any) {
      console.error("Role setup error:", err);
      setAuthError(err?.message || "Failed to save account role.");
      return false;
    } finally {
      setIsSigningIn(false);
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
    setUserProfile(null);
    setIsAdmin(false);
    setNeedsRoleSelection(false);
  };

  const getIdToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        role: userProfile?.role || "candidate",
        isAdmin,
        needsRoleSelection,
        authReady,
        isSigningIn,
        authError,
        signInWithGoogleFirst,
        completeRoleSelection,
        signOutUser,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
};
