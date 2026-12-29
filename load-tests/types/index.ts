export interface UserResponse {
  user_id: string;
}

export interface ShortCodeResponse {
  code: string;
}

export interface ShortLink {
  id: string;
  code: string;
  original_url: string;
  expires_at: string | null;
  is_active: boolean;
}

export interface HealthLiveResponse {
  status: "alive";
  timestamp: string;
}

export interface HealthReadyResponse {
  status: "ready" | "not_ready";
  timestamp: string;
  database: { status: "up" | "down"; latency_ms: number };
}

export interface ApiError {
  error: string;
}
