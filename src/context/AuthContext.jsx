import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  /**
   * Load profile from public.users without assuming exact column names.
   * Login must still succeed even if this table/columns are missing.
   */
  const fetchProfile = async (authUser) => {
    if (!authUser?.id) {
      setProfile(null);
      return null;
    }

    const email = authUser.email || null;

    // Try by id first (when users.id = auth.users.id)
    try {
      const byId = await supabase
        .from("users")
        .select("*")
        .eq("id", authUser.id)
        .maybeSingle();

      if (!byId.error && byId.data) {
        setProfile(byId.data);
        return byId.data;
      }

      // Column auth_user_id may not exist — ignore 400
      if (byId.error && !String(byId.error.message || "").includes("column")) {
        console.warn("PROFILE BY ID:", byId.error.message);
      }
    } catch (error) {
      console.warn("PROFILE BY ID EXCEPTION:", error);
    }

    // Fallback: match by email
    if (email) {
      try {
        const byEmail = await supabase
          .from("users")
          .select("*")
          .eq("email", email)
          .maybeSingle();

        if (!byEmail.error && byEmail.data) {
          setProfile(byEmail.data);
          return byEmail.data;
        }
      } catch (error) {
        console.warn("PROFILE BY EMAIL EXCEPTION:", error);
      }
    }

    // No profile row — still OK for admin login via Supabase Auth only
    setProfile(null);
    return null;
  };

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (!mounted) return;

        setSession(data.session);
        setUser(data.session?.user || null);

        if (data.session?.user) {
          await fetchProfile(data.session.user);
        }
      } catch (error) {
        console.error("AUTH INIT ERROR:", error);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user || null);

      if (nextSession?.user) {
        await fetchProfile(nextSession.user);
      } else {
        setProfile(null);
      }

      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    // Profile is optional — do not fail login if users table is incomplete
    if (data.user) {
      const profileData = await fetchProfile(data.user);
      const role = String(profileData?.role || "").toLowerCase();

      // Only enforce role when a role value actually exists
      if (profileData && role && role !== "admin") {
        await supabase.auth.signOut();
        setSession(null);
        setUser(null);
        setProfile(null);
        throw new Error("Only admin accounts can sign in at this stage.");
      }
    }

    return data;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      loading,
      signIn,
      signOut,
      // Until roles are fully set up, any signed-in Supabase user is treated as admin
      isAdmin: true,
      displayName:
        profile?.full_name ||
        profile?.name ||
        profile?.user_name ||
        user?.email ||
        "Admin",
    }),
    [session, user, profile, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
};

export default AuthContext;
