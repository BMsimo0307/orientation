/** API client for backend communication. */
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  // Add auth token if available (client-side only)
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) {
      (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
    cache: options.method === "GET" ? "no-store" : "default",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Erreur inconnue" }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// Auth
export const authApi = {
  register: (data: { email: string; password: string; full_name?: string }) =>
    fetchApi<UserResponse>("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    fetchApi<{ access_token: string; token_type: string; user: UserResponse }>(
      "/auth/login",
      { method: "POST", body: JSON.stringify(data) }
    ),
  getProfile: () => fetchApi<UserProfile>("/auth/me"),
  updateProfile: (data: Partial<UserResponse>) =>
    fetchApi<UserResponse>("/auth/me", { method: "PUT", body: JSON.stringify(data) }),
};

// Programs
export const programsApi = {
  search: (params: ProgramSearchParams) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.set(key, String(value));
      }
    });
    return fetchApi<ProgramResponse[]>(`/programs?${searchParams.toString()}`);
  },
  getDomains: () => fetchApi<string[]>("/programs/domains"),
  getLevels: () => fetchApi<string[]>("/programs/levels"),
  getCities: () => fetchApi<string[]>("/programs/cities"),
  getById: (id: number) => fetchApi<ProgramResponse>(`/programs/${id}`),
  addFavorite: (id: number) =>
    fetchApi<UserProgramResponse>(`/programs/${id}/favorite`, { method: "POST" }),
  removeFavorite: (id: number) =>
    fetchApi<void>(`/programs/${id}/favorite`, { method: "DELETE" }),
  getFavorites: () => fetchApi<UserProgramResponse[]>("/programs/favorites/me"),
};

// Users / Dashboard
export const usersApi = {
  getDashboard: () => fetchApi<DashboardData>("/users/dashboard"),
  compare: (programIds: number[]) =>
    fetchApi<ComparisonItem[]>(`/users/compare?program_ids=${programIds.join(",")}`),
};

// Chat
export const chatApi = {
  ask: (question: string, lang: string = "fr") =>
    fetchApi<ChatResponse>(`/chat/ask`, {
      method: "POST",
      body: JSON.stringify({ question, lang }),
    }),
  askAnonymous: (question: string, lang: string = "fr", profile?: UserProfileInput) =>
    fetchApi<ChatResponse>(`/chat/ask-anonymous`, {
      method: "POST",
      body: JSON.stringify({ question, lang, ...profile }),
    }),
};

// Compatibility
export const compatibilityApi = {
  getProgram: (programId: number) =>
    fetchApi<CompatibilityResult>(`/compatibility/program/${programId}`),
  getBatch: (programIds: number[]) =>
    fetchApi<BatchCompatibilityResponse>(
      `/compatibility/batch?program_ids=${programIds.join(",")}`
    ),
  getTopRecommendations: (limit = 10) =>
    fetchApi<TopRecommendationsResponse>(`/compatibility/top-recommendations?limit=${limit}`),
};

// Types
export interface UserResponse {
  id: number;
  email: string;
  full_name: string | null;
  current_program: string | null;
  academic_level: string | null;
  interests: string | null;
  city: string | null;
  notes_gpa: string | null;
  language: string | null;
}

export interface UserProfile extends UserResponse {
  favorites_count?: number;
}

export interface ProgramResponse {
  id: number;
  name: string;
  domain: string;
  level: string;
  degree: string;
  duration_years: number;
  language: string;
  admission_type: string;
  description: string | null;
  career_prospects: string | null;
  skills_interest: string | null;
  admission_criteria: string | null;
  tuition_fees: string | null;
  website: string | null;
  keywords: string[] | null;
  institution_id: number;
  institution_name: string;
  institution_city: string;
  is_active: boolean;
}

export interface ProgramSearchParams {
  q?: string;
  domain?: string;
  level?: string;
  city?: string;
  language?: string;
  admission_type?: string;
  limit?: number;
  offset?: number;
}

export interface UserProgramResponse {
  id: number;
  user_id: number;
  program_id: number;
  program_name: string;
  institution_name: string;
}

export interface DashboardData {
  profile: UserProfile;
  favorites: FavoriteWithCompat[];
  recommendations: RecommendationWithCompat[];
  stats: { favorites_count: number; recommendations_count: number };
}

export interface FavoriteWithCompat extends ProgramResponse {
  compatibility: CompatInfo | null;
}

export interface RecommendationWithCompat extends ProgramResponse {
  compatibility: CompatInfo;
}

export interface CompatInfo {
  score: number;
  level: "élevé" | "moyen" | "faible" | "high" | "medium" | "low";
  explanation: string;
}

export interface ComparisonItem {
  id: number;
  name: string;
  domain: string;
  level: string;
  degree: string;
  duration_years: number;
  language: string;
  admission_type: string;
  description: string | null;
  career_prospects: string | null;
  skills_interest: string | null;
  admission_criteria: string | null;
  tuition_fees: string | null;
  website: string | null;
  institution: {
    name: string;
    city: string;
    country: string;
    type: string;
    website: string | null;
  };
  compatibility: {
    score: number;
    level: string;
    explanation: string;
    factors: Record<string, number>;
  };
}

export interface ChatResponse {
  answer: string;
  sources: Array<Record<string, unknown>>;
  cited_sources: string[];
}

export interface CompatibilityResult {
  program_id: number;
  score: number;
  level: string;
  factors: Record<string, number>;
  explanation: string;
  disclaimer: string;
}

export interface BatchCompatibilityResponse {
  results: CompatibilityResult[];
  disclaimer: string;
}

export interface TopRecommendationsResponse {
  recommendations: Array<{
    program_id: number;
    score: number;
    level: string;
    explanation: string;
  }>;
  disclaimer: string;
}

export interface UserProfileInput {
  current_program?: string | null;
  academic_level?: string | null;
  interests?: string | null;
  city?: string | null;
  notes_gpa?: string | null;
}