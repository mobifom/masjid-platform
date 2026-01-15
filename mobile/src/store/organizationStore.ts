/**
 * Organization Store
 *
 * Manages the selected organization state for multi-tenant app
 */

import { create } from 'zustand';
import { storage } from '../services/storage';

const STORAGE_KEY = 'selected_organization';

export interface Organization {
  id: number;
  uuid: string;
  slug: string;
  name: string;
  short_name: string;
  description?: string;
  type: 'masjid' | 'islamic-center' | 'community-center' | 'school';
  timezone: string;
  currency: string;
  email?: string;
  phone?: string;
  website?: string;
  address_city?: string;
  address_country?: string;
  latitude?: number;
  longitude?: number;
  branding?: {
    colors?: {
      primary?: string;
      secondary?: string;
      accent?: string;
    };
    logo_url?: string;
  };
  features?: {
    events?: { enabled: boolean };
    prayerTimes?: { enabled: boolean };
    donations?: { enabled: boolean };
    volunteers?: { enabled: boolean };
  };
  masjid_guid?: string;
  app_name?: string;
}

interface OrganizationState {
  organization: Organization | null;
  isLoading: boolean;
  hasSelectedOrg: boolean;

  // Actions
  loadStoredOrganization: () => Promise<void>;
  setOrganization: (org: Organization) => Promise<void>;
  clearOrganization: () => Promise<void>;
}

export const useOrganizationStore = create<OrganizationState>((set, get) => ({
  organization: null,
  isLoading: true,
  hasSelectedOrg: false,

  loadStoredOrganization: async () => {
    try {
      set({ isLoading: true });
      const stored = await storage.getItem(STORAGE_KEY);
      if (stored) {
        const org = JSON.parse(stored);
        set({ organization: org, hasSelectedOrg: true });
      }
    } catch (error) {
      console.error('Error loading stored organization:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  setOrganization: async (org: Organization) => {
    try {
      await storage.setItem(STORAGE_KEY, JSON.stringify(org));
      set({ organization: org, hasSelectedOrg: true });
    } catch (error) {
      console.error('Error saving organization:', error);
      throw error;
    }
  },

  clearOrganization: async () => {
    try {
      await storage.removeItem(STORAGE_KEY);
      set({ organization: null, hasSelectedOrg: false });
    } catch (error) {
      console.error('Error clearing organization:', error);
      throw error;
    }
  },
}));
