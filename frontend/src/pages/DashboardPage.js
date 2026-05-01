// src/pages/DashboardPage.js

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../hooks/useTasks';
import TaskModal from '../components/TaskModal';

const statusBadge = {
  TODO: 'badge badge-todo',
  IN_PROGRESS: 'badge badge-progress',
  DONE: 'badge badge-done',
};

const priorityBadge = {
  LOW: 'badge badge-low',
  MEDIUM: 'badge badge-medium',
  HIGH: 'badge badge-high',
};

const statusLabel = { TODO: 'To Do', IN_PROGRESS: 'In Progress', DONE: 'Done' };

export default function DashboardPage() {
  const { user, logout, isAdmin } = useAuth();
  const { tasks, pagination, loading, error, fetchTasks, createTask, updateTask, deleteTask } = useTasks();

  const [modalOpen, setModalOpen] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  // Filter state (client-side query params)
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    search: '',
    status: '',
    priority: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });

  // Debounced search
  const [searchInput, setSearchInput] = useState('');
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: searchInput, page: 1 }));
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Fetch whenever filters change
  useEffect(() => {
    const params = {};
    Object.entries(filters).forEach(([k, v]) => { if (v !== '') params[k] = v; });
    fetchTasks(params);
  }, [filters, fetchTasks]);

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleSave = async (formData) => {
    let result;
    if (editTask) {
      result = await updateTask(editTask.id, formData);
      if (result.success) { showSuccess('Task updated!'); setModalOpen(false); setEditTask(null); }
    } else {
      result = await createTask(formData);
      if (result.success) { showSuccess('Task created!'); setModalOpen(false); }
    }
    return result;
  };

  const handleEdit = (task) => {
    setEditTask(task);
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    const result = await deleteTask(id);
    if (result.success) showSuccess('Task deleted.');
  };

  const handleNewTask = () => {
    setEditTask(null);
    setModalOpen(true);
  };

  // Compute stats from current task list
  const stats = useMemo(() => ({
    total: pagination?.total || 0,
    TODO: tasks.filter((t) => t.status === 'TODO').length,
    IN_PROGRESS: tasks.filter((t) => t.status === 'IN_PROGRESS').length,
    DONE: tasks.filter((t) => t.status === 'DONE').length,
  }), [tasks, pagination]);

  return (
    <div className="dashboard">
      {/* Navbar */}
      <nav className="navbar">
        <span className="nav-logo">⚡ TaskFlow</span>
        <div className="nav-user">
          <span className="nav-badge">{user?.name}</span>
          {isAdmin && <span className="nav-badge admin-badge">ADMIN</span>}
          <button className="btn btn-ghost" onClick={logout}>Sign out</button>
        </div>
      </nav>

      <div className="dashboard-content">
        {/* Stats */}
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-label">Total</div>
            <div className="stat-value stat-total">{stats.total}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">To Do</div>
            <div className="stat-value stat-todo">{stats.TODO}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">In Progress</div>
            <div className="stat-value stat-progress">{stats.IN_PROGRESS}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Done</div>
            <div className="stat-value stat-done">{stats.DONE}</div>
          </div>
        </div>

        {/* Alerts */}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        {/* Section header */}
        <div className="section-header">
          <span className="section-title">My Tasks</span>
          <button className="btn btn-primary btn-sm" style={{ width: 'auto' }} onClick={handleNewTask}>
            + New Task
          </button>
        </div>

        {/* Filters */}
        <div className="controls">
          <input
            className="search-input"
            placeholder="Search tasks..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <select
            className="filter-select"
            value={filters.status}
            onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))}
          >
            <option value="">All Status</option>
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="DONE">Done</option>
          </select>
          <select
            className="filter-select"
            value={filters.priority}
            onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value, page: 1 }))}
          >
            <option value="">All Priority</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>
          <select
            className="filter-select"
            value={`${filters.sortBy}-${filters.sortOrder}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split('-');
              setFilters((p) => ({ ...p, sortBy, sortOrder, page: 1 }));
            }}
          >
            <option value="createdAt-desc">Newest first</option>
            <option value="createdAt-asc">Oldest first</option>
            <option value="priority-desc">High priority first</option>
            <option value="title-asc">Title A–Z</option>
          </select>
        </div>

        {/* Task list */}
        {loading ? (
          <div className="loading-center"><span className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} /></div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <div className="empty-title">No tasks found</div>
            <div className="empty-text">Create your first task to get started.</div>
          </div>
        ) : (
          <div className="task-list">
            {tasks.map((task) => (
              <div key={task.id} className="task-card">
                <div className="task-body">
                  <div className="task-title">{task.title}</div>
                  {task.description && (
                    <div className="task-desc">{task.description}</div>
                  )}
                  <div className="task-meta">
                    <span className={statusBadge[task.status]}>{statusLabel[task.status]}</span>
                    <span className={priorityBadge[task.priority]}>{task.priority}</span>
                    {isAdmin && (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        by {task.user?.name}
                      </span>
                    )}
                  </div>
                </div>
                <div className="task-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(task)}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(task.id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="pagination">
            <button
              className="btn btn-ghost btn-sm"
              disabled={!pagination.hasPrev}
              onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
            >
              ← Prev
            </button>
            <span className="page-info">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              className="btn btn-ghost btn-sm"
              disabled={!pagination.hasNext}
              onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
            >
              Next →
            </button>
          </div>
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <TaskModal
          task={editTask}
          onSave={handleSave}
          onClose={() => { setModalOpen(false); setEditTask(null); }}
        />
      )}
    </div>
  );
}
