/**
 * Type Definitions
 */

export interface User {
  uid: number;
  name: string;
  email: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface Event {
  id: number;
  title: string;
  date: string;
  time?: string;
  location: string;
  description?: string;
  summary?: string;
  image_url?: string;
  capacity?: number;
  registered_count?: number;
  available?: number;
  is_free: boolean;
  price?: number;
  registration_open: boolean;
  is_sold_out: boolean;
  disclaimer?: string;
}

export interface Registration {
  submission_id: number;
  ticket_number: string;
  event_id: number;
  event_title: string;
  event_date: string;
  event_location: string;
  first_name: string;
  last_name: string;
  number_of_guests: number;
  checked_in: boolean;
  check_in_time?: string;
  registration_date: number;
}

export interface Ticket {
  ticket_number: string;
  submission_id: number;
  event_id: number;
  event_title: string;
  event_date: string;
  event_location: string;
  attendee_name: string;
  number_of_guests: number;
  checked_in: boolean;
  check_in_time?: string;
  qr_code: string;
}

export interface PrayerTimes {
  date: string;
  // Adhan (beginning) times
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  // Iqamah (congregation) times
  iqamah_fajr?: string;
  iqamah_dhuhr?: string;
  iqamah_asr?: string;
  iqamah_maghrib?: string;
  iqamah_isha?: string;
  // Jumu'ah (Friday) times
  jumuah_time?: string;
  jumuah_iqamah?: string;
  // Other
  hijri_date?: string;
  is_friday?: boolean;
  day_name?: string;
}

export interface PrayerNotificationPref {
  prayer_name: 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  enabled: boolean;
  minutes_before: number;
  sound: string;
}

export interface DonationPledge {
  id: number;
  bank: string;
  bank_name: string;
  account_number: string;
  amount: number;
  period: string;
  period_label: string;
  status: string;
  created: number;
  updated: number;
}

export interface Notification {
  id: number;
  title: string;
  message: string;
  type: string;
  link?: string;
  created: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}
