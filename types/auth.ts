export interface User {
  id: string;
  full_name: string;
  email: string;
  currency: string;
  alert_sensitivity: string;
  default_alert_threshold: number;
  initial_balance: string;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  user: User;
  token?: string;
}