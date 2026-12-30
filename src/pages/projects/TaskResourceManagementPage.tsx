import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Col,
  DatePicker,
  Drawer,
  Dropdown,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
  Upload,
} from 'antd';
import dayjs from 'dayjs';
import {
  Users,
  CheckSquare,
  Plus,
  Search,
  Edit3,
  Trash2,
  MessageSquare,
  LayoutGrid,
  List as ListIcon,
  Upload as UploadIcon,
  Paperclip,
  MoreVertical,
  Eye,
} from 'lucide-react';
import { ResourceAllocationPage } from './ResourceAllocationPage';
import { safeStorage } from '../../utils/safeStorage';
import { useAuth } from '../../context/AuthContext';
import { projectService, type BackendProject } from '../../services/projectService';
import { taskService } from '../../services/taskService';
import { milestoneService, type BackendMilestone } from '../../services/milestoneService';
import apiClient from '../../services/apiClient';

const { Title, Text } = Typography;

type TaskStatus = 'To Do' | 'In Progress' | 'Review' | 'Completed' | 'Blocked';
type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';

interface TaskComment {
  id: string;
  sender: string;
  text: string;
  timestamp: string;
}

interface TaskAttachment {
  id: string;
  name: string;
  type: string;
  size: string;
  uploadedAt: string;
  uploadedBy: string;
}

interface ItTask {
  id: string;
  projectId: string;
  projectName: string;
  module: string;
  title: string;
  type: string;
  description: string;
  priority: TaskPriority;
  teamName: string;
  assignee: string;
  assigneeEmail?: string;
  startDate: string;
  dueDate: string;
  estimatedHours: number;
  actualHours: number;
  status: TaskStatus;
  remarks?: string;
  attachments?: TaskAttachment[];
  comments: TaskComment[];
}

const ItTaskManagementSection: React.FC<{
  externalProjectId?: string;
  openCreateTrigger?: number;
  dbProjects?: BackendProject[];
  dbTasks?: any[];
  dbEmployees?: any[];
  onReload?: () => Promise<void>;
}> = ({
  externalProjectId,
  openCreateTrigger,
  dbProjects = [],
  dbTasks = [],
  dbEmployees = [],
  onReload,
}) => {
  const { message, modal } = AntdApp.useApp();
  const { user } = useAuth();
  const isEmployee = String(user?.role || '').toUpperCase() === 'EMPLOYEE';
  const currentUserEmail = (user?.email || '').trim().toLowerCase();
  const currentUserName = (user?.name || '').trim().toLowerCase();

  const opsData = safeStorage.getItem<{
    teams: Array<{ id: string; name: string; lead: string; members: string[] }>;
    projects: any[];
    tasks: ItTask[];
  }>('tech_erp_ops_hub_v1', {
    teams: [{ id: 'TM-1', name: 'Platform Engineering', lead: 'Arun Kumar', members: ['Arun Kumar', 'Vikram Seth', 'Divya Menon'] }],
    projects: [],
    tasks: [],
  });

  const allocations = safeStorage.getItem<any[]>('tech_erp_resource_allocations_v1', []);

  const [tasks, setTasks] = useState<ItTask[]>(() =>
    (opsData.tasks || []).map((t: any) => ({
      ...t,
      comments: t.comments || [],
      actualHours: t.actualHours ?? 0,
      estimatedHours: t.estimatedHours ?? 8,
    })),
  );

  React.useEffect(() => {
    const mapped: ItTask[] = (dbTasks || []).map((t: any) => ({
      id: t.id,
      projectId: t.projectId,
      projectName: t.project?.name || dbProjects.find((p) => p.id === t.projectId)?.name || '—',
      module: t.milestone?.name || '—',
      title: t.title || '',
      type: 'Feature',
      description: t.description || '',
      priority: (t.priority as TaskPriority) || 'Medium',
      teamName: (dbProjects.find((p) => p.id === t.projectId) as any)?.assignedTeam || '—',
      assignee: t.assignedEmployee
        ? `${t.assignedEmployee.firstName || ''} ${t.assignedEmployee.lastName || ''}`.trim()
        : 'Unassigned',
      assigneeEmail: t.assignedEmployee?.email || '',
      startDate: t.createdAt ? dayjs(t.createdAt).format('YYYY-MM-DD') : '',
      dueDate: t.dueDate ? dayjs(t.dueDate).format('YYYY-MM-DD') : '',
      estimatedHours: 8,
      actualHours: 0,
      status: t.status === 'Done' ? 'Completed' : (t.status as TaskStatus) || 'To Do',
      comments: [],
    }));
    setTasks(mapped);
  }, [dbTasks, dbProjects]);

  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [searchText, setSearchText] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(externalProjectId || opsData.projects[0]?.id || '');
  const [milestones, setMilestones] = useState<BackendMilestone[]>([]);

  React.useEffect(() => {
    if (!selectedProjectId) {
      setMilestones([]);
      return;
    }
    milestoneService
      .getAll(selectedProjectId)
      .then((list) => setMilestones(list))
      .catch(() => setMilestones([]));
  }, [selectedProjectId]);
  const [form] = Form.useForm();

  React.useEffect(() => {
    if (externalProjectId) {
      setSelectedProjectId(externalProjectId);
    }
  }, [externalProjectId]);

  React.useEffect(() => {
    if (openCreateTrigger && openCreateTrigger > 0 && externalProjectId) {
      setEditingTask(null);
      setSelectedProjectId(externalProjectId);
      form.resetFields();
      form.setFieldsValue({
        id: `TSK-${Math.floor(100 + Math.random() * 899)}`,
        projectId: externalProjectId,
        priority: 'Medium',
        type: 'Feature',
        status: 'To Do',
        estimatedHours: 8,
      });
      setIsModalOpen(true);
    }
  }, [openCreateTrigger, externalProjectId, form]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ItTask | null>(null);
  const [commentTask, setCommentTask] = useState<ItTask | null>(null);
  const [commentInput, setCommentInput] = useState('');
  const [taskAttachments, setTaskAttachments] = useState<TaskAttachment[]>([]);
  const watchedAssignee = Form.useWatch('assignee', form);

  const employeeDirectory = useMemo(() => {
    const emps = safeStorage.getItem<any[]>('tech_erp_employees_v1', []);
    const users = safeStorage.getItem<any[]>('tech_erp_users_v1', []);
    return [...emps, ...users];
  }, []);

  const getEmployeeInfo = (name?: string) => {
    if (!name) return null;
    const found = employeeDirectory.find((e) => e.name?.toLowerCase() === name.toLowerCase());
    const email = found?.officialEmail || found?.email || `${name.toLowerCase().replace(/\s+/g, '.')}@iterp.com`;
    return {
      name,
      empId: found?.empId || found?.id || 'EMP-101',
      designation: found?.designation || found?.role || 'Software Engineer',
      email,
    };
  };

  const selectedAssigneeInfo = useMemo(() => getEmployeeInfo(watchedAssignee), [watchedAssignee, employeeDirectory]);

  const persistTasks = (next: ItTask[]) => {
    setTasks(next);
    const cur = safeStorage.getItem<any>('tech_erp_ops_hub_v1', { teams: opsData.teams, projects: opsData.projects, tasks: [] });
    const updatedProjects = (cur.projects || []).map((p: any) => {
      const projTasks = next.filter((t) => t.projectId === p.id);
      if (projTasks.length === 0) return p;
      const done = projTasks.filter((t) => t.status === 'Completed').length;
      const progress = Math.round((done / projTasks.length) * 100);
      return {
        ...p,
        progress,
        status: progress === 100 ? 'Completed' : p.status === 'Not Started' && done > 0 ? 'In Progress' : p.status,
      };
    });
    safeStorage.setItem('tech_erp_ops_hub_v1', { ...cur, projects: updatedProjects, tasks: next });
    window.dispatchEvent(new Event('erp-ops-updated'));
  };

  const selectedProject = useMemo(
    () => opsData.projects.find((p) => p.id === selectedProjectId),
    [opsData.projects, selectedProjectId],
  );

  const eligibleEmployees = useMemo(() => {
    if (!selectedProject) return [];
    const projAlloc = allocations.filter(
      (a) => a.projectId === selectedProject.id && a.status !== 'Released',
    );
    if (projAlloc.length > 0) {
      return Array.from(new Set(projAlloc.map((a) => a.employeeName)));
    }
    const team = opsData.teams.find((t) => t.id === selectedProject.teamId);
    return selectedProject.members || team?.members || [];
  }, [selectedProject, allocations, opsData.teams]);

  const visibleTasks = useMemo(() => {
    if (!isEmployee) return tasks;
    return tasks.filter((t) => {
      const tEmail = (t.assigneeEmail || '').trim().toLowerCase();
      const tName = (t.assignee || '').trim().toLowerCase();
      if (currentUserEmail && tEmail) return tEmail === currentUserEmail;
      if (currentUserName && tName) return tName === currentUserName;
      return false;
    });
  }, [tasks, isEmployee, currentUserEmail, currentUserName]);

  const filteredTasks = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return visibleTasks.filter((t) => {
      if (selectedProjectId && t.projectId !== selectedProjectId) return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (q && !t.id.toLowerCase().includes(q) && !t.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [visibleTasks, searchText, selectedProjectId, statusFilter, priorityFilter]);

  const isOverdue = (t: ItTask) =>
    t.status !== 'Completed' && t.dueDate && dayjs(t.dueDate).isBefore(dayjs(), 'day');

  const kpis = useMemo(
    () => ({
      total: visibleTasks.length,
      todo: visibleTasks.filter((t) => t.status === 'To Do').length,
      inProgress: visibleTasks.filter((t) => t.status === 'In Progress').length,
      review: visibleTasks.filter((t) => t.status === 'Review').length,
      completed: visibleTasks.filter((t) => t.status === 'Completed').length,
      blocked: visibleTasks.filter((t) => t.status === 'Blocked').length,
      overdue: visibleTasks.filter(isOverdue).length,
    }),
    [visibleTasks],
  );

  const openCreateModal = () => {
    setEditingTask(null);
    setTaskAttachments([]);
    const defaultProj = opsData.projects[0];
    setSelectedProjectId(defaultProj?.id || '');
    form.resetFields();
    form.setFieldsValue({
      id: `TSK-${Math.floor(100 + Math.random() * 899)}`,
      projectId: defaultProj?.id,
      priority: 'Medium',
      type: 'Feature',
      status: 'To Do',
      estimatedHours: 8,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (t: ItTask) => {
    setEditingTask(t);
    setTaskAttachments(t.attachments || []);
    setSelectedProjectId(t.projectId);
    form.setFieldsValue({
      ...t,
      startDate: t.startDate ? dayjs(t.startDate) : undefined,
      dueDate: t.dueDate ? dayjs(t.dueDate) : undefined,
    });
    setIsModalOpen(true);
  };

  const handleSaveTask = async (values: any) => {
    if (values.dueDate && values.startDate && dayjs(values.dueDate).isBefore(dayjs(values.startDate), 'day')) {
      message.error('Due Date must be on or after Start Date.');
      return;
    }
    try {
      const payload: any = {
        projectId: values.projectId || selectedProjectId,
        milestoneId: values.milestoneId || undefined,
        assignedEmployeeId: values.assignedEmployeeId || undefined,
        title: values.title,
        description: values.description || undefined,
        priority: values.priority || 'Medium',
        startDate: values.startDate ? dayjs(values.startDate).format('YYYY-MM-DD') : undefined,
        dueDate: values.dueDate ? dayjs(values.dueDate).format('YYYY-MM-DD') : undefined,
        module: values.module || undefined,
        taskType: values.type || undefined,
        estimatedHours: values.estimatedHours !== undefined ? Number(values.estimatedHours) : undefined,
        remarks: values.remarks || undefined,
      };
      if (editingTask) {
        const saved = await taskService.update(editingTask.id, payload);
        if (saved.emailWarning) {
          message.warning(saved.emailWarning);
        } else {
          message.success('Task updated');
        }
      } else {
        const saved = await taskService.create(payload);
        if (saved.emailWarning) {
          message.warning(saved.emailWarning);
        } else {
          message.success('Task created and assigned');
        }
      }
      setIsModalOpen(false);
      await onReload?.();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to save task';
      message.error(Array.isArray(msg) ? msg.join(', ') : msg);
    }
  };

  const handleAddComment = () => {
    if (!commentTask || !commentInput.trim()) return;
    const newComment: TaskComment = {
      id: `CMT-${Date.now()}`,
      sender: localStorage.getItem('erp_it_active_role') || 'Project Manager',
      text: commentInput.trim(),
      timestamp: dayjs().format('DD MMM YYYY, hh:mm A'),
    };
    const updated = tasks.map((t) =>
      t.id === commentTask.id ? { ...t, comments: [...t.comments, newComment] } : t,
    );
    persistTasks(updated);
    setCommentTask({ ...commentTask, comments: [...commentTask.comments, newComment] });
    setCommentInput('');
  };

  return (
    <div>
      {/* Summary Cards */}
      <Row gutter={[14, 14]} style={{ marginBottom: 16 }}>
        {[
          { label: 'Total Tasks', val: kpis.total, color: '#1D4ED8', iconBg: '#2563EB', bg: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', border: '#BFDBFE', icon: '✓' },
          { label: 'In Progress', val: kpis.inProgress, color: '#6D28D9', iconBg: '#7C3AED', bg: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)', border: '#DDD6FE', icon: '◷', trend: '+0%' },
          { label: 'Completed', val: kpis.completed, color: '#047857', iconBg: '#10B981', bg: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)', border: '#A7F3D0', icon: '✔', trend: '+0%' },
          { label: 'Overdue', val: kpis.overdue, color: '#BE123C', iconBg: '#EF4444', bg: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 100%)', border: '#FECDD3', icon: '!', trend: '+60%' },
        ].map((k) => (
          <Col xs={12} sm={6} key={k.label}>
            <Card
              variant="borderless"
              style={{ borderRadius: 16, background: k.bg, border: `1px solid ${k.border}`, boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)' }}
              styles={{ body: { padding: '14px 18px', background: k.bg, borderRadius: 16 } }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    background: k.iconBg,
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: 16,
                    flexShrink: 0,
                    boxShadow: '0 4px 10px rgba(15, 23, 42, 0.14)',
                  }}
                >
                  {k.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#475569' }}>{k.label}</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 2 }}>
                    <div style={{ fontSize: 26, fontWeight: 800, color: '#0F172A', lineHeight: 1.15 }}>{k.val}</div>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: k.color }}>↗ {k.trend}</span>
                  </div>
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Toolbar */}
      <Card variant="borderless" style={{ borderRadius: 14, border: '1px solid #E2E8F0', marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <Space wrap>
            <Input
              placeholder="Search Task ID or Title..."
              prefix={<Search size={14} color="#94A3B8" />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{ width: 220, borderRadius: 8 }}
            />
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              style={{ width: 140 }}
              options={['ALL', 'To Do', 'In Progress', 'Review', 'Completed', 'Blocked'].map((s) => ({
                value: s,
                label: s === 'ALL' ? 'All Statuses' : s,
              }))}
            />
            <Select
              value={priorityFilter}
              onChange={setPriorityFilter}
              style={{ width: 140 }}
              options={['ALL', 'Low', 'Medium', 'High', 'Critical'].map((p) => ({
                value: p,
                label: p === 'ALL' ? 'All Priorities' : p,
              }))}
            />
          </Space>
          {!isEmployee && (
            <Space>
              <Button type="primary" icon={<Plus size={14} />} disabled={dbProjects.length === 0} onClick={openCreateModal}>
                Create Task
              </Button>
            </Space>
          )}
        </div>

        <Row gutter={[12, 12]}>
          {([
            { status: 'To Do', bg: '#FCE7F3', dot: '#EC4899', titleColor: '#9D174D', tagColor: 'magenta', emptySub: 'All caught up!' },
            { status: 'In Progress', bg: '#FFEDD5', dot: '#F97316', titleColor: '#9A3412', tagColor: 'orange', emptySub: 'Good work! 🎉' },
            { status: 'Review', bg: '#E0F2FE', dot: '#0EA5E9', titleColor: '#075985', tagColor: 'blue', emptySub: 'Nothing to review yet' },
            { status: 'Completed', bg: '#EDE9FE', dot: '#8B5CF6', titleColor: '#5B21B6', tagColor: 'purple', emptySub: 'Great job!' },
          ] as const).map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.status);
            return (
              <Col xs={24} md={12} lg={6} key={col.status}>
                <div style={{ background: col.bg, borderRadius: 16, padding: 12, minHeight: 300 }}>
                  <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: col.titleColor }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: col.dot }} />
                      {col.status}
                    </span>
                    <Tag color={col.tagColor} style={{ margin: 0, fontWeight: 700, borderRadius: 10 }}>{colTasks.length}</Tag>
                  </div>
                  {colTasks.length === 0 ? (
                    <Empty
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                      description={
                        <div>
                          <div style={{ fontWeight: 700, color: '#475569' }}>No tasks</div>
                          <div style={{ fontSize: 11.5, color: '#64748B' }}>{col.emptySub}</div>
                        </div>
                      }
                    />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {colTasks.map((t) => {
                        const pct = t.status === 'Completed' ? 100 : t.status === 'Review' ? 85 : t.status === 'In Progress' ? 50 : 0;
                        return (
                          <Card key={t.id} size="small" style={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                              <Tag color={t.priority === 'Critical' || t.priority === 'High' ? 'red' : t.priority === 'Medium' ? 'gold' : 'cyan'} style={{ margin: 0, fontSize: 10.5, borderRadius: 6, fontWeight: 700 }}>
                                {t.priority}
                              </Tag>
                              <Space size={4}>
                                <span style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B' }}>{t.id}</span>
                                <Dropdown
                                  trigger={['click']}
                                  menu={{
                                    items: [
                                      {
                                        key: 'view',
                                        icon: <Eye size={14} color="#2563EB" />,
                                        label: <span style={{ fontWeight: 600 }}>View Task Details</span>,
                                        onClick: () => setCommentTask(t),
                                      },
                                      {
                                        key: 'edit',
                                        icon: <Edit3 size={14} color="#7C3AED" />,
                                        label: <span style={{ fontWeight: 600 }}>Edit Task</span>,
                                        onClick: () => openEditModal(t),
                                      },
                                      {
                                        key: 'status',
                                        icon: <CheckSquare size={14} color="#059669" />,
                                        label: <span style={{ fontWeight: 600 }}>Change Status</span>,
                                        children: (
                                          [
                                            { st: 'To Do' as TaskStatus, dot: '#EC4899' },
                                            { st: 'In Progress' as TaskStatus, dot: '#F97316' },
                                            { st: 'Review' as TaskStatus, dot: '#0EA5E9' },
                                            { st: 'Completed' as TaskStatus, dot: '#8B5CF6' },
                                          ]
                                        ).map(({ st, dot }) => ({
                                          key: `st-${st}`,
                                          label: (
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                                              <span style={{ width: 7, height: 7, borderRadius: '50%', background: dot }} />
                                              {st}
                                            </span>
                                          ),
                                          onClick: () => {
                                            persistTasks(tasks.map((x) => (x.id === t.id ? { ...x, status: st } : x)));
                                            message.success(`Task ${t.id} moved to ${st}`);
                                          },
                                        })),
                                      },
                                      {
                                        key: 'attach',
                                        icon: <Paperclip size={14} color="#D97706" />,
                                        label: <span style={{ fontWeight: 600 }}>Attach Files</span>,
                                        onClick: () => openEditModal(t),
                                      },
                                      { type: 'divider' },
                                      {
                                        key: 'delete',
                                        danger: true,
                                        icon: <Trash2 size={14} />,
                                        label: <span style={{ fontWeight: 600 }}>Delete Task</span>,
                                        onClick: () => {
                                          modal.confirm({
                                            title: `Delete ${t.id}?`,
                                            content: `Are you sure you want to delete "${t.title}"?`,
                                            okText: 'Confirm Delete',
                                            okButtonProps: { danger: true },
                                            onOk: () => {
                                              persistTasks(tasks.filter((x) => x.id !== t.id));
                                              message.success(`Deleted ${t.id}`);
                                            },
                                          });
                                        },
                                      },
                                    ],
                                  }}
                                >
                                  <Button type="text" size="small" icon={<MoreVertical size={14} color="#64748B" />} style={{ padding: '0 4px', height: 22 }} />
                                </Dropdown>
                              </Space>
                            </div>
                            <div style={{ fontWeight: 700, fontSize: 13, color: '#0F172A', marginBottom: 4 }}>{t.title}</div>
                            {t.description && (
                              <div style={{ fontSize: 11.5, color: '#64748B', marginBottom: 8, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                {t.description}
                              </div>
                            )}
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748B', marginBottom: 3 }}>
                              <span>Progress</span>
                              <strong style={{ color: '#0F172A' }}>{pct}%</strong>
                            </div>
                            <div style={{ height: 5, borderRadius: 4, background: '#E2E8F0', overflow: 'hidden', marginBottom: 8 }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: '#0D9488', borderRadius: 4 }} />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: '#64748B' }}>
                              <Tag color={col.tagColor} style={{ margin: 0, borderRadius: 10 }}>{t.assignee}</Tag>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                <span><Paperclip size={11} /> {(t.attachments || []).length}</span>
                                <span><MessageSquare size={11} /> {t.comments.length}</span>
                              </span>
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </div>
              </Col>
            );
          })}
        </Row>
      </Card>

      {/* Task Creation / Edit Modal */}
      <Modal
        title={editingTask ? `Edit Task — ${editingTask.id}` : 'Create & Assign Project Task'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.submit()}
        okText={editingTask ? 'Update Task' : 'Create Task'}
        width={680}
      >
        <Form form={form} layout="vertical" onFinish={handleSaveTask}>
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item label="Task ID" name="id">
                <Input readOnly style={{ background: '#F8FAFC', fontWeight: 700 }} />
              </Form.Item>
            </Col>
            <Col span={16}>
              <Form.Item label="Project Name" name="projectId" rules={[{ required: true, message: 'Select a project' }]}>
                <Select
                  placeholder="Select Project"
                  onChange={(val) => {
                    setSelectedProjectId(val);
                    form.setFieldsValue({ assignedEmployeeId: undefined, assigneeEmail: undefined, milestoneId: undefined });
                  }}
                  options={dbProjects.map((p) => ({
                    value: p.id,
                    label: p.code ? `${p.code} - ${p.name}` : p.name,
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          {selectedProject && (
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 12, borderRadius: 8 }}
              title={`Project: ${selectedProject.name} • Team: ${selectedProject.teamName || 'Assigned Team'} • Manager: ${selectedProject.manager || '—'}`}
            />
          )}

          {eligibleEmployees.length === 0 && selectedProject && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 12, borderRadius: 8 }}
              title="No employees allocated to this project. Please complete Resource Allocation first."
            />
          )}

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Task Title" name="title" rules={[{ required: true }]}>
                <Input placeholder="e.g. Implement OAuth2 Login" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Module / Deliverable" name="module">
                <Input placeholder="e.g. Authentication Module" />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Milestone" name="milestoneId">
                <Select
                  allowClear
                  placeholder="Optional milestone"
                  options={milestones.map((m) => ({ value: m.id, label: m.name }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={8}>
              <Form.Item label="Assigned Employee" name="assignedEmployeeId" rules={[{ required: true, message: 'Select an employee' }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select Employee"
                  onChange={(empId) => {
                    const emp = dbEmployees.find((e) => e.id === empId);
                    form.setFieldsValue({ assigneeEmail: emp?.email || '' });
                  }}
                  options={dbEmployees.map((e) => ({
                    value: e.id,
                    label: `${e.employeeCode} - ${e.firstName} ${e.lastName}`.trim(),
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                label="Employee Email ID"
                name="assigneeEmail"
              >
                <Input readOnly placeholder="Auto-filled from employee" style={{ background: '#F8FAFC' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="Task Type" name="type">
                <Select options={['Feature', 'Bug Fix', 'Enhancement', 'Testing', 'Documentation'].map((v) => ({ value: v, label: v }))} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={8}>
              <Form.Item label="Start Date" name="startDate" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="Due Date" name="dueDate" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="Estimated Hours" name="estimatedHours" rules={[{ required: true }]}>
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={6}>
              <Form.Item label="Priority" name="priority">
                <Select options={['Low', 'Medium', 'High', 'Critical'].map((v) => ({ value: v, label: v }))} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="Status" name="status">
                <Select
                  disabled={!!editingTask && !isEmployee}
                  options={['To Do', 'In Progress', 'Review', 'Completed', 'Blocked'].map((v) => ({ value: v, label: v }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Remarks" name="remarks">
                <Input placeholder="Optional task notes..." />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="Task Description"
            name="description"
            rules={[{ required: true, message: 'Please enter a task description' }]}
          >
            <Input.TextArea rows={2} placeholder="Task acceptance criteria and details..." />
          </Form.Item>

          {selectedAssigneeInfo && (
            <div style={{ marginBottom: 14, padding: '10px 12px', borderRadius: 10, background: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: 12 }}>
              <Text strong style={{ color: '#0F172A' }}>Assigned Employee Details:</Text>{' '}
              <span>{selectedAssigneeInfo.name} ({selectedAssigneeInfo.empId}) • {selectedAssigneeInfo.designation} • </span>
              <Text strong style={{ color: '#2563EB' }}>{selectedAssigneeInfo.email}</Text>
            </div>
          )}

          <div style={{ marginTop: 8 }}>
            <Text strong style={{ display: 'block', marginBottom: 6 }}>Task Attachments &amp; Documents</Text>
            <Upload.Dragger
              disabled
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.zip"
              showUploadList={false}
              beforeUpload={(file) => {
                if (file.size > 10 * 1024 * 1024) {
                  message.error(`${file.name} exceeds 10 MB limit.`);
                  return Upload.LIST_IGNORE;
                }
                if (taskAttachments.some((a) => a.name === file.name)) {
                  message.warning(`${file.name} is already attached.`);
                  return Upload.LIST_IGNORE;
                }
                setTaskAttachments((prev) => [
                  ...prev,
                  {
                    id: `ATT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    name: file.name,
                    type: file.type || file.name.split('.').pop()?.toUpperCase() || 'FILE',
                    size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                    uploadedAt: dayjs().format('DD MMM YYYY'),
                    uploadedBy: localStorage.getItem('erp_it_active_role') || 'Project Manager',
                  },
                ]);
                return false;
              }}
            >
              <p style={{ margin: 0, color: '#2563EB' }}><UploadIcon size={18} /></p>
              <p style={{ margin: '4px 0 0', fontSize: 12.5, fontWeight: 600, color: '#94A3B8' }}>Not supported yet</p>
            </Upload.Dragger>
            {taskAttachments.length > 0 && (
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {taskAttachments.map((f) => (
                  <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: 12 }}>
                    <span>
                      <Paperclip size={12} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                      <strong>{f.name}</strong> <Text type="secondary">({f.size} • {f.uploadedAt} • {f.uploadedBy})</Text>
                    </span>
                    <Button size="small" danger type="text" icon={<Trash2 size={13} />} onClick={() => setTaskAttachments((prev) => prev.filter((x) => x.id !== f.id))} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </Form>
      </Modal>

      {/* Task Comments Drawer */}
      <Drawer
        title={commentTask ? `Task Discussion — ${commentTask.id}: ${commentTask.title}` : 'Task Discussion'}
        open={!!commentTask}
        onClose={() => setCommentTask(null)}
        size="default"
      >
        {commentTask && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
            <div>
              {/* Assignee & Official Email Card */}
              <div
                style={{
                  marginBottom: 18,
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      background: '#2563EB',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: 13,
                    }}
                  >
                    {(commentTask.assignee || 'E').slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: '#64748B' }}>Assignee</div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: '#0F172A' }}>{commentTask.assignee}</div>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Official Email</div>
                  <div style={{ fontWeight: 700, fontSize: 12.5, color: '#2563EB' }}>
                    {commentTask.assigneeEmail || getEmployeeInfo(commentTask.assignee)?.email}
                  </div>
                </div>
              </div>

              {(commentTask.attachments || []).length > 0 && (
                <div style={{ marginBottom: 14 }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>Attachments:</Text>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    {(commentTask.attachments || []).map((att) => (
                      <Tag key={att.id} color="blue" icon={<Paperclip size={11} style={{ marginRight: 4 }} />}>
                        {att.name} ({att.size})
                      </Tag>
                    ))}
                  </div>
                </div>
              )}

              {/* Comments List / Empty State */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                {commentTask.comments.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '36px 16px' }}>
                    <div style={{ width: 52, height: 52, borderRadius: 16, background: '#EFF6FF', color: '#2563EB', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
                      <MessageSquare size={24} />
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 15, color: '#0F172A' }}>No comments yet</div>
                    <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>Be the first to share your thoughts on this task</div>
                  </div>
                ) : (
                  commentTask.comments.map((c) => (
                    <div key={c.id} style={{ padding: '10px 12px', borderRadius: 12, background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: '#64748B', marginBottom: 4 }}>
                        <strong style={{ color: '#0F172A' }}>{c.sender}</strong>
                        <span>{c.timestamp}</span>
                      </div>
                      <div style={{ fontSize: 13 }}>{c.text}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Bottom Composer */}
            <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: 12 }}>
              <Space.Compact style={{ width: '100%' }}>
                <Input
                  prefix={<Paperclip size={14} color="#64748B" />}
                  placeholder="Add a comment or attach a file..."
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  onPressEnter={handleAddComment}
                  style={{ borderRadius: '10px 0 0 10px' }}
                />
                <Button type="primary" onClick={handleAddComment} style={{ borderRadius: '0 10px 10px 0', fontWeight: 700 }}>
                  Post
                </Button>
              </Space.Compact>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};

export const TaskResourceManagementPage: React.FC = () => {
  const { message } = AntdApp.useApp();
  const [searchParams] = useSearchParams();
  const highlightProjectId = searchParams.get('projectId') || '';
  const { user } = useAuth();
  const isEmployee = String(user?.role || '').toUpperCase() === 'EMPLOYEE';
  const [activeTab, setActiveTab] = useState<'projects' | 'assignment'>('projects');
  const [assignedProjectId, setAssignedProjectId] = useState<string>(highlightProjectId);
  const [projectFilter, setProjectFilter] = useState<string>(highlightProjectId || 'ALL');
  const [teamFilter, setTeamFilter] = useState<string>('ALL');
  const [openCreateTrigger, setOpenCreateTrigger] = useState(0);
  const [projSearch, setProjSearch] = useState('');
  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, taskRes, empRes] = await Promise.all([
        projectService.getAll({ limit: 100 }),
        isEmployee ? taskService.getMyTasks() : taskService.getAll().catch(() => []),
        apiClient.get<{ data?: any[] } | any[]>('/employees?limit=200').catch(() => ({ data: [] })),
      ]);
      setProjects(projRes.items ?? []);
      setTasks(Array.isArray(taskRes) ? taskRes : []);
      const empRaw = empRes.data;
      setEmployees(Array.isArray(empRaw) ? empRaw : empRaw?.data ?? []);
    } catch {
      message.error('Failed to load projects and tasks');
    } finally {
      setLoading(false);
    }
  }, [isEmployee]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const topFilteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (projectFilter !== 'ALL' && p.id !== projectFilter) return false;
      if (teamFilter !== 'ALL' && ((p as any).assignedTeam || '') !== teamFilter) return false;
      return true;
    });
  }, [projects, projectFilter, teamFilter]);

  const topFilteredTasks = useMemo(() => {
    const allowedProjectIds = new Set(topFilteredProjects.map((p) => p.id));
    return tasks.filter((t) => allowedProjectIds.has(t.projectId));
  }, [tasks, topFilteredProjects]);

  const topStats = useMemo(() => {
    const norm = (s?: string | null) => (s ?? '').trim().toLowerCase();
    const isCompleted = (s?: string | null) => {
      const n = norm(s);
      return n === 'done' || n === 'completed';
    };
    const isToDo = (s?: string | null) => {
      const n = norm(s);
      return n === 'to do' || n === 'todo' || n === '';
    };
    const isInProgress = (s?: string | null) => {
      const n = norm(s);
      return n === 'in progress' || n === 'in_progress';
    };
    const today = dayjs();
    let todo = 0;
    let inProgress = 0;
    let completed = 0;
    let overdue = 0;
    for (const t of topFilteredTasks) {
      if (isCompleted(t.status)) {
        completed += 1;
      } else {
        if (isToDo(t.status)) todo += 1;
        else if (isInProgress(t.status)) inProgress += 1;
        if (t.dueDate && dayjs(t.dueDate).isBefore(today, 'day')) {
          overdue += 1;
        }
      }
    }
    return {
      totalProjects: topFilteredProjects.length,
      totalTasks: topFilteredTasks.length,
      todo,
      inProgress,
      completed,
      overdue,
    };
  }, [topFilteredProjects, topFilteredTasks]);

  const filteredProjects = useMemo(() => {
    const q = projSearch.trim().toLowerCase();
    return topFilteredProjects
      .filter((p) => {
        if (!q) return true;
        return (
          p.name?.toLowerCase().includes(q) ||
          ((p as any).code || '')?.toLowerCase().includes(q) ||
          ((p as any).projectId || p.id)?.toLowerCase().includes(q) ||
          p.client?.name?.toLowerCase().includes(q)
        );
      })
      .map((p) => ({
        ...p,
        displayId: (p as any).code || (p as any).projectId || '—',
        clientName: p.client?.name || '—',
        teamName: (p as any).assignedTeam || '—',
        manager: (p as any).manager
          ? `${(p as any).manager.firstName || ''} ${(p as any).manager.lastName || ''}`.trim() || '—'
          : '—',
        teamLeader: (p as any).teamLeader
          ? `${(p as any).teamLeader.firstName || ''} ${(p as any).teamLeader.lastName || ''}`.trim() || '—'
          : '—',
        startDateFmt: p.startDate ? dayjs(p.startDate).format('DD-MM-YYYY') : '—',
        endDateFmt: (p as any).endDate ? dayjs((p as any).endDate).format('DD-MM-YYYY') : '—',
      }));
  }, [topFilteredProjects, projSearch]);

  return (
    <div style={{ padding: '4px 2px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              boxShadow: '0 6px 14px rgba(37, 99, 235, 0.25)',
            }}
          >
            <CheckSquare size={20} />
          </div>
          <div>
            <Title level={3} style={{ margin: 0, fontWeight: 800, color: '#0F172A' }}>
              Task Management
            </Title>
            <Text style={{ fontSize: 13, color: '#64748B' }}>
              Manage project tasks, employee assignments and delivery progress.
            </Text>
          </div>
        </div>
        <Space wrap>
          <Select
            value={projectFilter}
            style={{ width: 170 }}
            options={[
              { value: 'ALL', label: 'All Projects' },
              ...projects.map((p) => ({ value: p.id, label: p.code ? `${p.code} — ${p.name}` : p.name })),
            ]}
            onChange={(val) => {
              setProjectFilter(val);
              if (val !== 'ALL') {
                setAssignedProjectId(val);
              }
            }}
          />
          <Select
            value={teamFilter}
            style={{ width: 155 }}
            options={[
              { value: 'ALL', label: 'All Teams' },
              ...Array.from(new Set(projects.map((p: any) => p.assignedTeam).filter(Boolean))).map((t) => ({
                value: t,
                label: t,
              })),
            ]}
            onChange={(val) => setTeamFilter(val)}
          />
          <Tag color="green" style={{ padding: '5px 14px', borderRadius: 20, fontWeight: 700, fontSize: 12.5, margin: 0 }}>
            IT Projects
          </Tag>
        </Space>
      </div>

      {/* Stat Cards */}
      <Row gutter={[14, 14]} style={{ marginBottom: 16 }}>
        {[
          { label: 'Total Projects', val: topStats.totalProjects, iconBg: '#0EA5E9', bg: 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%)', border: '#BAE6FD', icon: '◫' },
          { label: 'Total Tasks', val: topStats.totalTasks, iconBg: '#2563EB', bg: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', border: '#BFDBFE', icon: '✓' },
          { label: 'To Do', val: topStats.todo, iconBg: '#64748B', bg: 'linear-gradient(135deg, #F8FAFC 0%, #F1F5F9 100%)', border: '#CBD5E1', icon: '○' },
          { label: 'In Progress', val: topStats.inProgress, iconBg: '#7C3AED', bg: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)', border: '#DDD6FE', icon: '◷' },
          { label: 'Completed', val: topStats.completed, iconBg: '#10B981', bg: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)', border: '#A7F3D0', icon: '✔' },
          { label: 'Overdue', val: topStats.overdue, iconBg: '#EF4444', bg: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 100%)', border: '#FECDD3', icon: '!' },
        ].map((k) => (
          <Col xs={12} sm={8} lg={4} key={k.label}>
            <Card
              variant="borderless"
              style={{ borderRadius: 16, background: k.bg, border: `1px solid ${k.border}`, boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)' }}
              styles={{ body: { padding: '14px 16px', background: k.bg, borderRadius: 16 } }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    background: k.iconBg,
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: 15,
                    flexShrink: 0,
                    boxShadow: '0 4px 10px rgba(15, 23, 42, 0.14)',
                  }}
                >
                  {k.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{k.label}</div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#0F172A', lineHeight: 1.15, marginTop: 2 }}>{k.val}</div>
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Tabs
        activeKey={activeTab}
        onChange={(k) => setActiveTab(k as 'projects' | 'assignment')}
        size="large"
        items={[
          {
            key: 'projects',
            label: `Projects (${filteredProjects.length})`,
            children: (
              <Card variant="borderless" style={{ borderRadius: 14, border: '1px solid #E2E8F0' }}>
                <div style={{ marginBottom: 14 }}>
                  <Input
                    placeholder="Search projects by Name or ID..."
                    prefix={<Search size={14} color="#94A3B8" />}
                    value={projSearch}
                    onChange={(e) => setProjSearch(e.target.value)}
                    style={{ width: 280, borderRadius: 8 }}
                  />
                </div>
                <Table
                  className="deep-purple-table"
                  loading={loading}
                  rowKey="id"
                  dataSource={filteredProjects}
                  pagination={{ pageSize: 8 }}
                  scroll={{ x: 'max-content' }}
                  columns={[
                    {
                      title: 'Project ID',
                      dataIndex: 'displayId',
                      key: 'id',
                      render: (id: string, p: any) => (
                        <Space>
                          <Text strong style={{ color: '#2563EB', whiteSpace: 'nowrap' }}>{id}</Text>
                          {p.id === highlightProjectId && <Tag color="green">New</Tag>}
                        </Space>
                      ),
                    },
                    { title: 'Project Name', dataIndex: 'name', key: 'name', render: (n: string) => <strong>{n}</strong> },
                    { title: 'Client Name', dataIndex: 'clientName', key: 'clientName' },
                    { title: 'Assigned Team', dataIndex: 'teamName', key: 'teamName', render: (t: string) => <Tag color="blue">{t || '—'}</Tag> },
                    { title: 'Project Manager', dataIndex: 'manager', key: 'manager' },
                    { title: 'Team Leader', dataIndex: 'teamLeader', key: 'teamLeader' },
                    { title: 'Start Date', dataIndex: 'startDateFmt', key: 'startDate' },
                    { title: 'End Date', dataIndex: 'endDateFmt', key: 'endDate' },
                    {
                      title: 'Status',
                      dataIndex: 'status',
                      key: 'status',
                      render: (s: string) => <Tag color={s === 'COMPLETED' ? 'green' : 'blue'}>{s || '—'}</Tag>,
                    },
                    {
                      title: 'Tasks',
                      key: 'taskCount',
                      render: (_: any, p: any) => tasks.filter((t: any) => t.projectId === p.id).length,
                    },
                    ...(!isEmployee
                      ? [
                          {
                            title: 'Actions',
                            key: 'actions',
                            render: (_: any, p: any) => (
                              <Button
                                type="primary"
                                size="small"
                                onClick={() => {
                                  setAssignedProjectId(p.id);
                                  setActiveTab('assignment');
                                  setOpenCreateTrigger((n) => n + 1);
                                }}
                              >
                                Assign
                              </Button>
                            ),
                          },
                        ]
                      : []),
                  ]}
                />
              </Card>
            ),
          },
          {
            key: 'assignment',
            label: 'Task Assignment',
            children: (
              <ItTaskManagementSection
                externalProjectId={assignedProjectId}
                openCreateTrigger={openCreateTrigger}
                dbProjects={topFilteredProjects}
                dbTasks={topFilteredTasks}
                dbEmployees={employees}
                onReload={loadData}
              />
            ),
          },
        ]}
      />
    </div>
  );
};

export default TaskResourceManagementPage;
