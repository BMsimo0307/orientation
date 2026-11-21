/** Authentication hook with Zustand store. */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { UserProfile, UserResponse } from "@/lib/api";
import { authApi } from "@/lib/api";

interface AuthState {
  user: UserProfile | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; full_name?: string }) => Promise<void>;
  logout: () => void;
  fetchProfile: () => Promise<void>;
  updateProfile: (data: Partial<UserResponse>) => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,
      error: null,

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const res = await authApi.login({ email, password });
          localStorage.setItem("access_token", res.access_token);
          set({ user: res.user, token: res.access_token, isLoading: false });
        } catch (e) {
          set({ error: e instanceof Error ? e.message : "Erreur de connexion", isLoading: false });
          throw e;
        }
      },

      register: async (data) => {
        set({ isLoading: true, error: null });
        try {
          const res = await authApi.register(data);
          // Auto-login after registration
          const loginRes = await authApi.login({ email: data.email, password: data.password });
          localStorage.setItem("access_token", loginRes.access_token);
          set({ user: loginRes.user, token: loginRes.access_token, isLoading: false });
        } catch (e) {
          set({ error: e instanceof Error ? e.message : "Erreur d'inscription", isLoading: false });
          throw e;
        }
      },

      logout: () => {
        localStorage.removeItem("access_token");
        set({ user: null, token: null });
      },

      fetchProfile: async () => {
        const token = localStorage.getItem("access_token");
        if (!token) {
          set({ user: null, token: null });
          return;
        }
        set({ isLoading: true });
        try {
          const user = await authApi.getProfile();
          set({ user, token, isLoading: false });
        } catch {
          localStorage.removeItem("access_token");
          set({ user: null, token: null, isLoading: false });
        }
      },

      updateProfile: async (data) => {
        set({ isLoading: true, error: null });
        try {
          const user = await authApi.updateProfile(data);
          set({ user: { ...get().user, ...user } as UserProfile, isLoading: false });
        } catch (e) {
          set({ error: e instanceof Error ? e.message : "Erreur de mise à jour", isLoading: false });
          throw e;
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ token: state.token, user: state.user }),
    }
  )
);