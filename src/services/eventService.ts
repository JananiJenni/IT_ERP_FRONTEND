import { apiClient } from './apiClient';

export interface EventFormOptions {
  employees: Array<{ id: string; name: string; email: string }>;
  departments: Array<{ id: string; name: string }>;
  projects: Array<{ id: string; name: string }>;
  clients: Array<{ id: string; name: string }>;
  categories: string[];
  priorities: string[];
  statuses: string[];
}

export interface EventOverviewStats {
  totalEvents: number;
  todayEvents: number;
  upcomingMeetings: number;
  pendingTasks: number;
  projectDeadlines: number;
  upcomingBirthdays: number;
  overdueActivities: number;
}

const CATEGORY_MAP: Record<string, string> = {
  Meeting: 'MEETING',
  Project: 'PROJECT',
  Task: 'TASK',
  'HR & People': 'HR_PEOPLE',
  Client: 'CLIENT',
  'IT Development': 'IT_DEVELOPMENT',
  Company: 'COMPANY',
  Reminder: 'REMINDER',
  Resource: 'RESOURCE',
};

const VISIBILITY_MAP: Record<string, string> = {
  Company: 'COMPANY',
  Department: 'DEPARTMENT',
  Private: 'PRIVATE',
};

const REVERSE_VISIBILITY_MAP: Record<string, 'Company' | 'Department' | 'Private'> = {
  COMPANY: 'Company',
  DEPARTMENT: 'Department',
  PRIVATE: 'Private',
};

const toEventPayload = (raw: Record<string, unknown>) => {
  let currentUserId = '';
  try {
    const saved = localStorage.getItem('universal_erp_user_v2');
    if (saved) currentUserId = JSON.parse(saved)?.id || '';
  } catch {}

  const category = CATEGORY_MAP[String(raw.category || '')] || String(raw.category || 'MEETING').toUpperCase();
  const priority = String(raw.priority || 'MEDIUM').toUpperCase();
  const visibility = VISIBILITY_MAP[String(raw.visibility || '')] || String(raw.visibility || 'DEPARTMENT').toUpperCase();

  return {
    title: raw.title,
    category,
    eventType: raw.eventType || 'Internal Meeting',
    priority,
    description: raw.description || '',
    date: raw.date,
    startTime: raw.startTime,
    endTime: raw.endTime,
    organizerId: (raw.organizerId as string) || currentUserId,
    visibility,
    departmentId: raw.departmentId ? String(raw.departmentId) : null,
    ...(raw.location ? { location: raw.location } : {}),
    ...(raw.meetingLink && String(raw.meetingLink).startsWith('https://')
      ? { meetingLink: raw.meetingLink }
      : {}),
  };
};

const REVERSE_CATEGORY_MAP: Record<string, string> = {
  MEETING: 'Meeting',
  PROJECT: 'Project',
  TASK: 'Task',
  HR_PEOPLE: 'HR & People',
  CLIENT: 'Client',
  IT_DEVELOPMENT: 'IT Development',
  COMPANY: 'Company',
  REMINDER: 'Reminder',
  RESOURCE: 'Resource',
};

const REVERSE_PRIORITY_MAP: Record<string, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
};

const REVERSE_STATUS_MAP: Record<string, string> = {
  SCHEDULED: 'Scheduled',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  PENDING: 'Pending',
  OVERDUE: 'Overdue',
  APPROVED: 'Approved',
  CANCELLED: 'Cancelled',
};

const toIstHHmm = (isoString?: string): string => {
  if (!isoString) return '10:00';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '10:00';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
};

export const mapBackendEventToUi = (e: any) => ({
  id: e.id,
  title: e.title,
  category: REVERSE_CATEGORY_MAP[e.category] || 'Meeting',
  eventType: e.eventType || 'Internal Meeting',
  description: e.description || '',
  date: e.eventDate ? String(e.eventDate).split('T')[0] : new Date().toISOString().split('T')[0],
  startTime: toIstHHmm(e.startTime),
  endTime: toIstHHmm(e.endTime),
  organizer: e.organizer
    ? `${e.organizer.firstName || ''} ${e.organizer.lastName || ''}`.trim()
    : 'Organizer',
  participants: Array.isArray(e.participants)
    ? e.participants.map((p: any) =>
        p.user ? `${p.user.firstName || ''} ${p.user.lastName || ''}`.trim() : String(p.userId),
      )
    : [],
  departmentId: e.departmentId || undefined,
  department: e.department?.name || '',
  project: e.project?.name || '',
  client: e.client?.name || '',
  location: e.location || '',
  meetingLink: e.meetingLink || '',
  priority: REVERSE_PRIORITY_MAP[e.priority] || 'Medium',
  reminder: '15 minutes before',
  recurrence: 'Does not repeat',
  visibility: REVERSE_VISIBILITY_MAP[e.visibility] || 'Department',
  scope: 'Team Events',
  status: REVERSE_STATUS_MAP[e.status] || 'Scheduled',
  attachments: Array.isArray(e.attachments) ? e.attachments.map((a: any) => a.fileName) : [],
});

export const eventService = {
  getAll: async (params?: Record<string, unknown>) => {
    const res = await apiClient.get('/events', { params });
    const raw = res.data?.data || res.data;
    if (Array.isArray(raw?.items)) {
      return { ...raw, items: raw.items.map(mapBackendEventToUi) };
    }
    return raw;
  },

  getById: async (id: string) => {
    const res = await apiClient.get(`/events/${id}`);
    return res.data?.data || res.data;
  },

  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/events', toEventPayload(payload));
    return res.data?.data || res.data;
  },

  update: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.patch(`/events/${id}`, toEventPayload(payload));
    return res.data?.data || res.data;
  },

  remove: async (id: string) => {
    const res = await apiClient.delete(`/events/${id}`);
    return res.data?.data || res.data;
  },

  getFormOptions: async (): Promise<EventFormOptions> => {
    const res = await apiClient.get('/events/form-options');
    return res.data?.data || res.data;
  },

  getOverviewStats: async (): Promise<EventOverviewStats> => {
    const res = await apiClient.get('/events/overview/stats');
    return res.data?.data || res.data;
  },

  getTodayEvents: async () => {
    const res = await apiClient.get('/events/overview/today');
    return res.data?.data || res.data;
  },

  getUpcomingEvents: async () => {
    const res = await apiClient.get('/events/overview/upcoming');
    return res.data?.data || res.data;
  },

  getImportantReminders: async () => {
    const res = await apiClient.get('/events/overview/reminders');
    return res.data?.data || res.data;
  },

  getRecentActivity: async () => {
    const res = await apiClient.get('/events/overview/activity');
    return res.data?.data || res.data;
  },
};
