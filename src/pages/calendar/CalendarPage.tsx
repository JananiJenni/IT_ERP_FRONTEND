import './CalendarPage.css';
import React, { useEffect, useMemo, useState } from 'react';
import { eventService } from '../../services/eventService';
import {
  App as AntdApp,
  Avatar,
  Badge,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Divider,
  Empty,
  Form,
  Input,
  Modal,
  Row,
  Select,
  Segmented,
  Space,
  Table,
  Tag,
  TimePicker,
  Tooltip,
  Typography,
  Upload,
} from 'antd';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  AlarmClock,
  ArrowDownRight,
  ArrowRight,
  Award,
  Bell,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Code2,
  DoorOpen,
  Eye,
  FileText,
  Filter,
  Flag,
  LayoutDashboard,
  Link2,
  ListChecks,
  MapPin,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  Video,
  X,
} from 'lucide-react';
import dayjs, { Dayjs } from 'dayjs';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppNotification } from '../../context/NotificationContext';
import { safeStorage } from '../../utils/safeStorage';
import {
  CalendarCategory,
  CalendarEvent,
  CalendarPriority,
  CalendarScope,
  CalendarStatus,
  createSeedCalendarEvents,
} from './calendarData';

const { Title, Text } = Typography;

type SectionKey = 'overview' | 'calendar' | 'meetings' | 'projects' | 'tasks' | 'people' | 'clients' | 'development' | 'company' | 'reminders' | 'resources';
type CalendarView = 'Day' | 'Week' | 'Month' | 'Agenda';

const STORAGE_KEY = 'erp_it_calendar_events_v1';
const DAY_START_HOUR = 8;
const DAY_END_HOUR = 20;
const HOUR_HEIGHT = 58;

const SECTIONS: Array<{ key: SectionKey; label: string; icon: LucideIcon }> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'calendar', label: 'Calendar', icon: CalendarDays },
  { key: 'meetings', label: 'Meetings', icon: Users },
  { key: 'projects', label: 'Projects', icon: BriefcaseBusiness },
  { key: 'tasks', label: 'Tasks & activity', icon: ListChecks },
  { key: 'people', label: 'HR & people', icon: Award },
  { key: 'clients', label: 'Clients', icon: Building2 },
  { key: 'development', label: 'IT development', icon: Code2 },
  { key: 'company', label: 'Company events', icon: ShieldCheck },
  { key: 'reminders', label: 'Reminders', icon: Bell },
  { key: 'resources', label: 'Resources', icon: DoorOpen },
];

const CATEGORY_OPTIONS: CalendarCategory[] = [
  'Meeting', 'Project', 'Task', 'HR & People', 'Client', 'IT Development', 'Company', 'Reminder', 'Resource',
];
const SCOPE_OPTIONS: CalendarScope[] = [
  'All Events', 'My Events', 'Team Events', 'Department Events', 'Project Events', 'Client Events', 'Company Events',
];
const PRIORITY_OPTIONS: CalendarPriority[] = ['Low', 'Medium', 'High', 'Urgent'];
const MEETING_TYPES = [
  'Internal Meeting', 'Client Meeting', 'Project Review', 'Sprint Planning', 'Daily Stand-up',
  'Technical Discussion', 'Management Meeting', 'Interview',
];
const EVENT_TYPES = [
  ...MEETING_TYPES,
  'Project Kick-off', 'Project Milestone', 'Task Deadline', 'Employee Birthday', 'Work Anniversary',
  'Employee Leave', 'Public Holiday', 'Company Holiday', 'Training Session', 'Employee Onboarding',
  'Client Follow-up', 'Requirement Discussion', 'Proposal Submission', 'Contract Renewal',
  'Payment Due Alert', 'Client Demo', 'Development Schedule', 'Bug Fixing', 'QA Review',
  'Software Release', 'Deployment', 'Server Maintenance', 'Database Backup', 'Security Audit',
  'Company Meeting', 'Annual Day', 'Team Outing', 'Festival Celebration', 'Workshop',
  'Announcement', 'Conference Room Booking', 'Equipment Booking', 'Personal Reminder',
];

const SECTION_CATEGORIES: Partial<Record<SectionKey, CalendarCategory[]>> = {
  meetings: ['Meeting'],
  projects: ['Project'],
  tasks: ['Task'],
  people: ['HR & People'],
  clients: ['Client'],
  development: ['IT Development'],
  company: ['Company'],
  reminders: ['Reminder'],
  resources: ['Resource'],
};

const SECTION_COPY: Partial<Record<SectionKey, { title: string; description: string }>> = {
  meetings: { title: 'Meeting management', description: 'Plan internal, client and project conversations in one place.' },
  projects: { title: 'Project calendar', description: 'Track kick-offs, milestones, reviews and delivery dates.' },
  tasks: { title: 'Tasks & activity', description: 'Keep personal and team commitments moving on schedule.' },
  people: { title: 'HR & employee calendar', description: 'Coordinate leave, celebrations, training and onboarding.' },
  clients: { title: 'Client calendar', description: 'Stay ahead of client discussions, submissions and due dates.' },
  development: { title: 'IT development calendar', description: 'Coordinate sprints, releases, maintenance and quality reviews.' },
  company: { title: 'Company events', description: 'A shared schedule for company-wide moments and announcements.' },
  reminders: { title: 'Reminders & alerts', description: 'Review upcoming reminders and act on overdue items.' },
  resources: { title: 'Resource & room booking', description: 'Check room availability and manage shared equipment bookings.' },
};

const EVENT_TYPE_BY_CATEGORY: Record<CalendarCategory, string> = {
  Meeting: 'Internal Meeting',
  Project: 'Project Milestone',
  Task: 'Task Deadline',
  'HR & People': 'Employee Birthday',
  Client: 'Client Meeting',
  'IT Development': 'Development Schedule',
  Company: 'Company Meeting',
  Reminder: 'Personal Reminder',
  Resource: 'Conference Room Booking',
};

const toDateKey = (date: Dayjs) => date.format('YYYY-MM-DD');
const eventDateTime = (event: CalendarEvent) => `${event.date}T${event.startTime}`;
const categoryClass = (category: CalendarCategory) => category.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');

function routeToSection(pathname: string): SectionKey {
  const segment = pathname.split('/').filter(Boolean).at(-1) || 'calendar';
  if (segment === 'calendar' || segment === 'meetings' || segment === 'celebrations') {
    return segment === 'calendar' ? 'overview' : segment === 'celebrations' ? 'people' : 'meetings';
  }
  return SECTIONS.some((section) => section.key === segment) ? segment as SectionKey : 'overview';
}

function formatTime(time: string) {
  const [hour, minute] = time.split(':').map(Number);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const formattedHour = hour % 12 || 12;
  return `${formattedHour}:${String(minute).padStart(2, '0')} ${suffix}`;
}

function getWeekDates(date: Dayjs) {
  const start = date.startOf('week');
  return Array.from({ length: 7 }, (_, index) => start.add(index, 'day'));
}

function statusColor(status: CalendarStatus) {
  if (status === 'Completed' || status === 'Approved') return 'success';
  if (status === 'Overdue' || status === 'Cancelled') return 'error';
  if (status === 'In progress') return 'processing';
  if (status === 'Pending') return 'warning';
  return 'default';
}

function EventChip({
  event,
  compact = false,
  onClick,
  onDragStart,
}: {
  event: CalendarEvent;
  compact?: boolean;
  onClick: (event: CalendarEvent) => void;
  onDragStart?: (event: CalendarEvent) => void;
}) {
  return (
    <div
      className={`calendar-event-chip calendar-event-chip--${categoryClass(event.category)}${compact ? ' is-compact' : ''}`}
      draggable={Boolean(onDragStart)}
      role="button"
      tabIndex={0}
      title={`${event.startTime} · ${event.title}`}
      onClick={(clickEvent) => {
        clickEvent.stopPropagation();
        onClick(event);
      }}
      onKeyDown={(keyEvent) => {
        if (keyEvent.key === 'Enter' || keyEvent.key === ' ') onClick(event);
      }}
      onDragStart={(dragEvent) => {
        dragEvent.dataTransfer.setData('text/calendar-event', event.id);
        dragEvent.dataTransfer.effectAllowed = 'move';
        onDragStart?.(event);
      }}
    >
      <span className="calendar-event-chip__dot" />
      <span className="calendar-event-chip__time">{event.startTime}</span>
      <span className="calendar-event-chip__title">{event.title}</span>
    </div>
  );
}

function MiniEvent({ event, onClick }: { event: CalendarEvent; onClick: (event: CalendarEvent) => void }) {
  return (
    <button className="calendar-mini-event" type="button" onClick={() => onClick(event)}>
      <span className={`calendar-mini-event__marker calendar-mini-event__marker--${categoryClass(event.category)}`} />
      <span className="calendar-mini-event__main">
        <span className="calendar-mini-event__title">{event.title}</span>
        <span className="calendar-mini-event__meta">{formatTime(event.startTime)} <span>·</span> {event.eventType}</span>
      </span>
      <ArrowRight size={14} />
    </button>
  );
}

export const CalendarPage: React.FC = () => {
  const { modal } = AntdApp.useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const notifications = useAppNotification();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [section, setSection] = useState<SectionKey>(() => routeToSection(location.pathname));
  const [selectedDate, setSelectedDate] = useState<Dayjs>(() => dayjs());
  const [view, setView] = useState<CalendarView>('Month');
  const [scope, setScope] = useState<CalendarScope>('All Events');
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CalendarCategory | 'All categories'>('All categories');
  const [priorityFilter, setPriorityFilter] = useState<CalendarPriority | 'All priorities'>('All priorities');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailEvent, setDetailEvent] = useState<CalendarEvent | null>(null);
  const [departmentOptions, setDepartmentOptions] = useState<Array<{ id: string; name: string }>>([]);
  const [form] = Form.useForm<any>();
  const watchedVisibility = Form.useWatch('visibility', form);

  useEffect(() => {
    setSection(routeToSection(location.pathname));
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const [eventsRes, , formOpts] = await Promise.all([
          eventService.getAll({ search: searchText.trim() || undefined }),
          eventService.getOverviewStats(),
          eventService.getFormOptions(),
        ]);
        if (active && Array.isArray(eventsRes?.items)) {
          setEvents(eventsRes.items);
        }
        if (active && Array.isArray(formOpts?.departments)) {
          setDepartmentOptions(formOpts.departments);
        }
      } catch {
        // Keep existing state if backend is unreachable
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchText]);

  useEffect(() => {
    safeStorage.setItem(STORAGE_KEY, events);
  }, [events]);

  const todayKey = toDateKey(dayjs());
  const activeSection = SECTIONS.find((item) => item.key === section) || SECTIONS[0];
  const filteredEvents = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    return events.filter((event) => {
      const matchesScope = scope === 'All Events' || event.scope === scope;
      const matchesCategory = categoryFilter === 'All categories' || event.category === categoryFilter;
      const matchesPriority = priorityFilter === 'All priorities' || event.priority === priorityFilter;
      const matchesQuery = !query || [event.title, event.eventType, event.project, event.client, event.organizer, event.location]
        .some((value) => value.toLowerCase().includes(query));
      return matchesScope && matchesCategory && matchesPriority && matchesQuery;
    }).sort((a, b) => eventDateTime(a).localeCompare(eventDateTime(b)));
  }, [events, scope, categoryFilter, priorityFilter, searchText]);

  const monthDays = useMemo(() => {
    const firstDay = selectedDate.startOf('month').startOf('week');
    return Array.from({ length: 42 }, (_, index) => firstDay.add(index, 'day'));
  }, [selectedDate]);
  const weekDays = useMemo(() => getWeekDates(selectedDate), [selectedDate]);
  const eventCountToday = events.filter((event) => event.date === todayKey && event.status !== 'Cancelled').length;
  const upcomingMeetings = events.filter((event) => event.category === 'Meeting' && event.date >= todayKey && event.status !== 'Cancelled').length;
  const pendingTasks = events.filter((event) => event.category === 'Task' && ['Pending', 'In progress', 'Overdue'].includes(event.status)).length;
  const projectDeadlines = events.filter((event) => event.category === 'Project' && event.status !== 'Completed').length;
  const birthdays = events.filter((event) => event.eventType === 'Employee Birthday' && event.date >= todayKey).length;
  const overdueActivities = events.filter((event) => event.status === 'Overdue' || (event.date < todayKey && !['Completed', 'Cancelled'].includes(event.status))).length;
  const todayEvents = events.filter((event) => event.date === todayKey && event.status !== 'Cancelled');
  const nextEvents = events.filter((event) => event.date >= todayKey && event.status !== 'Cancelled').slice(0, 5);
  const reminders = events.filter((event) => event.category === 'Reminder' || event.status === 'Overdue' || event.priority === 'Urgent');

  const openCreate = (category: CalendarCategory = 'Meeting') => {
    setEditingId(null);
    form.resetFields();
    form.setFieldsValue({
      category,
      eventType: EVENT_TYPE_BY_CATEGORY[category],
      date: selectedDate,
      startTime: dayjs('10:00', 'HH:mm'),
      endTime: dayjs('11:00', 'HH:mm'),
      priority: 'Medium',
      reminder: '15 minutes before',
      recurrence: 'Does not repeat',
      visibility: 'Department',
      organizer: 'Maya Krishnan',
      participants: ['Maya Krishnan', 'Arun Kumar'],
      scope: 'Team Events',
    });
    setFormOpen(true);
  };

  const openEdit = (event: CalendarEvent) => {
    setDetailEvent(null);
    setEditingId(event.id);
    form.setFieldsValue({
      ...event,
      date: dayjs(event.date),
      startTime: dayjs(event.startTime, 'HH:mm'),
      endTime: dayjs(event.endTime, 'HH:mm'),
      attachments: event.attachments.map((name, index) => ({ uid: `${event.id}-${index}`, name, status: 'done' })),
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    form.resetFields();
  };

  const saveEvent = async (values: any) => {
    const existing = events.find((event) => event.id === editingId);
    const attachments = (values.attachments || [])
      .map((file: { name?: string; originFileObj?: { name?: string } }) => file.originFileObj?.name || file.name || '')
      .filter(Boolean);
    const nextEvent: CalendarEvent = {
      id: editingId || `EVT-${Date.now()}`,
      title: values.title.trim(),
      category: values.category,
      eventType: values.eventType,
      description: values.description || '',
      date: values.date.format('YYYY-MM-DD'),
      startTime: values.startTime.format('HH:mm'),
      endTime: values.endTime.format('HH:mm'),
      organizer: values.organizer || 'Maya Krishnan',
      participants: values.participants || [],
      departmentId: values.departmentId || undefined,
      department: departmentOptions.find((d) => d.id === values.departmentId)?.name || '',
      project: values.project || '',
      client: values.client || '',
      location: values.location || '',
      meetingLink: values.meetingLink || '',
      priority: values.priority,
      reminder: values.reminder,
      recurrence: values.recurrence,
      visibility: values.visibility,
      scope: values.scope,
      status: existing?.status || 'Scheduled',
      attachments,
    };
    try {
      if (existing) {
        await eventService.update(existing.id, nextEvent as unknown as Record<string, unknown>);
      } else {
        const created = await eventService.create(nextEvent as unknown as Record<string, unknown>);
        if (created?.id) nextEvent.id = created.id;
      }
      setEvents((current) => existing
        ? current.map((event) => event.id === existing.id ? nextEvent : event)
        : [nextEvent, ...current]);
      setSelectedDate(dayjs(nextEvent.date));
      closeForm();
      notifications.success(existing ? 'Event updated' : 'Event created');
    } catch (err: any) {
      notifications.error(err?.response?.data?.message || err?.message || 'Failed to save event');
    }
  };

  const deleteEvent = (event: CalendarEvent) => {
    modal.confirm({
      title: 'Delete this event?',
      content: `${event.title} will be removed from the calendar.`,
      okText: 'Delete event',
      okButtonProps: { danger: true },
      cancelText: 'Keep event',
      onOk: async () => {
        try {
          await eventService.remove(event.id);
          setEvents((current) => current.filter((item) => item.id !== event.id));
          setDetailEvent(null);
          notifications.success('Event deleted');
        } catch (err: any) {
          notifications.error(err?.response?.data?.message || err?.message || 'Failed to delete event');
        }
      },
    });
  };

  const cancelEvent = (event: CalendarEvent) => {
    modal.confirm({
      title: 'Cancel this event?',
      content: `${event.title} will remain visible as cancelled.`,
      okText: 'Cancel event',
      cancelText: 'Keep event',
      onOk: () => {
        setEvents((current) => current.map((item) => item.id === event.id ? { ...item, status: 'Cancelled' } : item));
        setDetailEvent(null);
        notifications.success('Event cancelled');
      },
    });
  };

  const changeTaskStatus = (event: CalendarEvent) => {
    const nextStatus: CalendarStatus = event.status === 'Completed' ? 'Pending' : 'Completed';
    setEvents((current) => current.map((item) => item.id === event.id ? { ...item, status: nextStatus } : item));
    notifications.success(nextStatus === 'Completed' ? 'Task marked complete' : 'Task reopened');
  };

  const moveEvent = (eventId: string, date: Dayjs) => {
    setEvents((current) => current.map((event) => event.id === eventId ? { ...event, date: toDateKey(date) } : event));
    notifications.success(`Event moved to ${date.format('D MMM')}`);
  };

  const navigateDate = (direction: -1 | 1) => {
    const unit = view === 'Day' ? 'day' : view === 'Week' ? 'week' : 'month';
    setSelectedDate((current) => current.add(direction, unit));
  };

  const navigateSection = (nextSection: SectionKey) => {
    setSection(nextSection);
  };

  const visibleEventsForDate = (date: Dayjs) => filteredEvents.filter((event) => event.date === toDateKey(date));
  const handleDrop = (dropEvent: React.DragEvent, date: Dayjs) => {
    dropEvent.preventDefault();
    const eventId = dropEvent.dataTransfer.getData('text/calendar-event');
    if (eventId) moveEvent(eventId, date);
  };

  const renderEventCard = (event: CalendarEvent) => (
    <EventChip key={event.id} event={event} onClick={setDetailEvent} onDragStart={() => undefined} />
  );

  const summaryMetrics: Array<{ label: string; value: number; note: string; icon: LucideIcon; tone: string; section: SectionKey }> = [
    { label: 'Total events', value: events.length, note: 'Across your calendar', icon: CalendarDays, tone: 'violet', section: 'calendar' },
    { label: "Today's events", value: eventCountToday, note: dayjs().format('dddd, D MMM'), icon: Clock3, tone: 'blue', section: 'calendar' },
    { label: 'Upcoming meetings', value: upcomingMeetings, note: 'Scheduled conversations', icon: Users, tone: 'green', section: 'meetings' },
    { label: 'Pending tasks', value: pendingTasks, note: 'Need your attention', icon: ListChecks, tone: 'amber', section: 'tasks' },
    { label: 'Project deadlines', value: projectDeadlines, note: 'Milestones ahead', icon: Flag, tone: 'rose', section: 'projects' },
    { label: 'Employee birthdays', value: birthdays, note: 'Coming up soon', icon: Award, tone: 'cyan', section: 'people' },
    { label: 'Overdue activities', value: overdueActivities, note: 'Review and follow up', icon: ArrowDownRight, tone: 'red', section: 'reminders' },
  ];

  const renderOverview = () => (
    <div className="calendar-overview">
      <div className="calendar-metric-grid">
        {summaryMetrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <button className="calendar-metric" key={metric.label} type="button" onClick={() => navigateSection(metric.section)}>
              <span className={`calendar-metric__icon calendar-metric__icon--${metric.tone}`}><Icon size={17} /></span>
              <span className="calendar-metric__body">
                <span className="calendar-metric__label">{metric.label}</span>
                <span className="calendar-metric__value">{metric.value}</span>
                <span className="calendar-metric__note">{metric.note}</span>
              </span>
              <ArrowRight className="calendar-metric__arrow" size={15} />
            </button>
          );
        })}
      </div>

      <div className="calendar-overview-grid">
        <Card className="calendar-panel calendar-panel--schedule" title={<PanelTitle icon={Clock3} title="Today's schedule" trailing={dayjs().format('D MMM')} />}>
          {todayEvents.length ? todayEvents.map((event) => <MiniEvent key={event.id} event={event} onClick={setDetailEvent} />) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nothing scheduled for today" />
          )}
          <Button type="link" className="calendar-panel__link" onClick={() => navigateSection('calendar')}>Open calendar <ArrowRight size={14} /></Button>
        </Card>
        <Card className="calendar-panel" title={<PanelTitle icon={CalendarDays} title="Upcoming events" trailing="Next up" />}>
          {nextEvents.length ? nextEvents.map((event) => <MiniEvent key={event.id} event={event} onClick={setDetailEvent} />) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No upcoming events" />
          )}
        </Card>
        <Card className="calendar-panel" title={<PanelTitle icon={Bell} title="Important reminders" trailing={`${reminders.length} alerts`} />}>
          {reminders.slice(0, 4).map((event) => <ReminderRow key={event.id} event={event} onClick={setDetailEvent} />)}
          {!reminders.length && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="You're all caught up" />}
          <Button type="link" className="calendar-panel__link" onClick={() => navigateSection('reminders')}>View reminders <ArrowRight size={14} /></Button>
        </Card>
        <Card className="calendar-panel" title={<PanelTitle icon={Activity} title="Recent activity" trailing="Latest" />}>
          {events.slice().sort((a, b) => eventDateTime(b).localeCompare(eventDateTime(a))).slice(0, 4).map((event) => (
            <button className="calendar-activity-row" key={event.id} type="button" onClick={() => setDetailEvent(event)}>
              <Avatar size={30} className="calendar-activity-row__avatar">{event.organizer.split(' ').map((part) => part[0]).slice(0, 2).join('')}</Avatar>
              <span className="calendar-activity-row__copy"><strong>{event.organizer}</strong><span>{event.title}</span></span>
              <span className="calendar-activity-row__date">{dayjs(event.date).format('D MMM')}</span>
            </button>
          ))}
        </Card>
      </div>
    </div>
  );

  const renderMonthView = () => (
    <div className="calendar-month-view">
      <div className="calendar-weekday-grid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span key={day}>{day}</span>)}
      </div>
      <div className="calendar-month-grid">
        {monthDays.map((date) => {
          const dayEvents = visibleEventsForDate(date);
          const isToday = date.isSame(dayjs(), 'day');
          return (
            <div
              key={toDateKey(date)}
              className={`calendar-month-cell${date.month() !== selectedDate.month() ? ' is-muted' : ''}${isToday ? ' is-today' : ''}${date.isSame(selectedDate, 'day') ? ' is-selected' : ''}`}
              onClick={() => setSelectedDate(date)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => handleDrop(event, date)}
            >
              <button className="calendar-month-cell__date" type="button" onClick={() => setSelectedDate(date)}>
                <span>{date.date()}</span>
              </button>
              <div className="calendar-month-cell__events">
                {dayEvents.slice(0, 3).map((event) => (
                  <EventChip key={event.id} event={event} compact onClick={setDetailEvent} onDragStart={() => undefined} />
                ))}
                {dayEvents.length > 3 && <button className="calendar-more-events" type="button" onClick={() => { setSelectedDate(date); setView('Day'); }}>+{dayEvents.length - 3} more</button>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderTimeGrid = (dates: Dayjs[]) => {
    const hours = Array.from({ length: DAY_END_HOUR - DAY_START_HOUR }, (_, index) => DAY_START_HOUR + index);
    const gridHeight = hours.length * HOUR_HEIGHT;
    return (
      <div className="calendar-time-scroll">
        <div className="calendar-time-header" style={{ gridTemplateColumns: `58px repeat(${dates.length}, minmax(150px, 1fr))` }}>
          <span />
          {dates.map((date) => (
            <button className={`calendar-time-day${date.isSame(dayjs(), 'day') ? ' is-today' : ''}`} key={toDateKey(date)} type="button" onClick={() => { setSelectedDate(date); setView('Day'); }}>
              <span>{date.format('ddd')}</span><strong>{date.format('D')}</strong>
            </button>
          ))}
        </div>
        <div className="calendar-time-body" style={{ gridTemplateColumns: `58px repeat(${dates.length}, minmax(150px, 1fr))`, height: gridHeight }}>
          <div className="calendar-time-axis">
            {hours.map((hour) => <span key={hour} style={{ height: HOUR_HEIGHT }}>{formatTime(`${String(hour).padStart(2, '0')}:00`)}</span>)}
          </div>
          {dates.map((date) => {
            const dateEvents = visibleEventsForDate(date);
            return (
              <div className="calendar-time-lane" key={toDateKey(date)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => handleDrop(event, date)}>
                {hours.map((hour) => <span className="calendar-time-hour" key={hour} style={{ top: (hour - DAY_START_HOUR) * HOUR_HEIGHT }} />)}
                {dateEvents.map((event) => {
                  const [startHour, startMinute] = event.startTime.split(':').map(Number);
                  const [endHour, endMinute] = event.endTime.split(':').map(Number);
                  const startMinutes = (startHour - DAY_START_HOUR) * 60 + startMinute;
                  const duration = Math.max(45, (endHour * 60 + endMinute) - (startHour * 60 + startMinute));
                  return (
                    <button
                      className={`calendar-time-event calendar-time-event--${categoryClass(event.category)}`}
                      key={event.id}
                      type="button"
                      draggable
                      style={{ top: Math.max(0, startMinutes / 60 * HOUR_HEIGHT), height: Math.max(42, duration / 60 * HOUR_HEIGHT - 4) }}
                      onClick={() => setDetailEvent(event)}
                      onDragStart={(dragEvent) => dragEvent.dataTransfer.setData('text/calendar-event', event.id)}
                    >
                      <strong>{event.title}</strong><span>{formatTime(event.startTime)} – {formatTime(event.endTime)}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderAgenda = () => {
    const upcoming = filteredEvents.filter((event) => event.date >= toDateKey(selectedDate) && event.status !== 'Cancelled').slice(0, 40);
    const grouped = upcoming.reduce<Record<string, CalendarEvent[]>>((groups, event) => {
      (groups[event.date] ||= []).push(event);
      return groups;
    }, {});
    return upcoming.length ? (
      <div className="calendar-agenda">
        {Object.entries(grouped).map(([date, dayEvents]) => (
          <section className="calendar-agenda-day" key={date}>
            <div className="calendar-agenda-day__heading"><strong>{dayjs(date).format('ddd')}</strong><span>{dayjs(date).format('D MMM YYYY')}</span></div>
            <div className="calendar-agenda-day__events">
              {dayEvents.map((event) => <MiniEvent key={event.id} event={event} onClick={setDetailEvent} />)}
            </div>
          </section>
        ))}
      </div>
    ) : <Empty className="calendar-empty-state" description="No events in this period" />;
  };

  const renderCalendar = () => (
    <div className="calendar-master">
      <div className="calendar-master-toolbar">
        <div className="calendar-date-controls">
          <div className="calendar-date-nav">
            <Button aria-label="Previous period" icon={<ChevronLeft size={17} />} onClick={() => navigateDate(-1)} />
            <Button aria-label="Next period" icon={<ChevronRight size={17} />} onClick={() => navigateDate(1)} />
          </div>
          <Button className="calendar-today-button" onClick={() => setSelectedDate(dayjs())}>Today</Button>
          <div className="calendar-current-date">
            <Title level={4}>{view === 'Day' ? selectedDate.format('D MMMM YYYY') : selectedDate.format('MMMM YYYY')}</Title>
            <DatePicker variant='borderless' value={selectedDate} onChange={(date) => date && setSelectedDate(date)} aria-label="Choose date" />
          </div>
        </div>
        <div className="calendar-view-switch">
          <Segmented options={['Day', 'Week', 'Month', 'Agenda']} value={view} onChange={(value) => setView(value as CalendarView)} />
        </div>
      </div>
      <div className="calendar-filter-toolbar">
        <Select className="calendar-scope-select" value={scope} options={SCOPE_OPTIONS.map((value) => ({ value, label: value }))} onChange={setScope} />
        <Input className="calendar-search" allowClear prefix={<Search size={16} />} placeholder="Search events, projects, people..." value={searchText} onChange={(event) => setSearchText(event.target.value)} />
        <Button className={filtersOpen ? 'is-active' : ''} icon={<Filter size={15} />} onClick={() => setFiltersOpen((open) => !open)}>Filters</Button>
        <Button type="primary" icon={<Plus size={16} />} onClick={() => openCreate()}>Create event</Button>
      </div>
      {filtersOpen && (
        <div className="calendar-filter-panel">
          <Select value={categoryFilter} options={[{ value: 'All categories', label: 'All categories' }, ...CATEGORY_OPTIONS.map((value) => ({ value, label: value }))]} onChange={setCategoryFilter} />
          <Select value={priorityFilter} options={[{ value: 'All priorities', label: 'All priorities' }, ...PRIORITY_OPTIONS.map((value) => ({ value, label: value }))]} onChange={setPriorityFilter} />
          <Button type="link" onClick={() => { setCategoryFilter('All categories'); setPriorityFilter('All priorities'); setScope('All Events'); }}>Clear filters</Button>
        </div>
      )}
      <div className="calendar-view-surface">
        {view === 'Month' && renderMonthView()}
        {view === 'Week' && renderTimeGrid(weekDays)}
        {view === 'Day' && renderTimeGrid([selectedDate])}
        {view === 'Agenda' && renderAgenda()}
      </div>
      <div className="calendar-legend">
        <span>Event types</span>
        {CATEGORY_OPTIONS.slice(0, 6).map((category) => <span key={category}><i className={`calendar-legend__dot calendar-legend__dot--${categoryClass(category)}`} />{category}</span>)}
      </div>
    </div>
  );

  const renderSectionTable = (currentSection: SectionKey) => {
    const allowedCategories = SECTION_CATEGORIES[currentSection] || [];
    const query = searchText.trim().toLowerCase();
    let rows = events.filter((event) => allowedCategories.includes(event.category));
    if (currentSection === 'projects') rows = events.filter((event) => event.category === 'Project' || Boolean(event.project));
    if (currentSection === 'clients') rows = events.filter((event) => event.category === 'Client' || Boolean(event.client));
    if (currentSection === 'reminders') rows = events.filter((event) => event.category === 'Reminder' || event.status === 'Overdue' || event.priority === 'Urgent');
    if (currentSection === 'company') rows = events.filter((event) => event.category === 'Company' || event.scope === 'Company Events');
    if (currentSection === 'meetings') rows = events.filter((event) => event.category === 'Meeting' || event.eventType.toLowerCase().includes('meeting'));
    rows = rows.filter((event) => !query || [event.title, event.eventType, event.project, event.client, event.organizer].some((value) => value.toLowerCase().includes(query)));
    rows.sort((a, b) => eventDateTime(a).localeCompare(eventDateTime(b)));

    const copy = SECTION_COPY[currentSection] || { title: 'Calendar', description: '' };
    const columns: any[] = [
      {
        title: currentSection === 'meetings' ? 'Meeting' : 'Event',
        dataIndex: 'title',
        render: (_: string, event: CalendarEvent) => (
          <button className="calendar-table-title" type="button" onClick={() => setDetailEvent(event)}>
            <span className={`calendar-table-title__dot calendar-table-title__dot--${categoryClass(event.category)}`} />
            <span><strong>{event.title}</strong><small>{event.eventType}</small></span>
          </button>
        ),
      },
      {
        title: 'Date & time',
        render: (_: unknown, event: CalendarEvent) => <span className="calendar-table-date">{dayjs(event.date).format('D MMM YYYY')}<small>{formatTime(event.startTime)} – {formatTime(event.endTime)}</small></span>,
      },
      {
        title: currentSection === 'meetings' ? 'Organizer & attendees' : 'Owner',
        render: (_: unknown, event: CalendarEvent) => <span className="calendar-table-owner"><strong>{event.organizer}</strong><small>{event.participants.length} participants</small></span>,
      },
      {
        title: currentSection === 'meetings' ? 'Meeting link' : 'Related to',
        render: (_: unknown, event: CalendarEvent) => event.meetingLink
          ? <a className="calendar-table-link" href={event.meetingLink} target="_blank" rel="noreferrer"><Video size={14} /> Join meeting</a>
          : <span className="calendar-table-related">{event.project || event.client || event.department || '—'}</span>,
      },
      { title: 'Status', dataIndex: 'status', render: (status: CalendarStatus) => <Tag color={statusColor(status)}>{status}</Tag> },
      {
        title: 'Actions',
        align: 'right',
        render: (_: unknown, event: CalendarEvent) => (
          <Space size={2} className="calendar-row-actions">
            {currentSection === 'tasks' && <Tooltip title={event.status === 'Completed' ? 'Reopen task' : 'Mark complete'}><Button type="text" aria-label="Toggle task completion" icon={event.status === 'Completed' ? <CheckCircle2 size={16} /> : <Check size={16} />} onClick={() => changeTaskStatus(event)} /></Tooltip>}
            <Tooltip title="View details"><Button type="text" aria-label="View event" icon={<Eye size={16} />} onClick={() => setDetailEvent(event)} /></Tooltip>
            <Tooltip title="Edit event"><Button type="text" aria-label="Edit event" icon={<Pencil size={16} />} onClick={() => openEdit(event)} /></Tooltip>
            <Tooltip title="Delete event"><Button type="text" danger aria-label="Delete event" icon={<Trash2 size={16} />} onClick={() => deleteEvent(event)} /></Tooltip>
          </Space>
        ),
      },
    ];

    return (
      <div className="calendar-list-page">
        <div className="calendar-list-heading">
          <div><Title level={4}>{copy.title}</Title><Text>{copy.description}</Text></div>
          <div className="calendar-list-tools">
            <Input allowClear prefix={<Search size={15} />} placeholder="Search this view" value={searchText} onChange={(event) => setSearchText(event.target.value)} />
            <Button type="primary" icon={<Plus size={16} />} onClick={() => openCreate(categoryForSection(currentSection))}>Create event</Button>
          </div>
        </div>

        {currentSection === 'reminders' && (
          <div className="calendar-reminder-summary">
            <div><span className="calendar-reminder-summary__icon is-red"><AlarmClock size={17} /></span><span><strong>{overdueActivities}</strong><small>Overdue notifications</small></span></div>
            <div><span className="calendar-reminder-summary__icon is-violet"><Bell size={17} /></span><span><strong>{reminders.filter((event) => event.date >= todayKey).length}</strong><small>Upcoming reminders</small></span></div>
            <div><span className="calendar-reminder-summary__icon is-amber"><FileText size={17} /></span><span><strong>{events.filter((event) => event.eventType.includes('Payment Due')).length}</strong><small>Payment alerts</small></span></div>
          </div>
        )}

        {currentSection === 'resources' && <ResourceAvailability events={events} selectedDate={selectedDate} onBook={() => openCreate('Resource')} />}

        <Card className="calendar-table-card">
          <Table<CalendarEvent>
            rowKey="id"
            columns={columns}
            dataSource={rows}
            pagination={{ pageSize: 8, showSizeChanger: true, showTotal: (total) => `${total} events` }}
            scroll={{ x: 900 }}
            locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No events match this view" /> }}
          />
        </Card>
      </div>
    );
  };

  return (
    <div className="calendar-module">
      <header className="calendar-page-header">
        <div>
          <div className="calendar-eyebrow"><span>WORKSPACE</span><span>/</span><span>CALENDAR & EVENTS</span></div>
          <Title level={2}>Calendar & Events</Title>
          <Text className="calendar-page-header__description">A shared view of your team's time, milestones and commitments.</Text>
        </div>
        <div className="calendar-header-actions">
          <Button className="calendar-header-date" icon={<CalendarDays size={15} />} onClick={() => navigateSection('calendar')}>{dayjs().format('ddd, D MMM')}</Button>
          <Button type="primary" icon={<Plus size={16} />} onClick={() => openCreate()}>Create event</Button>
        </div>
      </header>

      <nav className="calendar-module-nav" aria-label="Calendar sections">
        {SECTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <button className={`calendar-module-nav__item${section === item.key ? ' is-active' : ''}`} key={item.key} type="button" onClick={() => navigateSection(item.key)}>
              <Icon size={16} /><span>{item.label}</span>
              {item.key === 'reminders' && overdueActivities > 0 && <span className="calendar-nav-count">{overdueActivities}</span>}
            </button>
          );
        })}
      </nav>

      {section === 'overview' && renderOverview()}
      {section === 'calendar' && renderCalendar()}
      {!['overview', 'calendar'].includes(section) && renderSectionTable(section)}

      <Modal
        className="calendar-event-modal"
        title={<div className="calendar-modal-title"><span className="calendar-modal-title__icon"><CalendarDays size={18} /></span><span><strong>{editingId ? 'Edit event' : 'Create event'}</strong><small>Keep everyone in sync with the details</small></span></div>}
        open={formOpen}
        onCancel={closeForm}
        onOk={() => form.submit()}
        okText={editingId ? 'Save changes' : 'Create event'}
        cancelText="Cancel"
        width={840}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={saveEvent}
          onValuesChange={(changed) => {
            if (changed.category) form.setFieldValue('eventType', EVENT_TYPE_BY_CATEGORY[changed.category as CalendarCategory]);
          }}
        >
          <div className="calendar-form-section-title">Event details</div>
          <Row gutter={16}>
            <Col xs={24} md={15}><Form.Item name="title" label="Event title" rules={[{ required: true, whitespace: true, message: 'Enter an event title' }]}><Input placeholder="e.g. Sprint planning" maxLength={120} /></Form.Item></Col>
            <Col xs={24} md={9}><Form.Item name="category" label="Category" rules={[{ required: true }]}><Select options={CATEGORY_OPTIONS.map((value) => ({ value, label: value }))} /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="eventType" label="Event type" rules={[{ required: true }]}><Select showSearch options={EVENT_TYPES.map((value) => ({ value, label: value }))} /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="priority" label="Priority" rules={[{ required: true }]}><Select options={PRIORITY_OPTIONS.map((value) => ({ value, label: value }))} /></Form.Item></Col>
            <Col span={24}><Form.Item name="description" label="Description"><Input.TextArea rows={3} placeholder="Add context, agenda or notes" maxLength={1000} showCount /></Form.Item></Col>
          </Row>

          <div className="calendar-form-section-title">Date & time</div>
          <Row gutter={16}>
            <Col xs={24} md={8}><Form.Item name="date" label="Event date" rules={[{ required: true, message: 'Choose a date' }]}><DatePicker className="calendar-form-full" /></Form.Item></Col>
            <Col xs={12} md={8}><Form.Item name="startTime" label="Start time" rules={[{ required: true, message: 'Choose a start time' }]}><TimePicker className="calendar-form-full" format="HH:mm" minuteStep={5} /></Form.Item></Col>
            <Col xs={12} md={8}><Form.Item name="endTime" label="End time" dependencies={['startTime']} rules={[{ required: true, message: 'Choose an end time' }, ({ getFieldValue }) => ({ validator(_, value) { const start = getFieldValue('startTime'); if (!value || !start || value.isAfter(start)) return Promise.resolve(); return Promise.reject(new Error('End time must be after start time')); } })]}><TimePicker className="calendar-form-full" format="HH:mm" minuteStep={5} /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="organizer" label="Organizer" rules={[{ required: true, message: 'Enter an organizer' }]}><Input prefix={<UserRound size={15} />} placeholder="Name" /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="participants" label="Participants"><Select mode="tags" placeholder="Add people" options={['Maya Krishnan', 'Arun Kumar', 'Priya Nair', 'Karthik Subramanian', 'Product team'].map((value) => ({ value, label: value }))} /></Form.Item></Col>
          </Row>

          <div className="calendar-form-section-title">Context & reminders</div>
          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Form.Item
                name="departmentId"
                label="Department"
                dependencies={['visibility']}
                rules={[
                  ({ getFieldValue }) => ({
                    required: getFieldValue('visibility') === 'Department',
                    message: 'Department is required when visibility is Department',
                  }),
                ]}
              >
                <Select
                  allowClear={watchedVisibility !== 'Department'}
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select department"
                  options={departmentOptions.map((d) => ({ value: d.id, label: d.name }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}><Form.Item name="project" label="Related project"><Select allowClear showSearch options={['Atlas Platform', 'Northstar CRM', 'Customer Portal', 'ERP Modernization'].map((value) => ({ value, label: value }))} /></Form.Item></Col>
            <Col xs={24} md={8}><Form.Item name="client" label="Related client"><Select allowClear showSearch options={['Acme Digital', 'Northstar Group', 'Meridian Health', 'Zoho Corp'].map((value) => ({ value, label: value }))} /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="location" label="Meeting location"><Input prefix={<MapPin size={15} />} placeholder="Room or location" /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="meetingLink" label="Online meeting link"><Input prefix={<Link2 size={15} />} placeholder="https://" /></Form.Item></Col>
            <Col xs={24} md={8}><Form.Item name="reminder" label="Reminder"><Select options={['No reminder', 'At time of event', '5 minutes before', '15 minutes before', '30 minutes before', '1 hour before', '1 day before'].map((value) => ({ value, label: value }))} /></Form.Item></Col>
            <Col xs={24} md={8}><Form.Item name="recurrence" label="Recurrence"><Select options={['Does not repeat', 'Daily', 'Weekly', 'Monthly', 'Yearly', 'Custom'].map((value) => ({ value, label: value }))} /></Form.Item></Col>
            <Col xs={24} md={8}><Form.Item name="visibility" label="Visibility"><Select options={['Company', 'Department', 'Private'].map((value) => ({ value, label: value }))} /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="scope" label="Calendar audience"><Select options={SCOPE_OPTIONS.filter((value) => value !== 'All Events').map((value) => ({ value, label: value }))} /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="attachments" label="Attachments" valuePropName="fileList" getValueFromEvent={(uploadEvent) => Array.isArray(uploadEvent) ? uploadEvent : uploadEvent?.fileList}><Upload beforeUpload={() => false} multiple maxCount={5}><Button icon={<Plus size={14} />}>Add attachment</Button></Upload></Form.Item></Col>
          </Row>
        </Form>
      </Modal>

      <Modal
        className="calendar-detail-modal"
        title={<div className="calendar-detail-modal__heading"><span className={`calendar-detail-modal__dot calendar-detail-modal__dot--${detailEvent ? categoryClass(detailEvent.category) : 'meeting'}`} /><div><strong>{detailEvent?.title}</strong><small>{detailEvent?.eventType}</small></div></div>}
        open={Boolean(detailEvent)}
        onCancel={() => setDetailEvent(null)}
        footer={detailEvent ? [
          <Button key="delete" danger type="text" icon={<Trash2 size={15} />} onClick={() => deleteEvent(detailEvent)}>Delete</Button>,
          <Button key="cancel-event" onClick={() => cancelEvent(detailEvent)} disabled={detailEvent.status === 'Cancelled'}>Cancel event</Button>,
          <Button key="edit" type="primary" icon={<Pencil size={15} />} onClick={() => openEdit(detailEvent)}>Edit event</Button>,
        ] : null}
      >
        {detailEvent && <EventDetails event={detailEvent} />}
      </Modal>
    </div>
  );
};

function PanelTitle({ icon: Icon, title, trailing }: { icon: LucideIcon; title: string; trailing: string }) {
  return <div className="calendar-panel-title"><span><Icon size={16} />{title}</span><small>{trailing}</small></div>;
}

function ReminderRow({ event, onClick }: { event: CalendarEvent; onClick: (event: CalendarEvent) => void }) {
  const overdue = event.status === 'Overdue' || event.date < dayjs().format('YYYY-MM-DD');
  return (
    <button className="calendar-reminder-row" type="button" onClick={() => onClick(event)}>
      <span className={`calendar-reminder-row__icon${overdue ? ' is-overdue' : ''}`}><AlarmClock size={15} /></span>
      <span><strong>{event.title}</strong><small>{overdue ? 'Overdue' : dayjs(event.date).format('D MMM')} · {event.reminder}</small></span>
      <ChevronRight size={15} />
    </button>
  );
}

function ResourceAvailability({ events, selectedDate, onBook }: { events: CalendarEvent[]; selectedDate: Dayjs; onBook: () => void }) {
  const rooms = ['Conference Room 1', 'Conference Room 2', 'Training Room'];
  const bookings = events.filter((event) => event.category === 'Resource' && event.date === toDateKey(selectedDate));
  return (
    <div className="calendar-resource-overview">
      <div className="calendar-resource-overview__heading"><div><Text>Room availability</Text><strong>{selectedDate.format('ddd, D MMM')}</strong></div><Button icon={<Plus size={15} />} onClick={onBook}>Book a resource</Button></div>
      <div className="calendar-room-grid">
        {rooms.map((room, index) => {
          const busy = bookings.some((booking) => booking.location === room);
          return <div className="calendar-room-card" key={room}><span className={`calendar-room-card__icon${busy ? ' is-busy' : ''}`}><DoorOpen size={17} /></span><span><strong>{room}</strong><small>{index === 2 ? 'Training space · 18 seats' : `Meeting room · ${index ? '8' : '12'} seats`}</small></span><Tag color={busy ? 'warning' : 'success'}>{busy ? 'Partially booked' : 'Available'}</Tag></div>;
        })}
      </div>
    </div>
  );
}

function categoryForSection(section: SectionKey): CalendarCategory {
  if (section === 'projects') return 'Project';
  if (section === 'tasks') return 'Task';
  if (section === 'people') return 'HR & People';
  if (section === 'clients') return 'Client';
  if (section === 'development') return 'IT Development';
  if (section === 'company') return 'Company';
  if (section === 'reminders') return 'Reminder';
  if (section === 'resources') return 'Resource';
  return 'Meeting';
}

function EventDetails({ event }: { event: CalendarEvent }) {
  return (
    <div className="calendar-event-details">
      {event.description && <p className="calendar-event-details__description">{event.description}</p>}
      <Descriptions column={2} size="small" colon={false}>
        <Descriptions.Item label="Date"><span className="calendar-description-value"><CalendarDays size={14} />{dayjs(event.date).format('dddd, D MMMM YYYY')}</span></Descriptions.Item>
        <Descriptions.Item label="Time"><span className="calendar-description-value"><Clock3 size={14} />{formatTime(event.startTime)} – {formatTime(event.endTime)}</span></Descriptions.Item>
        <Descriptions.Item label="Organizer"><span className="calendar-description-value"><UserRound size={14} />{event.organizer}</span></Descriptions.Item>
        <Descriptions.Item label="Status"><Tag color={statusColor(event.status)}>{event.status}</Tag></Descriptions.Item>
        <Descriptions.Item label="Participants" span={2}><Avatar.Group max={{ count: 4, style: { color: '#2f5bea', backgroundColor: '#edf2ff' } }}>{event.participants.map((person) => <Avatar key={person} size="small">{person.split(' ').map((part) => part[0]).slice(0, 2).join('')}</Avatar>)}</Avatar.Group><span className="calendar-detail-participants">{event.participants.join(', ') || 'No participants added'}</span></Descriptions.Item>
        {event.department && <Descriptions.Item label="Department">{event.department}</Descriptions.Item>}
        {event.project && <Descriptions.Item label="Project">{event.project}</Descriptions.Item>}
        {event.client && <Descriptions.Item label="Client">{event.client}</Descriptions.Item>}
        {event.location && <Descriptions.Item label="Location"><span className="calendar-description-value"><MapPin size={14} />{event.location}</span></Descriptions.Item>}
        <Descriptions.Item label="Priority"><Tag color={event.priority === 'Urgent' ? 'error' : event.priority === 'High' ? 'warning' : 'default'}>{event.priority}</Tag></Descriptions.Item>
        <Descriptions.Item label="Reminder"><span className="calendar-description-value"><Bell size={14} />{event.reminder}</span></Descriptions.Item>
        <Descriptions.Item label="Recurrence">{event.recurrence}</Descriptions.Item>
        <Descriptions.Item label="Visibility">{event.visibility}</Descriptions.Item>
        {event.meetingLink && <Descriptions.Item label="Meeting link" span={2}><a className="calendar-table-link" href={event.meetingLink} target="_blank" rel="noreferrer"><Video size={14} /> Join meeting <Link2 size={13} /></a></Descriptions.Item>}
        {event.attachments.length > 0 && <Descriptions.Item label="Attachments" span={2}>{event.attachments.join(', ')}</Descriptions.Item>}
      </Descriptions>
    </div>
  );
}

export default CalendarPage;