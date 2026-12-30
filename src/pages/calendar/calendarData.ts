export type CalendarCategory =
  | 'Meeting'
  | 'Project'
  | 'Task'
  | 'HR & People'
  | 'Client'
  | 'IT Development'
  | 'Company'
  | 'Reminder'
  | 'Resource';

export type CalendarPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type CalendarStatus = 'Scheduled' | 'In progress' | 'Completed' | 'Pending' | 'Overdue' | 'Approved' | 'Cancelled';
export type CalendarScope =
  | 'All Events'
  | 'My Events'
  | 'Team Events'
  | 'Department Events'
  | 'Project Events'
  | 'Client Events'
  | 'Company Events';

export interface CalendarEvent {
  id: string;
  title: string;
  category: CalendarCategory;
  eventType: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  organizer: string;
  participants: string[];
  departmentId?: string;
  department: string;
  project: string;
  client: string;
  location: string;
  meetingLink: string;
  priority: CalendarPriority;
  reminder: string;
  recurrence: string;
  visibility: 'Company' | 'Department' | 'Private';
  scope: Exclude<CalendarScope, 'All Events'>;
  status: CalendarStatus;
  attachments: string[];
}

const localDateAtOffset = (offset: number) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const makeEvent = (
  id: string,
  title: string,
  category: CalendarCategory,
  dayOffset: number,
  startTime: string,
  endTime: string,
  options: Partial<CalendarEvent> = {},
): CalendarEvent => ({
  id,
  title,
  category,
  eventType: category,
  description: '',
  date: localDateAtOffset(dayOffset),
  startTime,
  endTime,
  organizer: 'Maya Krishnan',
  participants: ['Maya Krishnan', 'Arun Kumar'],
  department: 'Engineering',
  project: '',
  client: '',
  location: 'Conference Room 2',
  meetingLink: '',
  priority: 'Medium',
  reminder: '15 minutes before',
  recurrence: 'Does not repeat',
  visibility: 'Department',
  scope: 'Team Events',
  status: 'Scheduled',
  attachments: [],
  ...options,
});

export const createSeedCalendarEvents = (): CalendarEvent[] => [
  makeEvent('EVT-1001', 'Daily product stand-up', 'Meeting', 0, '09:30', '10:00', {
    eventType: 'Daily Stand-up', scope: 'My Events', priority: 'High', location: 'Engineering Pod',
  }),
  makeEvent('EVT-1002', 'Platform code review', 'IT Development', 0, '11:00', '11:45', {
    eventType: 'Code Review', project: 'Atlas Platform', scope: 'Project Events', status: 'In progress',
  }),
  makeEvent('EVT-1003', 'Review sprint backlog', 'Task', 0, '14:00', '15:00', {
    eventType: 'Assigned Task', priority: 'High', status: 'Pending', scope: 'My Events',
  }),
  makeEvent('EVT-1004', 'Finalize API integration', 'Task', -2, '16:00', '17:00', {
    eventType: 'Task Deadline', priority: 'Urgent', status: 'Overdue', scope: 'My Events',
  }),
  makeEvent('EVT-1005', 'Northstar project review', 'Meeting', 1, '10:30', '11:30', {
    eventType: 'Project Review', project: 'Northstar CRM', priority: 'High', scope: 'Project Events',
  }),
  makeEvent('EVT-1006', 'Acme client discovery', 'Client', 2, '13:00', '14:00', {
    eventType: 'Client Meeting', client: 'Acme Digital', project: 'Customer Portal', scope: 'Client Events',
    location: 'Online', meetingLink: 'https://meet.example.com/acme-discovery',
  }),
  makeEvent('EVT-1007', 'Deployment readiness', 'Project', 3, '15:00', '16:00', {
    eventType: 'Project Milestone', project: 'Atlas Platform', priority: 'Urgent', scope: 'Project Events',
  }),
  makeEvent('EVT-1008', 'Priya Nair · Birthday', 'HR & People', 4, '09:00', '09:30', {
    eventType: 'Employee Birthday', scope: 'Department Events', status: 'Approved',
  }),
  makeEvent('EVT-1009', 'Monthly engineering all-hands', 'Company', 5, '15:00', '16:00', {
    eventType: 'Company Meeting', department: 'All departments', scope: 'Company Events',
    visibility: 'Company', location: 'Auditorium',
  }),
  makeEvent('EVT-1010', 'Sprint 24 planning', 'Meeting', 6, '10:00', '11:30', {
    eventType: 'Sprint Planning', project: 'Atlas Platform', scope: 'Project Events', priority: 'High',
  }),
  makeEvent('EVT-1011', 'QA sign-off · Release 2.8', 'IT Development', 7, '14:00', '15:00', {
    eventType: 'QA Review', project: 'Atlas Platform', scope: 'Project Events', status: 'Pending',
  }),
  makeEvent('EVT-1012', 'Quarterly security audit', 'IT Development', 9, '09:00', '12:00', {
    eventType: 'Security Audit', department: 'IT Operations', scope: 'Department Events', priority: 'Urgent',
  }),
  makeEvent('EVT-1013', 'Client proposal due', 'Client', 3, '17:00', '17:30', {
    eventType: 'Proposal Submission', client: 'Acme Digital', project: 'Customer Portal',
    scope: 'Client Events', priority: 'High', status: 'Pending',
  }),
  makeEvent('EVT-1014', 'Team room · Sprint planning', 'Resource', 6, '09:30', '12:00', {
    eventType: 'Conference Room Booking', location: 'Conference Room 1', scope: 'Department Events',
    status: 'Approved',
  }),
  makeEvent('EVT-1015', 'Work anniversary · Karthik', 'HR & People', 10, '09:00', '09:30', {
    eventType: 'Work Anniversary', scope: 'Company Events', visibility: 'Company',
  }),
  makeEvent('EVT-1016', 'Cloud foundations workshop', 'HR & People', 12, '13:00', '16:00', {
    eventType: 'Training Session', department: 'Engineering', scope: 'Department Events',
  }),
  makeEvent('EVT-1017', 'Invoice payment follow-up', 'Reminder', 1, '09:00', '09:15', {
    eventType: 'Payment Due Alert', client: 'Acme Digital', scope: 'Client Events', priority: 'High',
  }),
  makeEvent('EVT-1018', 'Customer portal delivery', 'Project', 14, '16:00', '17:00', {
    eventType: 'Final Delivery', client: 'Acme Digital', project: 'Customer Portal',
    scope: 'Project Events', priority: 'High',
  }),
];