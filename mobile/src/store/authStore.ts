/**
 * Auth Store (Zustand)
 */

import { create } from 'zustand';
import { storage } from '../services/storage';
import { api } from '../services/api';
import { STORAGE_KEYS } from '../constants/config';
import type { User, AuthState } from '../types';

interface AuthStore extends AuthState {
  login: (email: string, password: string) => Promise<boolean>;
  register: (data: { email: string; password: string; first_name: string; last_name: string }) => Promise<boolean>;
  logout: () => Promise<void>;
  loadStoredAuth: () => Promise<void>;
  setUser: (user: User | null) => void;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (email: string, password: string) => {
    try {
      console.log('Attempting login with:', email);
      console.log('API URL:', require('../constants/config').API_URL);
      const response = await api.login(email, password);
      console.log('Login response:', response);

      if (response.success) {
        await storage.setItem(STORAGE_KEYS.AUTH_TOKEN, response.access_token);
        await storage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.refresh_token);
        await storage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(response.user));

        set({
          user: response.user,
          token: response.access_token,
          isAuthenticated: true,
        });

        return true;
      }
      return false;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  },

  register: async (data) => {
    try {
      const response = await api.register(data);

      if (response.success) {
        await storage.setItem(STORAGE_KEYS.AUTH_TOKEN, response.access_token);
        await storage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.refresh_token);
        await storage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(response.user));

        set({
          user: response.user,
          token: response.access_token,
          isAuthenticated: true,
        });

        return true;
      }
      return false;
    } catch (error) {
      console.error('Register error:', error);
      return false;
    }
  },

  logout: async () => {
    try {
      await api.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      await storage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      await storage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
      await storage.removeItem(STORAGE_KEYS.USER_DATA);

      set({
        user: null,
        token: null,
        isAuthenticated: false,
      });
    }
  },

  loadStoredAuth: async () => {
    try {
      const token = await storage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      const userData = await storage.getItem(STORAGE_KEYS.USER_DATA);

      if (token && userData) {
        const user = JSON.parse(userData);

        // Verify token is still valid
        try {
          const response = await api.getMe();
          if (response.success) {
            set({
              user: response.user,
              token,
              isAuthenticated: true,
              isLoading: false,
            });
            return;
          }
        } catch {
          // Token invalid, clear storage
          await storage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
          await storage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
          await storage.removeItem(STORAGE_KEYS.USER_DATA);
        }
      }

      set({ isLoading: false });
    } catch (error) {
      console.error('Load auth error:', error);
      set({ isLoading: false });
    }
  },

  setUser: (user) => set({ user }),
}));
