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

// Discount Types
export interface DiscountTier {
  [key: string]: number; // e.g., "2": 10, "3": 15, "4+": 20
}

export interface DiscountInfo {
  enabled: boolean;
  mode: 'tiered' | 'bulk';
  description: string;
  tiers?: DiscountTier;
  threshold?: number;
  percent?: number;
}

export interface PriceBreakdownItem {
  attendee: number;
  label: string;
  original_price: number;
  discount_percent: number;
  discount_amount: number;
  final_price: number;
}

export interface PriceBreakdown {
  breakdown: PriceBreakdownItem[];
  original_total: number;
  discount_total: number;
  final_total: number;
  savings: number;
  discount_applied: boolean;
  discount_mode?: string;
  currency: string;
}

// Installment Types
export interface InstallmentOption {
  months: number;
  label: string;
  amount_per_payment: number;
}

export interface InstallmentInfo {
  enabled: boolean;
  min_amount: number;
  eligible: boolean;
  options: InstallmentOption[];
}

export interface InstallmentPayment {
  id: number;
  payment_number: number;
  amount: number;
  status: 'pending' | 'paid' | 'failed' | 'overdue';
  due_date: string;
  paid_date?: string;
  failure_reason?: string;
}

export interface InstallmentPlan {
  id: number;
  event_id: number;
  event_title: string;
  event_date: string;
  ticket_number: string;
  total_amount: number;
  amount_per_installment: number;
  currency: string;
  installment_count: number;
  paid_count: number;
  remaining_count: number;
  paid_amount: number;
  remaining_amount: number;
  next_payment_date?: string;
  last_payment_date?: string;
  status: 'active' | 'completed' | 'cancelled' | 'defaulted';
  payments: InstallmentPayment[];
  created_at: string;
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
  discount?: DiscountInfo | null;
  installments?: InstallmentInfo | null;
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
  payment_status?: string;
  payment_amount?: number;
  original_amount?: number;
  discount_amount?: number;
  discount_applied?: boolean;
  installment_plan_id?: number;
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

// Enhanced Donation Types
export interface DonationPurpose {
  id: string;
  label: string;
}

export interface DonationOptions {
  banks: { [key: string]: string };
  frequencies: { [key: string]: string };
  purposes: DonationPurpose[];
  suggested_amounts: number[];
  organization_bank_details: {
    bank: string;
    account_name: string;
    account_number: string;
  };
  payment_methods: {
    stripe: boolean;
    bank_transfer: boolean;
    pledge: boolean;
  };
}

export interface Donation {
  id: number;
  type: 'one-time' | 'recurring' | 'pledge';
  amount: number;
  currency: string;
  frequency?: string;
  frequency_label?: string;
  payment_method: 'stripe' | 'bank_transfer' | 'pledge' | 'cash';
  reference_code?: string;
  purpose: string;
  message?: string;
  status: 'pledged' | 'pending' | 'paid' | 'completed' | 'cancelled' | 'failed';
  is_anonymous: boolean;
  created_at: string;
}

// Legacy support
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

// Volunteer Types
export interface VolunteerOption {
  id: string;
  label: string;
}

export interface VolunteerFormOptions {
  areas_of_interest: VolunteerOption[];
  availability_options: VolunteerOption[];
}

export interface Volunteer {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  areas_of_interest: string[];
  availability: string[];
  skills?: string;
  experience?: string;
  message?: string;
  status: 'pending' | 'approved' | 'rejected' | 'inactive' | 'withdrawn';
  approved_at?: string;
  created_at: string;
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
