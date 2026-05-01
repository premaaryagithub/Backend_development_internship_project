// src/hooks/useTasks.js
// Custom hook encapsulating all task API calls + local state management

import { useState, useCallback } from 'react';
import api from '../utils/axios';

export const useTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchTasks = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/tasks', { params });
      setTasks(data.data.tasks);
      setPagination(data.data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch tasks.');
    } finally {
      setLoading(false);
    }
  }, []);

  const createTask = useCallback(async (taskData) => {
    try {
      const { data } = await api.post('/tasks', taskData);
      setTasks((prev) => [data.data, ...prev]);
      return { success: true, task: data.data };
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create task.';
      return { success: false, message: msg };
    }
  }, []);

  const updateTask = useCallback(async (id, taskData) => {
    try {
      const { data } = await api.put(`/tasks/${id}`, taskData);
      setTasks((prev) => prev.map((t) => (t.id === id ? data.data : t)));
      return { success: true, task: data.data };
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update task.';
      return { success: false, message: msg };
    }
  }, []);

  const deleteTask = useCallback(async (id) => {
    try {
      await api.delete(`/tasks/${id}`);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to delete task.';
      return { success: false, message: msg };
    }
  }, []);

  return {
    tasks,
    pagination,
    loading,
    error,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
  };
};
