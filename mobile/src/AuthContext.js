import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import { api, clearSession, loadSession, saveSession } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const session = await loadSession();
        if (session.token) {
          const me = await api.getMe();
          const freshUser = me.user || session.user;
          await saveSession(session.token, freshUser);
          if (mounted) setUser(freshUser);
        }
      } catch {
        await clearSession();
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const finishAuth = async (data) => {
    const token = data.token || data.jwtToken || data.accessToken;
    const nextUser = data.user || data.shop || data.profile;
    await saveSession(token, nextUser);
    setUser(nextUser);
    try {
      await api.registerDevice({
        platform: Platform.OS === "ios" ? "ios" : "android",
        appVersion: "1.0.0",
        deviceModel: "React_Native_Mobile",
      });
    } catch {
      // Device registration is useful for push tokens, but login should not fail if it is unavailable.
    }
    return nextUser;
  };

  const value = useMemo(
    () => ({
      user,
      loading,
      login: async (identifier, password) => finishAuth(await api.login(identifier, password)),
      register: async (values) => finishAuth(await api.register(values)),
      logout: async () => {
        await clearSession();
        setUser(null);
      },
      refreshUser: async () => {
        const me = await api.getMe();
        const freshUser = me.user || me.shop || me.profile;
        const session = await loadSession();
        await saveSession(session.token, freshUser);
        setUser(freshUser);
        return freshUser;
      },
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
