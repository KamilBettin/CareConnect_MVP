// Filters for appointments
export type Filter = 'all' | 'upcoming' | 'past';

// --------------------
// Appointment shapes
// --------------------
export interface Appointment {
  appointmentId: number;
  caregiverId: number;
  clientId: number;
  dateTime: string;
  createdAt: string;
  task: string;
  location: string; // raw location (may be null if UseDefaultLocation is true)
  comment?: string;
  caregiverName?: string;
  clientName?: string;
  clientAddress?: string;
  resolvedLocation: string; // unified location from backend
}


// DTOs for create/update
export interface AppointmentCreateRequest {
  caregiverId: number;
  dateTime: string;        // ISO format
  task: string;
  comment: string | null;
  useDefaultLocation: boolean;
  location: string | null;
}

export interface AppointmentUpdateRequest extends AppointmentCreateRequest {
  appointmentId: number;   // required by backend Edit action
}

// --------------------
// Caregivers
// --------------------
export interface Caregiver {
  caregiverId: number;
  fullName: string;
}

export interface AvailableCaregiversQuery {
  dateTime: string;
}

// --------------------
// Dashboard
// --------------------
export interface DashboardData {
  username: string;
  upcomingAppointments: Appointment[];
}

// --------------------
// Messages
// --------------------
export interface MessageDto {
  messageId: number;
  subject: string;
  body: string;
  sentAt: string;          // ISO
  senderName: string;
  receiverName: string;
  isSentByMe: boolean;
  parentMessageId: number | null;
  isSeen: boolean;
}

export interface SendMessageRequest {
  subject: string;
  body: string;
}

export interface MessageReplyRequest {
  parentMessageId: number;
  body: string;
}

// --------------------
// Edit page bootstrap payload
// --------------------
export interface EditGetResponse {
  appointment: Appointment;
  defaultAddress: string | null;
  availableCaregivers: Caregiver[];
}

// --------------------
// Errors
// --------------------
export interface ApiErrorShape {
  /** Short classification of the error or status (e.g. "Success", "Validation Error", "Not Found") */
  title: string;

  /** Human‑readable message describing the outcome or validation issue */
  message: string;

  /** Optional extra details for debugging or logging */
  detail?: string;
}


// --------------------
// Task options
// --------------------
export const TASK_OPTIONS = [
  'assistance with daily living',
  'medication reminders',
  'shopping',
  'household chores',
  'other',
] as const;

export type TaskOption = (typeof TASK_OPTIONS)[number];

// --------------------
// Date helpers
// --------------------
export const toInputLocal = (iso: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const toISOFromInputLocal = (value: string): string => {
  if (!value) return value;
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
    ? new Date(value).toISOString()
    : value;
};

export const nowRoundedTo5MinInputLocal = (): string => {
  const now = new Date();
  now.setSeconds(0, 0);
  now.setMinutes(now.getMinutes() + 5 - (now.getMinutes() % 5));
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
};

export const isPastInputOrISO = (value: string): boolean => {
  if (!value) return true;
  const d = new Date(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? `${value}:00` : value);
  return d.getTime() < Date.now();
};

// --------------------
// Caregiver dashboard payload
// --------------------
export interface CaregiverDashboardData {
  caregiver: Caregiver | null;
  upcomingAppointments: Appointment[];
  availabilitySlots: AvailabilitySlot[];
  statusMessage?: string | null;
}

// --------------------
// Availability slots
// --------------------
export interface AvailabilitySlot {
  id: number;
  caregiverId: number;
  startTime: string;       // ISO string
  endTime: string;         // ISO string
  notes: string | null;
}

export interface AvailabilitySlotCreate {
  startTime: string;
  endTime: string;
  notes: string | null;
}

export interface AvailabilitySlotUpdate {
  id: number;
  startTime: string;
  endTime: string;
  notes: string | null;
}

// USER API
export interface UserProfileDto {
    userId: number;
    fullName: string;
    address: string;
    email?: string | null;
    phone: string;
}

export interface UpdateUserProfileRequest {
    fullName: string;
    address: string;
    email?: string | null;
    phone: string;
}
export interface RegisterRequest {
    fullName: string;
    email: string;
    phone: string;
    role: "Client" | "Caregiver" | "Admin";
    address: string;
    emergencyContact: string;
    password: string;
    passwordConfirm: string;
}

export interface RegisterResponse {
    message: string;
}

export interface User {
    userId: number;
    fullName: string;
    address: string;
    email: string;
    phone: string;
    role: "Admin" | "Caregiver" | "Client" | string;
    emergencyContact?: string;
}

export interface ChangePasswordRequest {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}

export interface ChangePasswordResponse {
    message: string;
}