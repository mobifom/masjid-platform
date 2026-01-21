/**
 * API Service
 *
 * Multi-tenant API client that includes organization context
 */

import axios, { AxiosError, AxiosInstance } from 'axios';
import { storage } from './storage';
import { API_URL, STORAGE_KEYS } from '../constants/config';

const ORG_STORAGE_KEY = 'selected_organization';

class ApiService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: `${API_URL}/api`,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token and organization context
    this.client.interceptors.request.use(
      async (config) => {
        // Add auth token
        const token = await storage.getItem(STORAGE_KEYS.AUTH_TOKEN);
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }

        // Add organization context (required for multi-tenant API)
        const orgData = await storage.getItem(ORG_STORAGE_KEY);
        if (orgData) {
          try {
            const org = JSON.parse(orgData);
            config.headers['X-Organization-ID'] = org.slug || org.uuid;
          } catch (e) {
            // Ignore parse errors
          }
        }

        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        if (error.response?.status === 401) {
          // Token expired - try to refresh
          const refreshed = await this.refreshToken();
          if (refreshed && error.config) {
            // Retry the original request
            return this.client.request(error.config);
          }
        }
        return Promise.reject(error);
      }
    );
  }

  private async refreshToken(): Promise<boolean> {
    try {
      const refreshToken = await storage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
      if (!refreshToken) return false;

      const response = await axios.post(`${API_URL}/api/auth/refresh`, {
        refresh_token: refreshToken,
      });

      if (response.data.success) {
        await storage.setItem(STORAGE_KEYS.AUTH_TOKEN, response.data.access_token);
        await storage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.data.refresh_token);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  // Auth
  async login(username: string, password: string) {
    const response = await this.client.post('/auth/login', { username, password });
    return response.data;
  }

  async register(data: { email: string; password: string; first_name: string; last_name: string }) {
    const response = await this.client.post('/auth/register', data);
    return response.data;
  }

  async logout() {
    const response = await this.client.post('/auth/logout');
    return response.data;
  }

  async getMe() {
    const response = await this.client.get('/auth/me');
    return response.data;
  }

  async forgotPassword(email: string) {
    const response = await this.client.post('/auth/forgot-password', { email });
    return response.data;
  }

  async resendActivation(email: string) {
    const response = await this.client.post('/auth/resend-activation', { email });
    return response.data;
  }

  async validateResetToken(token: string) {
    const response = await this.client.get(`/auth/validate-reset-token?token=${token}`);
    return response.data;
  }

  async resetPassword(token: string, password: string) {
    const response = await this.client.post('/auth/reset-password', { token, password });
    return response.data;
  }

  // Events
  async getEvents() {
    const response = await this.client.get('/events');
    return response.data;
  }

  async getEvent(id: number) {
    const response = await this.client.get(`/events/${id}`);
    return response.data;
  }

  async registerForEvent(eventId: number, data: any) {
    const response = await this.client.post(`/events/${eventId}/register`, data);
    return response.data;
  }

  async createCheckoutSession(eventId: number, data: any) {
    const response = await this.client.post(`/events/${eventId}/checkout`, data);
    return response.data;
  }

  async calculateEventPrice(eventId: number, attendeeCount: number) {
    const response = await this.client.get(`/events/${eventId}/calculate-price?attendee_count=${attendeeCount}`);
    return response.data;
  }

  async checkEventAvailability(eventId: number, tickets: number = 1) {
    const response = await this.client.get(`/events/${eventId}/availability?tickets=${tickets}`);
    return response.data;
  }

  async verifyPayment(sessionId: string) {
    const response = await this.client.get(`/payments/verify?session_id=${sessionId}`);
    return response.data;
  }

  async getPaymentStatus(sessionId: string) {
    const response = await this.client.get(`/payments/status?session_id=${sessionId}`);
    return response.data;
  }

  // Registrations
  async getRegistrations() {
    const response = await this.client.get('/registrations');
    return response.data;
  }

  async getRegistration(id: number) {
    const response = await this.client.get(`/registrations/${id}`);
    return response.data;
  }

  // Tickets
  async getTicket(id: number) {
    const response = await this.client.get(`/tickets/${id}`);
    return response.data;
  }

  // Installments
  async getMyInstallments() {
    const response = await this.client.get('/installments/my');
    return response.data;
  }

  async getInstallmentPlan(id: number) {
    const response = await this.client.get(`/installments/${id}`);
    return response.data;
  }

  async getEventInstallmentOptions(eventId: number) {
    const response = await this.client.get(`/installments/event/${eventId}/options`);
    return response.data;
  }

  async createInstallmentPlan(data: {
    registration_id: number;
    event_id: number;
    total_amount: number;
    installment_count: number;
  }) {
    const response = await this.client.post('/installments', data);
    return response.data;
  }

  async cancelInstallmentPlan(id: number, reason?: string) {
    const response = await this.client.post(`/installments/${id}/cancel`, { reason });
    return response.data;
  }

  // Prayer Times
  async getPrayerTimes() {
    const response = await this.client.get('/prayer-times');
    return response.data;
  }

  async getWeekPrayerTimes() {
    const response = await this.client.get('/prayer-times/week');
    return response.data;
  }

  async getNextPrayer() {
    const response = await this.client.get('/prayer-times/next');
    return response.data;
  }

  async getPrayerPreferences() {
    const response = await this.client.get('/prayer-times/preferences');
    return response.data;
  }

  async savePrayerPreferences(preferences: any[]) {
    const response = await this.client.post('/prayer-times/preferences', { preferences });
    return response.data;
  }

  // Donations (Enhanced)
  async getDonationOptions() {
    const response = await this.client.get('/donations/options');
    return response.data;
  }

  async getMyDonations() {
    const response = await this.client.get('/donations/my');
    return response.data;
  }

  async registerDonationPledge(data: {
    amount: number;
    type?: 'one-time' | 'recurring';
    frequency?: string;
    purpose?: string;
    message?: string;
    is_anonymous?: boolean;
    donor_bank?: string;
    donor_account_number?: string;
  }) {
    const response = await this.client.post('/donations/pledge', data);
    return response.data;
  }

  async createDonationCheckout(data: {
    amount: number;
    type?: 'one-time' | 'recurring';
    frequency?: string;
    purpose?: string;
    message?: string;
    is_anonymous?: boolean;
  }) {
    const response = await this.client.post('/donations/checkout', data);
    return response.data;
  }

  async cancelDonation(id: number) {
    const response = await this.client.post(`/donations/${id}/cancel`);
    return response.data;
  }

  // Legacy support for old donation endpoints
  async getDonations() {
    return this.getMyDonations();
  }

  async cancelDonationPledge(id: number) {
    return this.cancelDonation(id);
  }

  // Notifications
  async getNotifications() {
    const response = await this.client.get('/notifications');
    return response.data;
  }

  async registerPushToken(token: string, deviceType: string, deviceId?: string) {
    const response = await this.client.post('/notifications/push-tokens', {
      push_token: token,
      device_type: deviceType,
      device_id: deviceId,
    });
    return response.data;
  }

  async unregisterPushToken(token: string) {
    const response = await this.client.delete('/notifications/push-tokens', {
      data: { push_token: token },
    });
    return response.data;
  }

  async getNotificationPreferences() {
    const response = await this.client.get('/notifications/preferences');
    return response.data;
  }

  async updateNotificationPreferences(preferences: any) {
    const response = await this.client.put('/notifications/preferences', preferences);
    return response.data;
  }

  // User
  async getDashboard() {
    const response = await this.client.get('/user/dashboard');
    return response.data;
  }

  async getProfile() {
    const response = await this.client.get('/user/profile');
    return response.data;
  }

  async updateProfile(data: any) {
    const response = await this.client.put('/user/profile', data);
    return response.data;
  }

  async changePassword(currentPassword: string, newPassword: string) {
    const response = await this.client.put('/user/password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
    return response.data;
  }

  // Volunteer (Enhanced)
  async getVolunteerOptions() {
    const response = await this.client.get('/volunteer/options');
    return response.data;
  }

  async registerVolunteer(data: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    areas_of_interest: string[];
    availability: string[];
    skills?: string;
    experience?: string;
    message?: string;
  }) {
    const response = await this.client.post('/volunteer/register', data);
    return response.data;
  }

  async getVolunteerStatus() {
    const response = await this.client.get('/volunteer/status');
    return response.data;
  }

  async updateVolunteer(data: {
    phone?: string;
    areas_of_interest?: string[];
    availability?: string[];
    skills?: string;
    experience?: string;
  }) {
    const response = await this.client.put('/volunteer/update', data);
    return response.data;
  }

  async withdrawVolunteer() {
    const response = await this.client.post('/volunteer/withdraw');
    return response.data;
  }
}

export const api = new ApiService();
