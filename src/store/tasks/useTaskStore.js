import { create } from 'zustand';
import { taskService } from '@/features/tasks/services/taskService';

export const useTaskStore = create((set) => ({
  tasks: [],
  isLoading: false,
  error: null,
  taskToDelete: null,
  setTaskToDelete: (id) => set({ taskToDelete: id }),
  taskToEdit: null,
  isTaskModalOpen: false,
  openTaskModal: (task = null) => set({ isTaskModalOpen: true, taskToEdit: task }),
  closeTaskModal: () => set({ isTaskModalOpen: false, taskToEdit: null }),
  
  taskToReassign: null,
  isAssigneeModalOpen: false,
  openAssigneeModal: (task) => set({ isAssigneeModalOpen: true, taskToReassign: task }),
  closeAssigneeModal: () => set({ isAssigneeModalOpen: false, taskToReassign: null }),
  
  fetchTasks: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const data = await taskService.getTasks(params);
      set({ tasks: data, isLoading: false });
    } catch (error) {
      set({ error: error.message || 'Failed to fetch tasks', isLoading: false });
    }
  },

  addTask: async (task) => {
    set({ isLoading: true, error: null });
    try {
      const newTask = await taskService.createTask(task);
      set((state) => ({ tasks: [...state.tasks, newTask], isLoading: false }));
    } catch (error) {
      set({ error: error.message || 'Failed to create task', isLoading: false });
    }
  },

  updateTask: async (id, updates) => {
    set({ isLoading: true, error: null });
    try {
      const updatedTask = await taskService.updateTask(id, updates);
      set((state) => ({
        tasks: state.tasks.map(task => (task.task_id || task.id) === id ? updatedTask : task),
        isLoading: false
      }));
    } catch (error) {
      set({ error: error.message || 'Failed to update task', isLoading: false });
    }
  },

  deleteTask: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await taskService.deleteTask(id);
      set((state) => ({
        tasks: state.tasks.filter(task => (task.task_id || task.id) !== id),
        isLoading: false
      }));
    } catch (error) {
      set({ error: error.message || 'Failed to delete task', isLoading: false });
    }
  }
}));
