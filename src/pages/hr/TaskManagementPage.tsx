import React, { useState, useMemo, useEffect } from 'react';
import {
  Card,
  Table,
  Button,
  Tag,
  Space,
  Typography,
  Modal,
  Form,
  Input,
  Select,
  Tabs,
  Row,
  Col,
  Statistic,
  DatePicker,
  Progress,
  message,
  Tooltip,
  Badge,
  InputNumber,
  Divider,
  Avatar,
  Upload,
  Timeline,
  Checkbox,
  Alert,
} from 'antd';
import {
  CheckSquare,
  Clock,
  AlertTriangle,
  Download,
  Plus,
  Users,
  Calendar,
  Flag,
  MessageSquare,
  Search,
  CheckCircle2,
  Send,
  Mail,
  Paperclip,
  Eye,
  Play,
  Pause,
  RotateCcw,
  ShieldCheck,
  Building,
  HelpCircle,
  FileText,
  Filter,
  ArrowRight,
  TrendingUp,
  XCircle,
  Check,
} from 'lucide-react';
import dayjs from 'dayjs';
import { PageHeader } from '../../components';
import { useAuth } from '../../context/AuthContext';
import {
  UniversalTaskItem,
  TaskPriority,
  TaskStatus,
  TaskQueryItem,
  TaskQueryMessage,
  TaskChecklistItem,
  INITIAL_UNIVERSAL_TASKS,
} from '../../mock/taskCommunicationStore';

const { Text, Title, Paragraph } = Typography;

const STORAGE_KEY = 'erp_universal_tasks_master_v1';

export const TaskManagementPage: React.FC = () => {
  // Master Tasks State
  const [tasks, setTasks] = useState<UniversalTaskItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : INITIAL_UNIVERSAL_TASKS;
    } catch {
      return INITIAL_UNIVERSAL_TASKS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      console.warn('Storage sync failed for tasks', e);
    }
  }, [tasks]);

  // Current view role: HR/Manager Master View vs Employee Self View
  const { user } = useAuth();
  let activeRole = user?.role || '';
  try {
    const r = localStorage.getItem('erp_it_active_role');
    if (r) activeRole = r;
  } catch {}
  const isEmployeeRole = activeRole.trim().toLowerCase() === 'employee';

  const [viewRole, setViewRole] = useState<'manager' | 'employee'>(() => (isEmployeeRole ? 'employee' : 'manager'));
  const [currentEmpEmail, setCurrentEmpEmail] = useState(() => {
    if (user?.email && tasks.some((t) => t.assignedToEmail === user.email)) return user.email;
    return 'janani@gmail.com';
  });
  const [currentEmpName, setCurrentEmpName] = useState(() => {
    if (user?.email && tasks.some((t) => t.assignedToEmail === user.email) && user?.name) return user.name;
    return 'Janani (EMP-001)';
  });

  useEffect(() => {
    if (isEmployeeRole && viewRole !== 'employee') {
      setViewRole('employee');
    }
  }, [isEmployeeRole, viewRole]);

  // Filters state
  const [activeTab, setActiveTab] = useState<'all' | 'my' | 'in_progress' | 'review' | 'completed' | 'overdue' | 'queries'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<UniversalTaskItem | null>(null);

  // Query raising & reply state
  const [isRaiseQueryModalOpen, setIsRaiseQueryModalOpen] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');

  // Manager Review Modal state
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewActionType, setReviewActionType] = useState<'Approve' | 'Revision'>('Approve');
  const [reviewComments, setReviewComments] = useState('');

  // Forms
  const [createForm] = Form.useForm();
  const [queryForm] = Form.useForm();
  const [progressForm] = Form.useForm();
  const [isUpdateProgressModalOpen, setIsUpdateProgressModalOpen] = useState(false);

  // --------------------------------------------------------------------------
  // SUMMARY METRICS (HR & MANAGER VIEW)
  // --------------------------------------------------------------------------
  const metrics = useMemo(() => {
    const total = tasks.length;
    const assigned = tasks.filter((t) => t.status === 'Assigned' || t.status === 'Accepted').length;
    const notStarted = tasks.filter((t) => t.progressPercent === 0 && t.status !== 'Completed').length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const onHold = tasks.filter((t) => t.status === 'On Hold').length;
    const pendingReview = tasks.filter((t) => t.status === 'Submitted for Review').length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    const overdue = tasks.filter((t) => t.status !== 'Completed' && dayjs(t.dueDate).isBefore(dayjs(), 'day')).length;

    let openQueriesCount = 0;
    tasks.forEach((t) => {
      openQueriesCount += (t.queries || []).filter((q) => q.status !== 'Resolved').length;
    });

    return {
      total,
      assigned,
      notStarted,
      inProgress,
      onHold,
      pendingReview,
      completed,
      overdue,
      openQueriesCount,
    };
  }, [tasks]);

  // Employee Specific Metrics
  const employeeMetrics = useMemo(() => {
    const myTasks = tasks.filter((t) => t.assignedToEmail === currentEmpEmail);
    const total = myTasks.length;
    const newAssigned = myTasks.filter((t) => t.status === 'Assigned').length;
    const inProgress = myTasks.filter((t) => t.status === 'In Progress').length;
    const pendingReview = myTasks.filter((t) => t.status === 'Submitted for Review').length;
    const completed = myTasks.filter((t) => t.status === 'Completed').length;
    const overdue = myTasks.filter((t) => t.status !== 'Completed' && dayjs(t.dueDate).isBefore(dayjs(), 'day')).length;

    return {
      total,
      newAssigned,
      inProgress,
      pendingReview,
      completed,
      overdue,
    };
  }, [tasks, currentEmpEmail]);

  // --------------------------------------------------------------------------
  // FILTERED TASKS
  // --------------------------------------------------------------------------
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      // Role scoping: Employee only sees assigned tasks
      if (viewRole === 'employee' && t.assignedToEmail !== currentEmpEmail) {
        return false;
      }

      // Search matching
      const matchSearch =
        t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.taskId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.assignedToName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.projectName.toLowerCase().includes(searchTerm.toLowerCase());

      // Department & Priority Filters
      const matchDept = deptFilter === 'ALL' || t.department === deptFilter;
      const matchPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;
      const matchStatus = statusFilter === 'ALL' || t.status === statusFilter;

      // Tab filtering
      let matchTab = true;
      if (activeTab === 'my') matchTab = t.assignedToEmail === currentEmpEmail;
      else if (activeTab === 'in_progress') matchTab = t.status === 'In Progress';
      else if (activeTab === 'review') matchTab = t.status === 'Submitted for Review';
      else if (activeTab === 'completed') matchTab = t.status === 'Completed';
      else if (activeTab === 'overdue') matchTab = t.status !== 'Completed' && dayjs(t.dueDate).isBefore(dayjs(), 'day');
      else if (activeTab === 'queries') matchTab = (t.queries || []).some((q) => q.status !== 'Resolved');

      return matchSearch && matchDept && matchPriority && matchStatus && matchTab;
    });
  }, [tasks, viewRole, currentEmpEmail, searchTerm, deptFilter, priorityFilter, statusFilter, activeTab]);

  // --------------------------------------------------------------------------
  // ACTIONS: CREATE & ASSIGN TASK (WITH GMAIL ALERT)
  // --------------------------------------------------------------------------
  const handleCreateTask = (values: any) => {
    const newTaskId = `TSK-2026-${Math.floor(100 + Math.random() * 900)}`;

    // Build checklist
    const checklistItems: TaskChecklistItem[] = [];
    if (values.subtasks) {
      values.subtasks.split('\n').forEach((st: string, idx: number) => {
        if (st.trim()) {
          checklistItems.push({ id: `st-${idx}-${Date.now()}`, title: st.trim(), completed: false });
        }
      });
    }

    const newTask: UniversalTaskItem = {
      id: `TSK-INT-${Date.now()}`,
      taskId: newTaskId,
      title: values.title,
      description: values.description || 'Assigned via Universal ERP Task Management',
      projectName: values.projectName || 'General Operations',
      department: values.department || 'Executive Management',
      assignedBy: 'HR Director',
      assignedByEmail: 'hr@abctraders.com',
      assignedToId: values.assignedToEmpId || 'EMP-001',
      assignedToName: values.assignedToName || 'Janani',
      assignedToEmail: values.assignedToEmail || 'janani@gmail.com',
      startDate: values.dateRange ? values.dateRange[0].format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
      dueDate: values.dateRange ? values.dateRange[1].format('YYYY-MM-DD') : dayjs().add(3, 'day').format('YYYY-MM-DD'),
      priority: values.priority || 'Medium',
      status: values.saveAsDraft ? 'Assigned' : 'Assigned',
      estimatedHours: Number(values.estimatedHours) || 8,
      actualHoursSpent: 0,
      progressPercent: 0,
      taskCategory: values.taskCategory || 'Operational Task',
      instructions: values.instructions,
      dependencies: values.dependencies,
      checklist: checklistItems,
      attachments: [],
      queries: [],
      auditLogs: [
        {
          id: `log-${Date.now()}`,
          action: 'Task Created & Assigned',
          performedBy: 'HR Director',
          timestamp: dayjs().format('YYYY-MM-DD hh:mm A'),
          details: `Sent in-app notification & Gmail alert to ${values.assignedToEmail || 'janani@gmail.com'}`,
        },
      ],
    };

    setTasks([newTask, ...tasks]);
    message.success(
      `Task ${newTaskId} assigned to ${newTask.assignedToName}! In-app notification & Gmail sent to ${newTask.assignedToEmail}.`
    );
    setIsCreateModalOpen(false);
    createForm.resetFields();
  };

  // --------------------------------------------------------------------------
  // ACTIONS: EMPLOYEE STATUS TRANSITIONS
  // --------------------------------------------------------------------------
  const handleUpdateTaskStatus = (
    task: UniversalTaskItem,
    nextStatus: TaskStatus,
    progress = task.progressPercent,
    actionDesc = `Status transitioned to ${nextStatus}`
  ) => {
    const updated = tasks.map((t) => {
      if (t.id === task.id) {
        const newLog = {
          id: `log-${Date.now()}`,
          action: actionDesc,
          performedBy: currentEmpName,
          timestamp: dayjs().format('YYYY-MM-DD hh:mm A'),
        };
        return {
          ...t,
          status: nextStatus,
          progressPercent: nextStatus === 'Completed' ? 100 : progress,
          completedAt: nextStatus === 'Completed' ? dayjs().format('YYYY-MM-DD HH:mm') : t.completedAt,
          submittedAt: nextStatus === 'Submitted for Review' ? dayjs().format('YYYY-MM-DD HH:mm') : t.submittedAt,
          auditLogs: [newLog, ...(t.auditLogs || [])],
        };
      }
      return t;
    });

    setTasks(updated);
    if (selectedTask && selectedTask.id === task.id) {
      setSelectedTask(updated.find((u) => u.id === task.id) || null);
    }
    message.success(`Task ${task.taskId} updated to ${nextStatus}! Manager notified.`);
  };

  // Toggle Subtask Checklist
  const handleToggleChecklist = (task: UniversalTaskItem, checklistId: string) => {
    const updated = tasks.map((t) => {
      if (t.id === task.id) {
        const newChecklist = t.checklist.map((c) => (c.id === checklistId ? { ...c, completed: !c.completed } : c));
        const completedCount = newChecklist.filter((c) => c.completed).length;
        const autoProgress = Math.round((completedCount / (newChecklist.length || 1)) * 100);

        return {
          ...t,
          checklist: newChecklist,
          progressPercent: autoProgress,
        };
      }
      return t;
    });

    setTasks(updated);
    if (selectedTask && selectedTask.id === task.id) {
      setSelectedTask(updated.find((u) => u.id === task.id) || null);
    }
  };

  // Live real-time timer ticker (increments active running tasks every second)
  useEffect(() => {
    const interval = setInterval(() => {
      setTasks((prevTasks) => {
        let hasRunning = false;
        const mapped = prevTasks.map((t) => {
          if (t.isTimerRunning) {
            hasRunning = true;
            const currentSecs = (t.timerSeconds || 0) + 1;
            return {
              ...t,
              timerSeconds: currentSecs,
              actualHoursSpent: Number(((currentSecs / 3600) + (t.actualHoursSpent > 0 && !t.timerSeconds ? t.actualHoursSpent : 0)).toFixed(2)),
            };
          }
          return t;
        });

        if (hasRunning && selectedTask && selectedTask.isTimerRunning) {
          const updatedActive = mapped.find((m) => m.id === selectedTask.id);
          if (updatedActive) {
            setSelectedTask(updatedActive);
          }
        }

        return hasRunning ? mapped : prevTasks;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [selectedTask]);

  // Toggle Task Time Tracking with Pause Counter
  const handleToggleTimer = (task: UniversalTaskItem) => {
    const isNowStarting = !task.isTimerRunning;

    const updated = tasks.map((t) => {
      if (t.id === task.id) {
        const newPauseCount = !isNowStarting ? (t.pauseCount || 0) + 1 : (t.pauseCount || 0);

        return {
          ...t,
          isTimerRunning: isNowStarting,
          timerStartedAt: isNowStarting ? dayjs().format('HH:mm:ss') : t.timerStartedAt,
          timerStartTimestamp: isNowStarting ? Date.now() : t.timerStartTimestamp,
          pauseCount: newPauseCount,
          timerSeconds: t.timerSeconds || Math.round((t.actualHoursSpent || 0) * 3600),
          auditLogs: [
            {
              id: `log-${Date.now()}`,
              action: isNowStarting
                ? `Task Timer Started (Active Session)`
                : `Task Timer Paused (Pause #${newPauseCount})`,
              performedBy: currentEmpName,
              timestamp: dayjs().format('YYYY-MM-DD hh:mm:ss A'),
            },
            ...(t.auditLogs || []),
          ],
        };
      }
      return t;
    });

    setTasks(updated);
    if (selectedTask && selectedTask.id === task.id) {
      setSelectedTask(updated.find((u) => u.id === task.id) || null);
    }
    if (isNowStarting) {
      message.success(`Task timer started! Stopwatch is running live.`);
    } else {
      const pCount = (task.pauseCount || 0) + 1;
      message.warning(`Task timer paused! Total times paused: ${pCount}`);
    }
  };

  // --------------------------------------------------------------------------
  // ACTIONS: EMPLOYEE QUERY SYSTEM & THREADED COMMUNICATION
  // --------------------------------------------------------------------------
  const handleRaiseQuery = (values: any) => {
    if (!selectedTask) return;

    const newQueryId = `QRY-2026-${Math.floor(10 + Math.random() * 90)}`;
    const newQuery: TaskQueryItem = {
      id: `qid-${Date.now()}`,
      queryCode: newQueryId,
      taskId: selectedTask.taskId,
      taskTitle: selectedTask.title,
      empId: selectedTask.assignedToId,
      empName: selectedTask.assignedToName,
      empEmail: selectedTask.assignedToEmail,
      subject: values.subject,
      description: values.description,
      category: values.category || 'Task Clarification',
      priority: values.priority || 'Medium',
      status: 'Open',
      raisedAt: dayjs().format('YYYY-MM-DD hh:mm A'),
      messages: [
        {
          id: `m-${Date.now()}`,
          senderRole: 'Employee',
          senderName: currentEmpName,
          senderEmail: currentEmpEmail,
          timestamp: dayjs().format('YYYY-MM-DD hh:mm A'),
          message: values.description,
        },
      ],
    };

    const updated = tasks.map((t) => {
      if (t.id === selectedTask.id) {
        return {
          ...t,
          queries: [newQuery, ...(t.queries || [])],
          auditLogs: [
            {
              id: `log-${Date.now()}`,
              action: `Query Raised: ${values.subject}`,
              performedBy: currentEmpName,
              timestamp: dayjs().format('YYYY-MM-DD hh:mm A'),
            },
            ...(t.auditLogs || []),
          ],
        };
      }
      return t;
    });

    setTasks(updated);
    setSelectedTask(updated.find((u) => u.id === selectedTask.id) || null);
    message.success(`Query ${newQueryId} raised! Manager & Lead notified via in-app & Gmail alert.`);
    setIsRaiseQueryModalOpen(false);
    queryForm.resetFields();
  };

  // Send Threaded Reply
  const handleSendThreadedReply = (task: UniversalTaskItem, queryId: string) => {
    if (!replyMessage.trim()) return;

    const updated = tasks.map((t) => {
      if (t.id === task.id) {
        const updatedQueries = (t.queries || []).map((q) => {
          if (q.id === queryId) {
            const newMsg: TaskQueryMessage = {
              id: `msg-${Date.now()}`,
              senderRole: viewRole === 'manager' ? 'Manager' : 'Employee',
              senderName: viewRole === 'manager' ? 'HR Director / Lead' : currentEmpName,
              senderEmail: viewRole === 'manager' ? 'hr@abctraders.com' : currentEmpEmail,
              timestamp: dayjs().format('YYYY-MM-DD hh:mm A'),
              message: replyMessage,
            };
            return {
              ...q,
              status: viewRole === 'manager' ? ('Replied' as const) : ('In Discussion' as const),
              messages: [...q.messages, newMsg],
            };
          }
          return q;
        });

        return {
          ...t,
          queries: updatedQueries,
        };
      }
      return t;
    });

    setTasks(updated);
    if (selectedTask && selectedTask.id === task.id) {
      setSelectedTask(updated.find((u) => u.id === task.id) || null);
    }
    setReplyMessage('');
    message.success('Reply posted to discussion thread!');
  };

  // Resolve Query
  const handleResolveQuery = (task: UniversalTaskItem, queryId: string) => {
    const updated = tasks.map((t) => {
      if (t.id === task.id) {
        const updatedQueries = (t.queries || []).map((q) => {
          if (q.id === queryId) {
            return {
              ...q,
              status: 'Resolved' as const,
              resolvedAt: dayjs().format('YYYY-MM-DD hh:mm A'),
            };
          }
          return q;
        });
        return { ...t, queries: updatedQueries };
      }
      return t;
    });

    setTasks(updated);
    if (selectedTask && selectedTask.id === task.id) {
      setSelectedTask(updated.find((u) => u.id === task.id) || null);
    }
    message.success('Query marked as Resolved!');
  };

  // --------------------------------------------------------------------------
  // ACTIONS: MANAGER REVIEW & APPROVAL
  // --------------------------------------------------------------------------
  const handleManagerReviewSubmit = () => {
    if (!selectedTask) return;

    const isApprove = reviewActionType === 'Approve';
    const nextStatus: TaskStatus = isApprove ? 'Completed' : 'Revision Required';

    const updated = tasks.map((t) => {
      if (t.id === selectedTask.id) {
        const newLog = {
          id: `log-${Date.now()}`,
          action: isApprove ? 'Task Approved & Completed by Manager' : 'Revision Requested by Manager',
          performedBy: 'HR Director',
          timestamp: dayjs().format('YYYY-MM-DD hh:mm A'),
          details: reviewComments,
        };

        return {
          ...t,
          status: nextStatus,
          progressPercent: isApprove ? 100 : t.progressPercent,
          reviewFeedback: isApprove ? reviewComments : undefined,
          revisionReason: !isApprove ? reviewComments : undefined,
          completedAt: isApprove ? dayjs().format('YYYY-MM-DD HH:mm') : undefined,
          auditLogs: [newLog, ...(t.auditLogs || [])],
        };
      }
      return t;
    });

    setTasks(updated);
    setSelectedTask(updated.find((u) => u.id === selectedTask.id) || null);
    setIsReviewModalOpen(false);
    setReviewComments('');
    message.success(
      isApprove
        ? `Task ${selectedTask.taskId} approved and verified as Completed!`
        : `Task returned to ${selectedTask.assignedToName} for revision.`
    );
  };

  // --------------------------------------------------------------------------
  // STATUS TAG HELPER
  // --------------------------------------------------------------------------
  const getStatusTag = (status: TaskStatus) => {
    switch (status) {
      case 'Assigned':
        return <Tag color="blue" style={{ fontWeight: 700, borderRadius: 8 }}>● Assigned</Tag>;
      case 'Accepted':
        return <Tag color="cyan" style={{ fontWeight: 700, borderRadius: 8 }}>● Accepted</Tag>;
      case 'In Progress':
        return <Tag color="processing" style={{ fontWeight: 700, borderRadius: 8 }}>● In Progress</Tag>;
      case 'On Hold':
        return <Tag color="default" style={{ fontWeight: 700, borderRadius: 8 }}>● On Hold</Tag>;
      case 'Submitted for Review':
        return <Tag color="purple" style={{ fontWeight: 800, borderRadius: 8 }}>● Pending Review</Tag>;
      case 'Revision Required':
        return <Tag color="error" style={{ fontWeight: 800, borderRadius: 8 }}>● Revision Required</Tag>;
      case 'Completed':
        return <Tag color="success" style={{ fontWeight: 800, borderRadius: 8 }}>● Completed</Tag>;
      default:
        return <Tag>{status}</Tag>;
    }
  };

  const getPriorityTag = (p: TaskPriority) => {
    switch (p) {
      case 'Critical':
        return <Tag color="#EF4444" style={{ fontWeight: 800, borderRadius: 8 }}>Critical</Tag>;
      case 'High':
        return <Tag color="#F97316" style={{ fontWeight: 700, borderRadius: 8 }}>High</Tag>;
      case 'Medium':
        return <Tag color="#3B82F6" style={{ fontWeight: 700, borderRadius: 8 }}>Medium</Tag>;
      case 'Low':
        return <Tag color="#10B981" style={{ fontWeight: 600, borderRadius: 8 }}>Low</Tag>;
    }
  };

  // --------------------------------------------------------------------------
  // TABLE COLUMNS
  // --------------------------------------------------------------------------
  const columns = [
    {
      title: 'Task ID & Title',
      key: 'titleId',
      width: 280,
      render: (_: any, r: UniversalTaskItem) => (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontWeight: 800, color: '#4F46E5', fontSize: 12 }}>{r.taskId}</span>
            {getPriorityTag(r.priority)}
          </div>
          <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 13, marginTop: 2 }}>{r.title}</div>
          <div style={{ fontSize: 11, color: '#64748B' }}>Project: {r.projectName}</div>
        </div>
      ),
    },
    {
      title: 'Assignee & Dept',
      key: 'assignee',
      width: 180,
      render: (_: any, r: UniversalTaskItem) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 12.5 }}>{r.assignedToName}</div>
          <div style={{ fontSize: 11, color: '#4F46E5' }}>{r.assignedToEmail}</div>
          <div style={{ fontSize: 11, color: '#64748B' }}>{r.department}</div>
        </div>
      ),
    },
    {
      title: 'Dates & Deadlines',
      key: 'dates',
      width: 150,
      render: (_: any, r: UniversalTaskItem) => {
        const isOverdue = r.status !== 'Completed' && dayjs(r.dueDate).isBefore(dayjs(), 'day');
        return (
          <div style={{ fontSize: 11.5 }}>
            <div>Start: <span style={{ fontWeight: 600 }}>{r.startDate}</span></div>
            <div style={{ color: isOverdue ? '#EF4444' : '#0F172A', fontWeight: isOverdue ? 800 : 600 }}>
              Due: {r.dueDate} {isOverdue && '(Overdue)'}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Progress & Timer',
      dataIndex: 'progressPercent',
      key: 'progressPercent',
      width: 170,
      render: (prog: number, r: UniversalTaskItem) => {
        const secs = r.timerSeconds || Math.round((r.actualHoursSpent || 0) * 3600);
        const hrs = Math.floor(secs / 3600);
        const mins = Math.floor((secs % 3600) / 60);
        const s = secs % 60;
        const stopwatchStr = `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;

        return (
          <div>
            <Progress percent={prog} size="small" strokeColor={prog === 100 ? '#10B981' : '#4F46E5'} />
            <div style={{ fontSize: 10.5, color: '#64748B', display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
              <span>Est: {r.estimatedHours}h</span>
              <span>Spent: <strong style={{ color: '#0F172A' }}>{r.actualHoursSpent}h</strong></span>
            </div>

            {/* Live Stopwatch & Pause Count Tag */}
            <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              {r.isTimerRunning ? (
                <Tag
                  color="success"
                  style={{
                    fontSize: 10,
                    margin: 0,
                    padding: '0 6px',
                    fontWeight: 800,
                    fontFamily: 'monospace',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                  }}
                >
                  <span
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: '50%',
                      backgroundColor: '#10B981',
                      display: 'inline-block',
                      animation: 'pulse 1s infinite alternate',
                    }}
                  />
                  ⏱ {stopwatchStr}
                </Tag>
              ) : r.timerSeconds ? (
                <Tag
                  color="default"
                  style={{
                    fontSize: 10,
                    margin: 0,
                    padding: '0 6px',
                    fontWeight: 700,
                    fontFamily: 'monospace',
                  }}
                >
                  ⏱ {stopwatchStr}
                </Tag>
              ) : null}

              {(r.pauseCount || 0) > 0 && (
                <Tag
                  color="warning"
                  style={{
                    fontSize: 9.5,
                    margin: 0,
                    padding: '0 5px',
                    fontWeight: 700,
                  }}
                >
                  Paused: {r.pauseCount}x
                </Tag>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Status',
      key: 'status',
      width: 150,
      render: (_: any, r: UniversalTaskItem) => getStatusTag(r.status),
    },
    {
      title: 'Queries',
      key: 'queries',
      width: 100,
      align: 'center' as const,
      render: (_: any, r: UniversalTaskItem) => {
        const openCount = (r.queries || []).filter((q) => q.status !== 'Resolved').length;
        return (
          <Badge count={openCount} offset={[6, 0]}>
            <Button
              size="small"
              icon={<MessageSquare size={13} />}
              onClick={() => {
                setSelectedTask(r);
                setIsDetailDrawerOpen(true);
              }}
              style={{
                borderRadius: 8,
                color: openCount > 0 ? '#EF4444' : '#64748B',
                borderColor: openCount > 0 ? '#FCA5A5' : '#E2E8F0',
              }}
            >
              {r.queries?.length || 0}
            </Button>
          </Badge>
        );
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 220,
      render: (_: any, r: UniversalTaskItem) => (
        <Space size={6} wrap orientation="horizontal">
          <Button
            size="small"
            icon={<Eye size={13} />}
            onClick={() => {
              setSelectedTask(r);
              setIsDetailDrawerOpen(true);
            }}
          >
            Details
          </Button>

          {/* Action: Raise Query Button (Visible for all tasks) */}
          <Button
            size="small"
            icon={<HelpCircle size={13} color="#D97706" />}
            onClick={() => {
              setSelectedTask(r);
              queryForm.resetFields();
              queryForm.setFieldsValue({
                taskId: r.id,
                category: 'Task Clarification',
                priority: 'High',
              });
              setIsRaiseQueryModalOpen(true);
            }}
            style={{
              color: '#B45309',
              borderColor: '#FDE68A',
              backgroundColor: '#FFFBEB',
              fontWeight: 700,
              fontSize: 12,
            }}
          >
            Raise Query
          </Button>

          {/* Role: Employee Quick Actions */}
          {viewRole === 'employee' && r.status === 'Assigned' && (
            <Button
              type="primary"
              size="small"
              style={{ background: '#0284C7', borderColor: '#0369A1', fontWeight: 700 }}
              onClick={() => handleUpdateTaskStatus(r, 'Accepted')}
            >
              Accept
            </Button>
          )}

          {viewRole === 'employee' && (r.status === 'Accepted' || r.status === 'On Hold' || r.status === 'Revision Required') && (
            <Button
              type="primary"
              size="small"
              style={{ background: '#4F46E5', borderColor: '#4338CA', fontWeight: 700 }}
              onClick={() => handleUpdateTaskStatus(r, 'In Progress')}
            >
              Start Work
            </Button>
          )}

          {viewRole === 'employee' && r.status === 'In Progress' && (
            <Button
              type="primary"
              size="small"
              style={{ background: '#7C3AED', borderColor: '#6D28D9', fontWeight: 700 }}
              onClick={() => handleUpdateTaskStatus(r, 'Submitted for Review', 100)}
            >
              Submit
            </Button>
          )}

          {/* Role: Manager Review Action */}
          {viewRole === 'manager' && r.status === 'Submitted for Review' && (
            <Button
              type="primary"
              size="small"
              style={{ background: '#10B981', borderColor: '#059669', fontWeight: 800 }}
              icon={<ShieldCheck size={13} />}
              onClick={() => {
                setSelectedTask(r);
                setReviewActionType('Approve');
                setIsReviewModalOpen(true);
              }}
            >
              Review
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: '0 0 32px 0', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* 1. TOP HEADER & ROLE SWITCHER BAR */}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: 14,
          border: '1px solid #E2E8F0',
          padding: '16px 22px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.02)',
          marginBottom: 18,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#EEF2FF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#4F46E5',
            }}
          >
            <CheckSquare size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>
                Employee Task & Communication Management
              </h1>
              <Tag color={viewRole === 'manager' ? 'purple' : 'blue'} style={{ fontWeight: 800, borderRadius: 10 }}>
                {viewRole === 'manager' ? 'HR / Manager Master View' : `My Tasks Portal (${currentEmpName})`}
              </Tag>
            </div>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#64748B' }}>
              Connected with Employee Management, HR Attendance, In-Task Threaded Queries, and Instant Gmail Notifications
            </p>
          </div>
        </div>

        {/* View Switcher & Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {!isEmployeeRole && (
            <div
              style={{
                background: '#F1F5F9',
                padding: '3px 4px',
                borderRadius: 10,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Button
                type={viewRole === 'manager' ? 'primary' : 'text'}
                size="small"
                onClick={() => setViewRole('manager')}
                style={{
                  borderRadius: 7,
                  fontWeight: 700,
                  fontSize: 12,
                  backgroundColor: viewRole === 'manager' ? '#4F46E5' : 'transparent',
                  borderColor: viewRole === 'manager' ? '#4F46E5' : 'transparent',
                }}
              >
                HR / Manager View
              </Button>
              <Button
                type={viewRole === 'employee' ? 'primary' : 'text'}
                size="small"
                onClick={() => setViewRole('employee')}
                style={{
                  borderRadius: 7,
                  fontWeight: 700,
                  fontSize: 12,
                  backgroundColor: viewRole === 'employee' ? '#4F46E5' : 'transparent',
                  borderColor: viewRole === 'employee' ? '#4F46E5' : 'transparent',
                }}
              >
                My Employee Tasks ({currentEmpName})
              </Button>
            </div>
          )}

          {/* Prominent Raise Query / Doubt Button */}
          <Button
            icon={<HelpCircle size={15} color="#D97706" />}
            onClick={() => {
              queryForm.resetFields();
              // If only 1 task or an active task exists, default to it
              const defaultT = selectedTask || tasks[0];
              if (defaultT) {
                setSelectedTask(defaultT);
                queryForm.setFieldsValue({
                  taskId: defaultT.id,
                  category: 'Task Clarification',
                  priority: 'High',
                });
              }
              setIsRaiseQueryModalOpen(true);
            }}
            style={{
              backgroundColor: '#FFFBEB',
              borderColor: '#FCD34D',
              color: '#B45309',
              fontWeight: 700,
              fontSize: 12.5,
              borderRadius: 8,
              boxShadow: '0 1px 2px rgba(217, 119, 6, 0.08)',
            }}
          >
            + Raise Query / Doubt
          </Button>

          {viewRole === 'manager' && (
            <Button
              type="primary"
              icon={<Plus size={15} />}
              onClick={() => setIsCreateModalOpen(true)}
              style={{
                backgroundColor: '#4F46E5',
                borderColor: '#4338CA',
                fontWeight: 700,
                fontSize: 12.5,
                borderRadius: 8,
              }}
            >
              + Create & Assign Task
            </Button>
          )}
        </div>
      </div>

      {/* 2. SUMMARY METRIC CARDS (ULTRA-PREMIUM GLASS & ACCENT BADGES) */}
      {viewRole === 'manager' ? (
        <Row gutter={[14, 14]} style={{ marginBottom: 20 }}>
          {[
            {
              title: 'TOTAL TASKS',
              value: metrics.total,
              icon: <CheckSquare size={16} color="#4F46E5" />,
              color: '#4F46E5',
              bgLight: '#EEF2FF',
              border: '#E0E7FF',
              badge: 'All Assigned',
            },
            {
              title: 'IN PROGRESS',
              value: metrics.inProgress,
              icon: <Clock size={16} color="#0284C7" />,
              color: '#0284C7',
              bgLight: '#F0F9FF',
              border: '#BAE6FD',
              badge: 'Active Work',
            },
            {
              title: 'PENDING REVIEW',
              value: metrics.pendingReview,
              icon: <ShieldCheck size={16} color="#7C3AED" />,
              color: '#7C3AED',
              bgLight: '#F5F3FF',
              border: '#DDD6FE',
              badge: 'Awaiting HR',
            },
            {
              title: 'COMPLETED',
              value: metrics.completed,
              icon: <CheckCircle2 size={16} color="#10B981" />,
              color: '#10B981',
              bgLight: '#ECFDF5',
              border: '#A7F3D0',
              badge: 'Done 100%',
            },
            {
              title: 'OVERDUE',
              value: metrics.overdue,
              icon: <AlertTriangle size={16} color="#EF4444" />,
              color: '#EF4444',
              bgLight: '#FEF2F2',
              border: '#FECACA',
              badge: 'Needs Action',
            },
          ].map((item, idx) => (
            <Col xs={12} sm={8} lg={{ flex: '1 1 0' }} key={idx}>
              <div
                style={{
                  background: `linear-gradient(135deg, ${item.bgLight} 0%, #FFFFFF 100%)`,
                  borderRadius: 16,
                  padding: '14px 16px',
                  border: `1.5px solid ${item.border}`,
                  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.02)',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  cursor: 'pointer',
                  position: 'relative',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: 104,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = `0 8px 20px rgba(15, 23, 42, 0.08), 0 0 0 1.5px ${item.color}`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 10px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.02)';
                }}
              >
                {/* Top Subtle Color Accent Bar */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 3.5,
                    backgroundColor: item.color,
                  }}
                />

                {/* Top Title & Icon */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      color: '#64748B',
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                    }}
                  >
                    {item.title}
                  </span>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      backgroundColor: item.bgLight,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {item.icon}
                  </div>
                </div>

                {/* Main Metric Value */}
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 8 }}>
                  <span
                    style={{
                      fontSize: 28,
                      fontWeight: 800,
                      color: item.color,
                      fontFeatureSettings: '"tnum"',
                      lineHeight: 1,
                    }}
                  >
                    {item.value}
                  </span>
                </div>
              </div>
            </Col>
          ))}
        </Row>
      ) : (
        <Row gutter={[14, 14]} style={{ marginBottom: 20 }}>
          {[
            {
              title: 'MY TOTAL TASKS',
              value: employeeMetrics.total,
              icon: <CheckSquare size={16} color="#4F46E5" />,
              color: '#4F46E5',
              bgLight: '#EEF2FF',
              border: '#E0E7FF',
              badge: 'Assigned to Me',
            },
            {
              title: 'NEW ASSIGNMENTS',
              value: employeeMetrics.newAssigned,
              icon: <Mail size={16} color="#0284C7" />,
              color: '#0284C7',
              bgLight: '#F0F9FF',
              border: '#BAE6FD',
              badge: 'Unread',
            },
            {
              title: 'IN PROGRESS',
              value: employeeMetrics.inProgress,
              icon: <Clock size={16} color="#3B82F6" />,
              color: '#3B82F6',
              bgLight: '#EFF6FF',
              border: '#BFDBFE',
              badge: 'Ongoing',
            },
            {
              title: 'PENDING REVIEW',
              value: employeeMetrics.pendingReview,
              icon: <ShieldCheck size={16} color="#7C3AED" />,
              color: '#7C3AED',
              bgLight: '#F5F3FF',
              border: '#DDD6FE',
              badge: 'Under Review',
            },
            {
              title: 'COMPLETED',
              value: employeeMetrics.completed,
              icon: <CheckCircle2 size={16} color="#10B981" />,
              color: '#10B981',
              bgLight: '#ECFDF5',
              border: '#A7F3D0',
              badge: 'Finished',
            },
            {
              title: 'OVERDUE',
              value: employeeMetrics.overdue,
              icon: <AlertTriangle size={16} color="#EF4444" />,
              color: '#EF4444',
              bgLight: '#FEF2F2',
              border: '#FECACA',
              badge: 'Urgent',
            },
          ].map((item, idx) => (
            <Col xs={12} sm={8} lg={4} key={idx}>
              <div
                style={{
                  background: '#FFFFFF',
                  borderRadius: 14,
                  padding: '14px 16px',
                  border: `1px solid ${item.border}`,
                  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.02)',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  cursor: 'pointer',
                  position: 'relative',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: 104,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = `0 8px 20px rgba(15, 23, 42, 0.08), 0 0 0 1.5px ${item.color}`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 10px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.02)';
                }}
              >
                {/* Top Subtle Color Accent Bar */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 3.5,
                    backgroundColor: item.color,
                  }}
                />

                {/* Top Title & Icon */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      color: '#64748B',
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                    }}
                  >
                    {item.title}
                  </span>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      backgroundColor: item.bgLight,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {item.icon}
                  </div>
                </div>

                {/* Main Metric Value */}
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 8 }}>
                  <span
                    style={{
                      fontSize: 28,
                      fontWeight: 800,
                      color: item.color,
                      fontFeatureSettings: '"tnum"',
                      lineHeight: 1,
                    }}
                  >
                    {item.value}
                  </span>
                </div>
              </div>
            </Col>
          ))}
        </Row>
      )}

      {/* 3. MAIN TABLE CARD WITH TABS & FILTERS */}
      <Card
        variant='borderless'
        style={{ borderRadius: 16, border: '1px solid #E2E8F0', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}
        bodyStyle={{ padding: 20 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <Tabs
            activeKey={activeTab}
            onChange={(k: any) => setActiveTab(k)}
            style={{ marginBottom: 0 }}
            items={[
              { key: 'all', label: 'All Tasks' },
              { key: 'in_progress', label: 'In Progress' },
              { key: 'review', label: `Pending Review (${metrics.pendingReview})` },
              { key: 'queries', label: `Open Queries (${metrics.openQueriesCount})` },
              { key: 'overdue', label: `Overdue (${metrics.overdue})` },
              { key: 'completed', label: 'Completed' },
            ]}
          />

          <Space size={8} wrap orientation="horizontal">
            <Input
              prefix={<Search size={14} color="#94A3B8" />}
              placeholder="Search task, ID, employee, project..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: 240, borderRadius: 8 }}
              allowClear
            />

            <Select
              value={deptFilter}
              onChange={setDeptFilter}
              style={{ width: 150 }}
              options={[
                { value: 'ALL', label: 'All Departments' },
                { value: 'Executive Management', label: 'Executive' },
                { value: 'Service Contracts', label: 'Service Contracts' },
                { value: 'Field Services', label: 'Field Services' },
                { value: 'Human Resources', label: 'Human Resources' },
                { value: 'Technical Dispatch', label: 'Tech Dispatch' },
              ]}
            />

            <Select
              value={priorityFilter}
              onChange={setPriorityFilter}
              style={{ width: 130 }}
              options={[
                { value: 'ALL', label: 'All Priorities' },
                { value: 'Critical', label: 'Critical' },
                { value: 'High', label: 'High' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Low', label: 'Low' },
              ]}
            />
          </Space>
        </div>

        <Table
          dataSource={filteredTasks}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 7, showTotal: (t) => `Total ${t} tasks` }}
          scroll={{ x: 'max-content' }}
          size="middle"
        />
      </Card>

      {/* ==================================================================== */}
      {/* 3.5. DEDICATED TASK QUERY & DOUBT RESOLUTION DESK (INTERACTIVE CHAT) */}
      {/* ==================================================================== */}
      <Card
        variant='borderless'
        style={{
          marginTop: 20,
          borderRadius: 16,
          border: '1px solid #E2E8F0',
          boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
        }}
        bodyStyle={{ padding: 20 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                backgroundColor: '#FFFBEB',
                border: '1px solid #FDE68A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#D97706',
              }}
            >
              <MessageSquare size={18} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 16, fontWeight: 800, color: '#0F172A' }}>
                  Task Doubt & Query Communication Box
                </span>
                <Tag color="orange" style={{ fontWeight: 700, borderRadius: 10 }}>
                  Live Doubt Desk
                </Tag>
              </div>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748B' }}>
                Ask technical questions, requirement doubts, or blockers on any assigned task. Managers and Leads respond directly here.
              </p>
            </div>
          </div>

          <Button
            type="primary"
            icon={<HelpCircle size={14} />}
            onClick={() => {
              queryForm.resetFields();
              const defaultT = selectedTask || tasks[0];
              if (defaultT) {
                setSelectedTask(defaultT);
                queryForm.setFieldsValue({
                  taskId: defaultT.id,
                  category: 'Task Clarification',
                  priority: 'High',
                });
              }
              setIsRaiseQueryModalOpen(true);
            }}
            style={{
              backgroundColor: '#D97706',
              borderColor: '#B45309',
              fontWeight: 700,
              borderRadius: 8,
              boxShadow: '0 2px 8px rgba(217, 119, 6, 0.2)',
            }}
          >
            + Raise New Doubt / Query
          </Button>
        </div>

        {(() => {
          // Gather all queries across tasks
          const allQueries: (TaskQueryItem & { taskRef: UniversalTaskItem })[] = [];
          tasks.forEach((t) => {
            (t.queries || []).forEach((q) => {
              allQueries.push({ ...q, taskRef: t });
            });
          });

          if (allQueries.length === 0) {
            return (
              <div
                style={{
                  padding: '36px 20px',
                  textAlign: 'center',
                  background: '#F8FAFC',
                  borderRadius: 12,
                  border: '1px dashed #CBD5E1',
                }}
              >
                <HelpCircle size={32} color="#D97706" style={{ margin: '0 auto 8px', opacity: 0.8 }} />
                <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>
                  No Active Task Queries or Doubts Raised Yet
                </div>
                <div style={{ fontSize: 12, color: '#64748B', marginTop: 4, maxWidth: 440, margin: '4px auto 14px' }}>
                  If you encounter any doubt, dependency, or technical issue while executing your tasks, click below to raise a query.
                </div>
                <Button
                  type="primary"
                  icon={<Plus size={13} />}
                  onClick={() => {
                    queryForm.resetFields();
                    if (tasks.length > 0) {
                      setSelectedTask(tasks[0]);
                      queryForm.setFieldsValue({
                        taskId: tasks[0].id,
                        category: 'Task Clarification',
                        priority: 'High',
                      });
                    }
                    setIsRaiseQueryModalOpen(true);
                  }}
                  style={{ backgroundColor: '#D97706', borderColor: '#B45309', fontWeight: 700, borderRadius: 8 }}
                >
                  Raise First Query on Task
                </Button>
              </div>
            );
          }

          const activeQueryId = selectedTask?.queries?.[0]?.id || allQueries[0]?.id;
          const currentQueryItem = allQueries.find((q) => q.id === activeQueryId) || allQueries[0];
          const hostTask = currentQueryItem.taskRef;

          return (
            <Row gutter={16}>
              {/* Left Column: All Raised Queries & Topics */}
              <Col xs={24} md={9} lg={8}>
                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: 12,
                    backgroundColor: '#F8FAFC',
                    padding: 10,
                    maxHeight: 460,
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', padding: '4px 6px', letterSpacing: '0.04em' }}>
                    Active Threads ({allQueries.length})
                  </div>
                  {allQueries.map((q) => {
                    const isSelected = q.id === currentQueryItem.id;
                    return (
                      <div
                        key={q.id}
                        onClick={() => setSelectedTask(q.taskRef)}
                        style={{
                          padding: '12px 14px',
                          borderRadius: 10,
                          cursor: 'pointer',
                          backgroundColor: isSelected ? '#FFFBEB' : '#FFFFFF',
                          border: isSelected ? '1.5px solid #F59E0B' : '1px solid #E2E8F0',
                          boxShadow: isSelected ? '0 2px 6px rgba(245, 158, 11, 0.12)' : 'none',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <span style={{ fontWeight: 800, fontSize: 11.5, color: '#D97706' }}>
                            {q.queryCode}
                          </span>
                          <Tag
                            color={q.status === 'Resolved' ? 'green' : q.status === 'Replied' ? 'blue' : 'gold'}
                            style={{ margin: 0, fontSize: 10.5, fontWeight: 700 }}
                          >
                            {q.status}
                          </Tag>
                        </div>
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A', lineHeight: 1.3, marginBottom: 4 }}>
                          {q.subject}
                        </div>
                        <div style={{ fontSize: 11, color: '#64748B', display: 'flex', justifyContent: 'space-between' }}>
                          <span>Task: <strong style={{ color: '#4F46E5' }}>{q.taskId}</strong></span>
                          <span>{q.messages.length} msg{q.messages.length > 1 ? 's' : ''}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Col>

              {/* Right Column: Interactive Chat and Resolution Bar */}
              <Col xs={24} md={15} lg={16}>
                <div
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    height: 460,
                    backgroundColor: '#FFFFFF',
                    overflow: 'hidden',
                  }}
                >
                  {/* Chat Top Header */}
                  <div
                    style={{
                      padding: '12px 18px',
                      backgroundColor: '#FAFAFD',
                      borderBottom: '1px solid #E2E8F0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontWeight: 800, fontSize: 13.5, color: '#0F172A' }}>
                          {currentQueryItem.subject}
                        </span>
                        <Tag color="cyan" style={{ fontSize: 10.5, fontWeight: 700 }}>
                          {currentQueryItem.category}
                        </Tag>
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                        Task: <strong>{hostTask.title}</strong> ({hostTask.taskId}) &bull; By: <strong>{currentQueryItem.empName}</strong>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {currentQueryItem.status !== 'Resolved' ? (
                        <Button
                          size="small"
                          icon={<CheckCircle2 size={12} />}
                          onClick={() => handleResolveQuery(hostTask, currentQueryItem.id)}
                          style={{
                            color: '#059669',
                            borderColor: '#A7F3D0',
                            backgroundColor: '#ECFDF5',
                            fontWeight: 700,
                            fontSize: 11.5,
                          }}
                        >
                          Mark Resolved
                        </Button>
                      ) : (
                        <Tag color="green" style={{ fontWeight: 700, margin: 0 }}>
                          ✓ Resolved
                        </Tag>
                      )}
                    </div>
                  </div>

                  {/* Messages Scroll Area */}
                  <div
                    style={{
                      flex: 1,
                      overflowY: 'auto',
                      padding: '16px 20px',
                      backgroundColor: '#F8FAFC',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                    }}
                  >
                    {currentQueryItem.messages.map((m) => {
                      const isMe = m.senderRole === (viewRole === 'manager' ? 'Manager' : 'Employee');
                      return (
                        <div
                          key={m.id}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignSelf: isMe ? 'flex-end' : 'flex-start',
                            maxWidth: '78%',
                          }}
                        >
                          <div
                            style={{
                              fontSize: 10.5,
                              color: '#64748B',
                              marginBottom: 3,
                              textAlign: isMe ? 'right' : 'left',
                            }}
                          >
                            <strong style={{ color: isMe ? '#4F46E5' : '#0F172A' }}>
                              {m.senderName} ({m.senderRole})
                            </strong>{' '}
                            &bull; {m.timestamp}
                          </div>
                          <div
                            style={{
                              padding: '10px 14px',
                              borderRadius: isMe ? '14px 14px 2px 14px' : '14px 14px 14px 2px',
                              backgroundColor: isMe ? '#4F46E5' : '#FFFFFF',
                              color: isMe ? '#FFFFFF' : '#0F172A',
                              fontSize: 12.5,
                              lineHeight: 1.45,
                              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                              border: isMe ? 'none' : '1px solid #E2E8F0',
                            }}
                          >
                            {m.message}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Bottom Interactive Message Bar */}
                  <div
                    style={{
                      padding: '10px 14px',
                      borderTop: '1px solid #E2E8F0',
                      backgroundColor: '#FFFFFF',
                      display: 'flex',
                      gap: 8,
                    }}
                  >
                    <Input
                      placeholder="Type response, clarification or solution to this task query..."
                      value={replyMessage}
                      onChange={(e) => setReplyMessage(e.target.value)}
                      onPressEnter={() => handleSendThreadedReply(hostTask, currentQueryItem.id)}
                      style={{ borderRadius: 8 }}
                    />
                    <Button
                      type="primary"
                      onClick={() => handleSendThreadedReply(hostTask, currentQueryItem.id)}
                      icon={<Send size={14} />}
                      style={{ backgroundColor: '#4F46E5', borderColor: '#4338CA', fontWeight: 700, borderRadius: 8 }}
                    >
                      Send
                    </Button>
                  </div>
                </div>
              </Col>
            </Row>
          );
        })()}
      </Card>

      {/* ==================================================================== */}
      {/* 4. MODAL: CREATE & ASSIGN TASK (WITH GMAIL NOTIFICATION)             */}
      {/* ==================================================================== */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#4F46E5' }}>
            <Plus size={20} color="#4F46E5" />
            <span style={{ fontWeight: 800 }}>Create & Assign New Task</span>
          </div>
        }
        open={isCreateModalOpen}
        onCancel={() => setIsCreateModalOpen(false)}
        footer={null}
        width={720}
        destroyOnHidden
      >
        <Alert
          type="info"
          showIcon
          message="Immediate Employee & Gmail Notification Integration"
          description="Assigning this task automatically records the assignment history, notifies the employee in their My Tasks dashboard, and sends an alert to their registered Gmail address."
          style={{ marginBottom: 16, borderRadius: 8 }}
        />

        <Form form={createForm} layout="vertical" onFinish={handleCreateTask}>
          <Row gutter={12}>
            <Col span={16}>
              <Form.Item name="title" label="Task Title" rules={[{ required: true, message: 'Please enter task title' }]}>
                <Input placeholder="e.g. Conduct CNC Milling Tolerance Check" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="priority" label="Priority" initialValue="Medium">
                <Select
                  options={[
                    { value: 'Critical', label: 'Critical (P1)' },
                    { value: 'High', label: 'High (P2)' },
                    { value: 'Medium', label: 'Medium (P3)' },
                    { value: 'Low', label: 'Low (P4)' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="projectName" label="Project / Client Name" initialValue="Tata Steel ERP Modernization">
                <Input placeholder="e.g. Tata Steel Plant" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="department" label="Department" initialValue="Executive Management">
                <Select
                  options={[
                    { value: 'Executive Management', label: 'Executive Management' },
                    { value: 'Service Contracts', label: 'Service Contracts' },
                    { value: 'Field Services', label: 'Field Services' },
                    { value: 'Human Resources', label: 'Human Resources' },
                    { value: 'Technical Dispatch', label: 'Technical Dispatch' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="taskCategory" label="Task Category" initialValue="Operational Task">
                <Input placeholder="e.g. Quality Control / Audit" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                name="assignedToName"
                label="Assign Employee"
                initialValue="Janani"
                rules={[{ required: true }]}
              >
                <Select
                  onChange={(val) => {
                    const emailMap: Record<string, string> = {
                      Janani: 'janani@gmail.com',
                      'Suresh Kumar': 'suresh@gmail.com',
                      'Murugan K.': 'murugan@gmail.com',
                      'Ananya Sharma': 'ananya@gmail.com',
                      'Dinesh V.': 'dinesh@gmail.com',
                    };
                    const idMap: Record<string, string> = {
                      Janani: 'EMP-001',
                      'Suresh Kumar': 'EMP-002',
                      'Murugan K.': 'EMP-003',
                      'Ananya Sharma': 'EMP-004',
                      'Dinesh V.': 'EMP-005',
                    };
                    createForm.setFieldsValue({
                      assignedToEmail: emailMap[val] || 'janani@gmail.com',
                      assignedToEmpId: idMap[val] || 'EMP-001',
                    });
                  }}
                  options={[
                    { value: 'Janani', label: 'Janani (EMP-001)' },
                    { value: 'Suresh Kumar', label: 'Suresh Kumar (EMP-002)' },
                    { value: 'Murugan K.', label: 'Murugan K. (EMP-003)' },
                    { value: 'Ananya Sharma', label: 'Ananya Sharma (EMP-004)' },
                    { value: 'Dinesh V.', label: 'Dinesh V. (EMP-005)' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="assignedToEmail" label="Employee Gmail (Notification Target)" initialValue="janani@gmail.com">
                <Input prefix={<Mail size={14} color="#6366F1" />} disabled style={{ fontWeight: 600, color: '#4F46E5' }} />
              </Form.Item>
              <Form.Item name="assignedToEmpId" hidden initialValue="EMP-001">
                <Input />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={14}>
              <Form.Item name="dateRange" label="Task Duration (Start & Due Date)">
                <DatePicker.RangePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={10}>
              <Form.Item name="estimatedHours" label="Estimated Work Hours" initialValue={8}>
                <InputNumber min={1} max={120} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="description" label="Task Description & Objectives">
            <Input.TextArea rows={3} placeholder="Describe scope, technical benchmarks, and deliverables..." />
          </Form.Item>

          <Form.Item name="subtasks" label="Checklist / Subtasks (Enter one per line)">
            <Input.TextArea rows={3} placeholder="Step 1: Check hardware&#10;Step 2: Calibrate settings&#10;Step 3: Upload signature" />
          </Form.Item>

          <Form.Item name="dependencies" label="Dependencies / Reference Documents">
            <Input placeholder="e.g. Requires approval from Operations Director" />
          </Form.Item>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
            <Button onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
            <Button
              type="primary"
              htmlType="submit"
              icon={<Send size={14} />}
              style={{ background: '#4F46E5', borderColor: '#4338CA', fontWeight: 700 }}
            >
              Assign Task & Send Gmail Alert
            </Button>
          </div>
        </Form>
      </Modal>

      {/* ==================================================================== */}
      {/* 5. MODAL: TASK DETAIL DRAWER, TIME TRACKER & THREADED QUERIES        */}
      {/* ==================================================================== */}
      <Modal
        title={
          selectedTask ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontWeight: 800, color: '#4F46E5' }}>{selectedTask.taskId}</span>
              <span style={{ fontWeight: 700, color: '#0F172A' }}>{selectedTask.title}</span>
            </div>
          ) : 'Task Details'
        }
        open={isDetailDrawerOpen}
        onCancel={() => setIsDetailDrawerOpen(false)}
        width={850}
        footer={[
          <Button key="close" onClick={() => setIsDetailDrawerOpen(false)}>
            Close
          </Button>,
          selectedTask && (
            <Button
              key="raiseQuery"
              icon={<HelpCircle size={14} />}
              onClick={() => {
                queryForm.resetFields();
                setIsRaiseQueryModalOpen(true);
              }}
              style={{ fontWeight: 600, color: '#D97706', borderColor: '#FCD34D' }}
            >
              Raise Query / Doubt
            </Button>
          ),
          selectedTask && viewRole === 'manager' && selectedTask.status === 'Submitted for Review' && (
            <Button
              key="reviewBtn"
              type="primary"
              style={{ background: '#10B981', borderColor: '#059669', fontWeight: 700 }}
              onClick={() => {
                setReviewActionType('Approve');
                setIsReviewModalOpen(true);
              }}
            >
              Review & Approve Work
            </Button>
          ),
        ]}
      >
        {selectedTask && (
          <div style={{ padding: '8px 0', fontFamily: 'system-ui, sans-serif' }}>
            {/* Top metadata grid */}
            <div style={{ background: '#F8FAFC', borderRadius: 12, padding: '14px 18px', border: '1px solid #E2E8F0', marginBottom: 16 }}>
              <Row gutter={[16, 12]}>
                <Col span={8}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Assigned Employee</div>
                  <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 13 }}>{selectedTask.assignedToName} ({selectedTask.assignedToId})</div>
                  <div style={{ fontSize: 11, color: '#4F46E5' }}>{selectedTask.assignedToEmail}</div>
                </Col>
                <Col span={8}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Assigned By</div>
                  <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 13 }}>{selectedTask.assignedBy}</div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Dept: {selectedTask.department}</div>
                </Col>
                <Col span={8}>
                  <div style={{ fontSize: 11, color: '#64748B' }}>Status & Priority</div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                    {getStatusTag(selectedTask.status)}
                    {getPriorityTag(selectedTask.priority)}
                  </div>
                </Col>
              </Row>
            </div>

            {/* Time Tracking & Attendance Integration Widget (Live Stopwatch & Pause Counter) */}
            {(() => {
              const secs = selectedTask.timerSeconds || Math.round((selectedTask.actualHoursSpent || 0) * 3600);
              const hrs = Math.floor(secs / 3600);
              const mins = Math.floor((secs % 3600) / 60);
              const remainingSecs = secs % 60;
              const formattedStopwatch = `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
              const pauseCount = selectedTask.pauseCount || 0;

              return (
                <div
                  style={{
                    background: selectedTask.isTimerRunning
                      ? 'linear-gradient(135deg, #F0FDF4 0%, #DCFCE7 100%)'
                      : pauseCount > 0
                      ? 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)'
                      : '#EEF2FF',
                    border: `1.5px solid ${
                      selectedTask.isTimerRunning ? '#86EFAC' : pauseCount > 0 ? '#FDE68A' : '#C7D2FE'
                    }`,
                    borderRadius: 14,
                    padding: '14px 18px',
                    marginBottom: 16,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    boxShadow: selectedTask.isTimerRunning
                      ? '0 4px 14px rgba(34, 197, 94, 0.15)'
                      : '0 2px 6px rgba(0,0,0,0.03)',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: selectedTask.isTimerRunning ? '#10B981' : pauseCount > 0 ? '#F59E0B' : '#6366F1',
                          animation: selectedTask.isTimerRunning ? 'pulse 1.2s infinite alternate' : 'none',
                        }}
                      />
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: selectedTask.isTimerRunning ? '#166534' : pauseCount > 0 ? '#92400E' : '#3730A3',
                        }}
                      >
                        {selectedTask.isTimerRunning
                          ? 'Active Task Timer Running (Live Stopwatch)'
                          : pauseCount > 0
                          ? `Task Timer Paused (${pauseCount} time${pauseCount > 1 ? 's' : ''} paused)`
                          : 'Task Time Tracking'}
                      </span>
                    </div>

                    {/* Live Stopwatch & Hours Counter */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 6, flexWrap: 'wrap' }}>
                      <div
                        style={{
                          fontFamily: 'monospace',
                          fontSize: 18,
                          fontWeight: 800,
                          color: selectedTask.isTimerRunning ? '#15803D' : '#0F172A',
                          backgroundColor: '#FFFFFF',
                          padding: '3px 10px',
                          borderRadius: 8,
                          border: '1px solid #E2E8F0',
                          letterSpacing: '1px',
                        }}
                      >
                        ⏱ {formattedStopwatch}
                      </div>

                      <div style={{ fontSize: 11.5, color: '#475569' }}>
                        Estimated: <strong>{selectedTask.estimatedHours} hrs</strong> &bull; Total Logged:{' '}
                        <strong style={{ color: '#0F172A' }}>{selectedTask.actualHoursSpent} hrs</strong>
                        {selectedTask.isTimerRunning && (
                          <span style={{ color: '#059669', marginLeft: 6 }}>
                            &bull; Started at: <strong>{selectedTask.timerStartedAt}</strong>
                          </span>
                        )}
                      </div>

                      {/* Times Paused Badge */}
                      {pauseCount > 0 && (
                        <Tag
                          color="warning"
                          style={{
                            fontWeight: 700,
                            fontSize: 11,
                            borderRadius: 6,
                            padding: '1px 8px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <Pause size={11} /> Paused: <strong>{pauseCount}</strong> time{pauseCount > 1 ? 's' : ''}
                        </Tag>
                      )}
                    </div>
                  </div>

                  {viewRole === 'employee' && (
                    <Button
                      type="primary"
                      icon={selectedTask.isTimerRunning ? <Pause size={15} /> : <Play size={15} />}
                      onClick={() => handleToggleTimer(selectedTask)}
                      style={{
                        height: 40,
                        padding: '0 20px',
                        background: selectedTask.isTimerRunning ? '#EF4444' : '#10B981',
                        borderColor: selectedTask.isTimerRunning ? '#DC2626' : '#059669',
                        fontWeight: 800,
                        fontSize: 13,
                        borderRadius: 9,
                        boxShadow: selectedTask.isTimerRunning
                          ? '0 4px 12px rgba(239, 68, 68, 0.35)'
                          : '0 4px 12px rgba(16, 185, 129, 0.35)',
                      }}
                    >
                      {selectedTask.isTimerRunning ? 'Pause Timer' : pauseCount > 0 ? 'Resume Timer' : 'Start Task Timer'}
                    </Button>
                  )}
                </div>
              );
            })()}

            {/* Task Description & Revision Warnings */}
            {selectedTask.revisionReason && (
              <Alert
                type="error"
                showIcon
                message="Manager Revision Requested"
                description={selectedTask.revisionReason}
                style={{ marginBottom: 16, borderRadius: 8 }}
              />
            )}

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4 }}>DESCRIPTION</div>
              <Paragraph style={{ color: '#0F172A', fontSize: 13, background: '#F8FAFC', padding: 10, borderRadius: 8, border: '1px solid #E2E8F0' }}>
                {selectedTask.description}
              </Paragraph>
            </div>

            {/* Subtasks Checklist */}
            {selectedTask.checklist && selectedTask.checklist.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                  CHECKLIST & SUBTASKS ({selectedTask.checklist.filter((c) => c.completed).length} / {selectedTask.checklist.length} Completed)
                </div>
                <div style={{ background: '#F8FAFC', padding: 12, borderRadius: 8, border: '1px solid #E2E8F0' }}>
                  {selectedTask.checklist.map((c) => (
                    <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <Checkbox
                        checked={c.completed}
                        disabled={viewRole !== 'employee'}
                        onChange={() => handleToggleChecklist(selectedTask, c.id)}
                      >
                        <span style={{ textDecoration: c.completed ? 'line-through' : 'none', color: c.completed ? '#94A3B8' : '#0F172A', fontWeight: 600 }}>
                          {c.title}
                        </span>
                      </Checkbox>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Threaded Discussion / Queries Section */}
            <div style={{ marginTop: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MessageSquare size={16} color="#4F46E5" />
                  <span>Task-Wise Threaded Discussion & Queries ({selectedTask.queries?.length || 0})</span>
                </div>
                <Button
                  size="small"
                  icon={<Plus size={12} />}
                  onClick={() => {
                    queryForm.resetFields();
                    setIsRaiseQueryModalOpen(true);
                  }}
                  style={{ color: '#4F46E5', borderColor: '#C7D2FE', fontWeight: 600 }}
                >
                  + New Doubt / Query
                </Button>
              </div>

              {selectedTask.queries && selectedTask.queries.length > 0 ? (
                selectedTask.queries.map((q) => (
                  <div
                    key={q.id}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: 12,
                      padding: 14,
                      marginBottom: 12,
                      boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontWeight: 800, color: '#4F46E5', fontSize: 12 }}>{q.queryCode}</span>
                          <Tag color="cyan" style={{ fontSize: 10.5, fontWeight: 700 }}>{q.category}</Tag>
                          <Tag color={q.status === 'Resolved' ? 'green' : 'gold'} style={{ fontSize: 10.5, fontWeight: 700 }}>
                            {q.status}
                          </Tag>
                        </div>
                        <div style={{ fontWeight: 800, color: '#0F172A', fontSize: 13, marginTop: 3 }}>{q.subject}</div>
                      </div>
                      {q.status !== 'Resolved' && (
                        <Button
                          size="small"
                          icon={<Check size={12} />}
                          onClick={() => handleResolveQuery(selectedTask, q.id)}
                          style={{ color: '#059669', borderColor: '#A7F3D0', fontWeight: 600, fontSize: 11 }}
                        >
                          Mark Resolved
                        </Button>
                      )}
                    </div>

                    {/* Messages in Thread (Chat Box Style) */}
                    <div style={{ background: '#F8FAFC', padding: 12, borderRadius: 12, marginBottom: 10, display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 280, overflowY: 'auto', border: '1px solid #E2E8F0' }}>
                      {q.messages.map((m) => {
                        const isManager = m.senderRole === 'Manager';
                        return (
                          <div key={m.id} style={{ display: 'flex', flexDirection: isManager ? 'row-reverse' : 'row', alignItems: 'flex-start', gap: 8 }}>
                            <div
                              style={{
                                width: 28,
                                height: 28,
                                borderRadius: '50%',
                                backgroundColor: isManager ? '#4F46E5' : '#059669',
                                color: '#FFFFFF',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 11.5,
                                fontWeight: 800,
                                flexShrink: 0,
                              }}
                            >
                              {(m.senderName || 'U').charAt(0).toUpperCase()}
                            </div>
                            <div
                              style={{
                                maxWidth: '82%',
                                backgroundColor: isManager ? '#EEF2FF' : '#FFFFFF',
                                border: isManager ? '1px solid #C7D2FE' : '1px solid #E2E8F0',
                                borderRadius: isManager ? '12px 2px 12px 12px' : '2px 12px 12px 12px',
                                padding: '8px 12px',
                                boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, fontSize: 11, marginBottom: 3 }}>
                                <strong style={{ color: isManager ? '#4338CA' : '#047857' }}>
                                  {m.senderName} &bull; {m.senderRole}
                                </strong>
                                <span style={{ color: '#94A3B8', fontSize: 10.5 }}>{m.timestamp}</span>
                              </div>
                              <div style={{ fontSize: 12.5, color: '#0F172A', lineHeight: 1.45 }}>{m.message}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Quick Thread Reply */}
                    {q.status !== 'Resolved' && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Input
                          placeholder="Type response / instruction to this query thread..."
                          value={replyMessage}
                          onChange={(e) => setReplyMessage(e.target.value)}
                          onPressEnter={() => handleSendThreadedReply(selectedTask, q.id)}
                        />
                        <Button
                          type="primary"
                          icon={<Send size={13} />}
                          onClick={() => handleSendThreadedReply(selectedTask, q.id)}
                          style={{ background: '#4F46E5', borderColor: '#4338CA' }}
                        >
                          Reply
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div style={{ padding: 16, background: '#F8FAFC', borderRadius: 8, textAlign: 'center', color: '#94A3B8', fontSize: 12 }}>
                  No active queries or discussion threads raised for this task yet.
                </div>
              )}
            </div>

            {/* Audit Trail Timeline */}
            <Divider style={{ margin: '20px 0 12px' }} />
            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 10 }}>
              TASK AUDIT TRAIL & HISTORY
            </div>
            <Timeline
              items={(selectedTask.auditLogs || []).map((l) => ({
                color: 'blue',
                children: (
                  <div style={{ fontSize: 12 }}>
                    <span style={{ fontWeight: 700, color: '#0F172A' }}>{l.action}</span> &bull; {l.performedBy}{' '}
                    <span style={{ color: '#94A3B8', fontSize: 11 }}>({l.timestamp})</span>
                    {l.details && <div style={{ color: '#64748B', fontSize: 11.5 }}>{l.details}</div>}
                  </div>
                ),
              }))}
            />
          </div>
        )}
      </Modal>

      {/* ==================================================================== */}
      {/* 6. MODAL: RAISE NEW QUERY / DOUBT                                    */}
      {/* ==================================================================== */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#D97706' }}>
            <HelpCircle size={20} color="#D97706" />
            <span style={{ fontWeight: 800 }}>Raise Query / Task Clarification</span>
          </div>
        }
        open={isRaiseQueryModalOpen}
        onCancel={() => setIsRaiseQueryModalOpen(false)}
        footer={null}
        width={560}
      >
        <Form form={queryForm} layout="vertical" onFinish={handleRaiseQuery}>
          {/* Select Task (Optional / Auto-filled) */}
          <Form.Item name="taskId" label="Associated Task" rules={[{ required: true, message: 'Please select a task' }]}>
            <Select
              placeholder="Select task to query..."
              showSearch
              optionFilterProp="label"
              options={tasks.map((t) => ({
                value: t.id,
                label: `[${t.taskId}] ${t.title} (${t.assignedToName})`,
              }))}
              onChange={(val) => {
                const found = tasks.find((t) => t.id === val);
                if (found) setSelectedTask(found);
              }}
            />
          </Form.Item>

          <Form.Item name="category" label="Query Category" initialValue="Task Clarification" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'Task Clarification', label: 'Task Clarification' },
                { value: 'Technical Issue', label: 'Technical Issue' },
                { value: 'Requirement Doubt', label: 'Requirement Doubt' },
                { value: 'Access / Permission Issue', label: 'Access / Permission Issue' },
                { value: 'Dependency Issue', label: 'Dependency Issue' },
                { value: 'Other', label: 'Other' },
              ]}
            />
          </Form.Item>

          <Form.Item name="priority" label="Urgency" initialValue="High">
            <Select
              options={[
                { value: 'Critical', label: 'Critical (Blocking Work)' },
                { value: 'High', label: 'High' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Low', label: 'Low' },
              ]}
            />
          </Form.Item>

          <Form.Item name="subject" label="Query Subject" rules={[{ required: true, message: 'Please enter query subject' }]}>
            <Input placeholder="e.g. Missing technical drawing for 45mm seal assembly" />
          </Form.Item>

          <Form.Item name="description" label="Detailed Explanation" rules={[{ required: true, message: 'Explain your question' }]}>
            <Input.TextArea rows={4} placeholder="Describe the doubt or technical obstacle..." />
          </Form.Item>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
            <Button onClick={() => setIsRaiseQueryModalOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" style={{ background: '#D97706', borderColor: '#B45309', fontWeight: 700 }}>
              Submit Query & Notify Manager
            </Button>
          </div>
        </Form>
      </Modal>

      {/* ==================================================================== */}
      {/* 7. MODAL: MANAGER REVIEW & APPROVAL                                  */}
      {/* ==================================================================== */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#059669' }}>
            <ShieldCheck size={20} color="#059669" />
            <span style={{ fontWeight: 800 }}>Manager Review & Task Verification</span>
          </div>
        }
        open={isReviewModalOpen}
        onCancel={() => setIsReviewModalOpen(false)}
        footer={null}
        width={580}
      >
        {selectedTask && (
          <div>
            <div style={{ background: '#F8FAFC', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 12 }}>
              <div>Task: <strong style={{ color: '#0F172A' }}>{selectedTask.title}</strong></div>
              <div>Submitted By: <strong>{selectedTask.assignedToName}</strong> &bull; Actual Hours: <strong>{selectedTask.actualHoursSpent} hrs</strong></div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Review Action:</div>
              <Select
                value={reviewActionType}
                onChange={setReviewActionType}
                style={{ width: '100%' }}
                options={[
                  { value: 'Approve', label: '✅ Approve & Mark Task Completed' },
                  { value: 'Revision', label: '⚠️ Request Revision (Send back to employee)' },
                ]}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Manager Feedback / Comments:</div>
              <Input.TextArea
                rows={3}
                placeholder={
                  reviewActionType === 'Approve'
                    ? 'Work verified against standards. Quality approved.'
                    : 'Specify corrections or missing components needed before signoff...'
                }
                value={reviewComments}
                onChange={(e) => setReviewComments(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button onClick={() => setIsReviewModalOpen(false)}>Cancel</Button>
              <Button
                type="primary"
                onClick={handleManagerReviewSubmit}
                style={{
                  background: reviewActionType === 'Approve' ? '#059669' : '#EF4444',
                  borderColor: reviewActionType === 'Approve' ? '#047857' : '#DC2626',
                  fontWeight: 700,
                }}
              >
                {reviewActionType === 'Approve' ? 'Confirm Approval' : 'Request Revision'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default TaskManagementPage;
