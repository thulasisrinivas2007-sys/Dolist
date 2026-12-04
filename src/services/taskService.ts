import { supabase } from '../lib/supabase';
import type { TaskFormValues, TaskPriority, TaskRecord } from '../types/task';

const LOCAL_STORAGE_KEY = 'dolist_tasks_v1';
export const LOCAL_USER_ID = 'local-workspace';

const VALID_PRIORITIES: TaskPriority[] = ['low', 'medium', 'high'];

function requireClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) to your .env file.'
    );
  }
  return supabase;
}

function generateLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function sortTasksDefault(tasks: TaskRecord[]): TaskRecord[] {
  return [...tasks].sort((a, b) => {
    if (a.is_completed !== b.is_completed) {
      return a.is_completed ? 1 : -1;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

function sanitizeStoredTask(raw: unknown): TaskRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || typeof item.title !== 'string') return null;
  const title = item.title.trim();
  if (!title) return null;

  const priority =
    typeof item.priority === 'string' &&
    VALID_PRIORITIES.includes(item.priority as TaskPriority)
      ? (item.priority as TaskPriority)
      : 'medium';

  return {
    id: item.id,
    user_id: typeof item.user_id === 'string' ? item.user_id : LOCAL_USER_ID,
    title,
    description: typeof item.description === 'string' ? item.description : '',
    priority,
    due_date:
      typeof item.due_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.due_date)
        ? item.due_date
        : null,
    is_completed: Boolean(item.is_completed),
    created_at:
      typeof item.created_at === 'string' && !Number.isNaN(Date.parse(item.created_at))
        ? item.created_at
        : new Date().toISOString(),
  };
}

function readLocalTasks(): TaskRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortTasksDefault(
      parsed.map(sanitizeStoredTask).filter((item): item is TaskRecord => item !== null)
    );
  } catch {
    return [];
  }
}

function writeLocalTasks(tasks: TaskRecord[]): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    throw new Error(
      'Could not save tasks to localStorage. Please check your browser storage permissions or available space.'
    );
  }
}

export async function fetchTasks(userId: string): Promise<TaskRecord[]> {
  if (userId === LOCAL_USER_ID) {
    return readLocalTasks();
  }

  const client = requireClient();
  const { data, error } = await client
    .from('tasks')
    .select('id, user_id, title, description, priority, due_date, is_completed, created_at')
    .eq('user_id', userId)
    .order('is_completed', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as TaskRecord[];
}

export async function createTask(
  userId: string,
  values: TaskFormValues
): Promise<TaskRecord> {
  const cleanTitle = values.title.trim();
  if (!cleanTitle) {
    throw new Error('Task title is required.');
  }

  if (userId === LOCAL_USER_ID) {
    const newTask: TaskRecord = {
      id: generateLocalId(),
      user_id: LOCAL_USER_ID,
      title: cleanTitle,
      description: values.description.trim(),
      priority: values.priority,
      due_date: values.due_date ? values.due_date : null,
      is_completed: Boolean(values.is_completed),
      created_at: new Date().toISOString(),
    };
    const next = sortTasksDefault([newTask, ...readLocalTasks()]);
    writeLocalTasks(next);
    return newTask;
  }

  const client = requireClient();
  const payload = {
    user_id: userId,
    title: cleanTitle,
    description: values.description.trim(),
    priority: values.priority,
    due_date: values.due_date ? values.due_date : null,
    is_completed: Boolean(values.is_completed),
  };

  const { data, error } = await client
    .from('tasks')
    .insert(payload)
    .select('id, user_id, title, description, priority, due_date, is_completed, created_at')
    .single();

  if (error) {
    throw error;
  }

  return data as TaskRecord;
}

export async function updateTask(
  userId: string,
  taskId: string,
  values: TaskFormValues
): Promise<TaskRecord> {
  const cleanTitle = values.title.trim();
  if (!cleanTitle) {
    throw new Error('Task title is required.');
  }

  if (userId === LOCAL_USER_ID) {
    const existing = readLocalTasks();
    const target = existing.find((item) => item.id === taskId);
    if (!target) {
      throw new Error('Task not found.');
    }
    const updated: TaskRecord = {
      ...target,
      title: cleanTitle,
      description: values.description.trim(),
      priority: values.priority,
      due_date: values.due_date ? values.due_date : null,
      is_completed:
        typeof values.is_completed === 'boolean'
          ? values.is_completed
          : target.is_completed,
    };
    const next = sortTasksDefault(
      existing.map((item) => (item.id === taskId ? updated : item))
    );
    writeLocalTasks(next);
    return updated;
  }

  const client = requireClient();
  const payload: {
    title: string;
    description: string;
    priority: TaskPriority;
    due_date: string | null;
    is_completed?: boolean;
  } = {
    title: cleanTitle,
    description: values.description.trim(),
    priority: values.priority,
    due_date: values.due_date ? values.due_date : null,
  };

  if (typeof values.is_completed === 'boolean') {
    payload.is_completed = values.is_completed;
  }

  const { data, error } = await client
    .from('tasks')
    .update(payload)
    .eq('id', taskId)
    .eq('user_id', userId)
    .select('id, user_id, title, description, priority, due_date, is_completed, created_at')
    .single();

  if (error) {
    throw error;
  }

  return data as TaskRecord;
}

export async function toggleTaskCompletion(
  userId: string,
  taskId: string,
  isCompleted: boolean
): Promise<TaskRecord> {
  if (userId === LOCAL_USER_ID) {
    const existing = readLocalTasks();
    const target = existing.find((item) => item.id === taskId);
    if (!target) {
      throw new Error('Task not found.');
    }
    const updated: TaskRecord = {
      ...target,
      is_completed: isCompleted,
    };
    const next = sortTasksDefault(
      existing.map((item) => (item.id === taskId ? updated : item))
    );
    writeLocalTasks(next);
    return updated;
  }

  const client = requireClient();
  const { data, error } = await client
    .from('tasks')
    .update({ is_completed: isCompleted })
    .eq('id', taskId)
    .eq('user_id', userId)
    .select('id, user_id, title, description, priority, due_date, is_completed, created_at')
    .single();

  if (error) {
    throw error;
  }

  return data as TaskRecord;
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  if (userId === LOCAL_USER_ID) {
    const existing = readLocalTasks();
    const next = existing.filter((item) => item.id !== taskId);
    writeLocalTasks(next);
    return;
  }

  const client = requireClient();
  const { error } = await client
    .from('tasks')
    .delete()
    .eq('id', taskId)
    .eq('user_id', userId);

  if (error) {
    throw error;
  }
}
