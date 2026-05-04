import axios from 'axios';
import type {
  Appointment,
  AppointmentCreateRequest,
  AppointmentUpdateRequest,
  MessageReplyRequest,
  SendMessageRequest,
  DashboardData,
  MessageDto,
  ApiErrorShape,
  Caregiver,
  AvailableCaregiversQuery,
  EditGetResponse,
  CaregiverDashboardData,
  AvailabilitySlot,
  AvailabilitySlotCreate,
  AvailabilitySlotUpdate,  
  UserProfileDto,
  UpdateUserProfileRequest,
  RegisterRequest,
  RegisterResponse,
  User,
  ChangePasswordRequest,
  ChangePasswordResponse,
} from './types';

// Env + dev-bypass
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:7264';
const DEV_BYPASS = String(import.meta.env.VITE_DEV_BYPASS || '').toLowerCase() === 'true';
const DEV_USER_ID = import.meta.env.VITE_DEV_USER_ID || '3';

// Axios client with token and devUserId param injection
export const makeClient = (token?: string) => {
  const tk = token ?? localStorage.getItem('token') ?? undefined;
  const client = axios.create({
    baseURL: API_BASE,
    headers: tk ? { Authorization: `Bearer ${tk}` } : undefined,
    withCredentials: false, // Bearer-only, avoid cookie/CORS issues
  });

  client.interceptors.request.use((config) => {
    // Ensure Authorization header is present if token provided
    if (tk && config.headers) {
      // Ensure Authorization header remains set even if caller overrides headers
      (config.headers as any).set("Authorization", `Bearer ${tk}`);
    }

    if (DEV_BYPASS) {
      // Normalize arbitrary params to a simple Record<string, string>
      const normalizeToStringRecord = (v: unknown): Record<string, string> => {
        if (!v) return {};
        if (typeof v === "string") {
          const usp = new URLSearchParams(v);
          const out: Record<string, string> = {};
          usp.forEach((val, key) => (out[key] = val));
          return out;
        }
        if (v instanceof URLSearchParams) {
          const out: Record<string, string> = {};
          v.forEach((val, key) => (out[key] = val));
          return out;
        }
        if (Array.isArray(v)) {
          const out: Record<string, string> = {};
          for (const [k, val] of v as unknown as string[][]) {
            out[k] = val;
          }
          return out;
        }
        if (typeof v === "object") {
          const rec = v as Record<string, unknown>;
          const out: Record<string, string> = {};
          for (const [k, val] of Object.entries(rec)) {
            if (val === undefined || val === null) continue;
            out[k] = String(val);
          }
          return out;
        }
        return {};
      };

      const paramsObj = normalizeToStringRecord(config.params);
      if (!("devUserId" in paramsObj)) paramsObj.devUserId = DEV_USER_ID;
      config.params = paramsObj;
    }
    return config;
  });
  // Global auth expiry handler
    client.interceptors.response.use(
        (res) => res,
        (error) => {
            const status = error?.response?.status ?? error?.status;

            // Get request URL
            const requestUrl = error?.config?.url ?? "";

            // Skip redirect for login & register endpoints
            if (requestUrl.includes("/login")) {
                return Promise.reject(error);
            }

            if (status === 401 || status === 403) {
                try {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                } catch { }

                window.location.href = 'http://localhost:5173/';
                return;
            }

            return Promise.reject(error);
        }
    );

  return client;
};
 //-------------------//

// Unified Axios error extractor
export const getAxiosErrorMessage = (err: unknown, fallback = 'Unexpected error'): string => {
  const e = err as { response?: { data?: unknown }; message?: string };
  const data = e?.response?.data as ApiErrorShape | string | undefined;
  if (typeof data === 'string') return data;
  return data?.detail || data?.message || data?.title || e?.message || fallback;
};


const API_ADMIN_USERS = "/api/admin/users";
const API_PROFILE = "/api/profile";

export const userApi = {
    // --- Own profile (logged-in user) ---
    async getMyProfile(): Promise<UserProfileDto> {
        const client = makeClient();
        const res = await client.get<UserProfileDto>(API_PROFILE);
        return res.data;
    },

    async updateMyProfile(body: UpdateUserProfileRequest): Promise<UserProfileDto> {
        const client = makeClient();
        const res = await client.put<UserProfileDto>(API_PROFILE, body);
        return res.data;
    },

    async changePassword(body: ChangePasswordRequest): Promise<ChangePasswordResponse> {
        const client = makeClient();
        const res = await client.post<ChangePasswordResponse>("api/account/changepassword", body);
        return res.data;
    },

    // --- Admin: Users list ---
    async list(): Promise<User[]> {
        const client = makeClient();
        const res = await client.get<User[]>(API_ADMIN_USERS);
        return res.data ?? [];
    },

    async getUserById(id: number): Promise<UserProfileDto> {
        const client = makeClient();
        const res = await client.get<UserProfileDto>(`${API_PROFILE}/${id}`);
        return res.data;
    },

    async updateUserById(id: number, body: Partial<UserProfileDto>): Promise<UserProfileDto> {
        const client = makeClient();
        const res = await client.put<UserProfileDto>(`${API_PROFILE}/${id}`, body);
        return res.data;
    },

    async deleteUser(id: number): Promise<void> {
        const client = makeClient();
        await client.delete(`${API_ADMIN_USERS}/${id}`);
    },

    // --- Admin: Registration ---
    async register( body: RegisterRequest): Promise<RegisterResponse> {
        const client = makeClient();
        const res = await client.post<RegisterResponse>("/api/account/register", body);
        return res.data;
    },
};


// Appointment API (aligns to AppointmentApiController)
const API_APPOINTMENTS = '/api/AppointmentApi';
const API_LIST = `${API_APPOINTMENTS}/all`;
const API_CREATE = `${API_APPOINTMENTS}/create`;
const API_EDIT = `${API_APPOINTMENTS}/edit`;
const API_DELETE = `${API_APPOINTMENTS}/delete`;
const API_AVAILABLE = `${API_APPOINTMENTS}/available-caregivers`;

export const appointmentApi = {
  async listAll(hideExpired: boolean): Promise<Appointment[]> {
    const client = makeClient();
    const res = await client.get<Appointment[]>(API_LIST, {
      params: hideExpired ? { hideExpired: true } : {},
    });
    return res.data ?? [];
  },

  async getAvailableCaregivers(query: AvailableCaregiversQuery): Promise<Caregiver[]> {
    const client = makeClient();
    const res = await client.get<Caregiver[]>(API_AVAILABLE, { params: query });
    return res.data ?? [];
  },

  async getEditData(id: number): Promise<EditGetResponse> {
    const client = makeClient();
    const res = await client.get<EditGetResponse>(`${API_EDIT}/${id}`);
    return res.data;
  },

  // If task === "Other", pass otherTask in params
  async create(
    
    body: AppointmentCreateRequest,
    params?: { otherTask?: string }
  ): Promise<void> {
    const client = makeClient();
    await client.post(API_CREATE, body, { params });
  },

  async update(
    id: number,
    body: AppointmentUpdateRequest,
    params?: { otherTask?: string }
  ): Promise<void> {
    const client = makeClient();

    // Ensure AppointmentId is present and matches route id
    const withId: AppointmentUpdateRequest & { AppointmentId: number } = {
      ...(body as AppointmentUpdateRequest),
      AppointmentId: id, // PascalCase to match model binder expectation
    };

    await client.put<void>(`${API_EDIT}/${id}`, withId, { params });
  },

  async deleteById(id: number): Promise<void> {
    const client = makeClient();
    await client.delete(`${API_DELETE}/${id}`);
  },
};

// Client Dashboard
export const dashboardApi = {
  async getUpcoming(): Promise<DashboardData> {
    const client = makeClient();
    const res = await client.get<DashboardData>('/api/clientdashboardapi/upcoming');
    return res.data;
  },
};

// Messages
export const messageApi = {
  async list(): Promise<MessageDto[]> {
    const client = makeClient();
    const res = await client.get<MessageDto[]>('/api/MessageApi');
    return (res.data ?? []).sort(
      (a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime()
    );
  },

  async send(payload: SendMessageRequest): Promise<void> {
    const client = makeClient();
    await client.post('/api/MessageApi/send', payload);
  },

  async reply(payload: MessageReplyRequest): Promise<void> {
    const client = makeClient();
    await client.post('/api/MessageApi/reply', payload);
  },

  async markSeen(messageId: number): Promise<void> {
    const client = makeClient();
    await client.post('/api/MessageApi/markSeen', { messageId });
  },
};

// Caregiver Dashboard API
export const caregiverDashboardApi = {
  async getDashboard(token: string): Promise<CaregiverDashboardData> {
    const client = makeClient(token);
    const res = await client.get<CaregiverDashboardData>("/api/caregiver/dashboard");
    return res.data;
  },

  // Get all slots
  async getAvailability(token: string): Promise<AvailabilitySlot[]> {
    const client = makeClient(token);
    const res = await client.get<AvailabilitySlot[]>("/api/caregiver/availability");
    return res.data ?? [];
  },

  // Get one slot by ID
  async getAvailabilityById(token: string, id: number): Promise<AvailabilitySlot> {
    const client = makeClient(token);
    const res = await client.get<AvailabilitySlot>(`/api/caregiver/availability/${id}`);
    return res.data;
  },

    // Create new availability slot
  async addAvailability(token: string, slot: AvailabilitySlotCreate): Promise<void> {
    const client = makeClient(token);
    await client.post("/api/caregiver/availability", slot);
  },

    // Update existing availability slot
  async updateAvailability(
    token: string,
    id: number,
    slot: AvailabilitySlotUpdate
  ): Promise<ApiErrorShape> {
    const client = makeClient(token);
    const res = await client.put<ApiErrorShape>(`/api/caregiver/availability/${id}`, slot);
    return res.data; // return ApiErrorShape with title + message
  },

    // Delete availability slot
    async deleteAvailability(token: string, id: number): Promise<AvailabilitySlot> {
    const client = makeClient(token);
    const res = await client.delete<AvailabilitySlot>(`/api/caregiver/availability/${id}`);
    return res.data; // return deleted slot details
  },

    async getCalendar(token: string): Promise<{
    caregiverId: number;
    caregiverName: string;
    availabilitySlots: AvailabilitySlot[];
    appointments: {
      appointmentId: number;
      dateTime: string;
      task: string;
      clientName: string;
    }[];
  }> {
    const client = makeClient(token);
    const res = await client.get("/api/caregiver/calendar");
    return res.data;
  },
  // Get appointment details by ID
    async getAppointmentDetails(
    appointmentId: number
  ): Promise<Appointment> {
    const client = makeClient();
    const res = await client.get<Appointment>(
      `/api/caregiver/appointments/${appointmentId}`
    );
    return res.data;
  },
};
