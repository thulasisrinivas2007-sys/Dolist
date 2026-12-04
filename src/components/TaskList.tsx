import React from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { formatCreatedDate, formatDueDate } from '../lib/validation';
import type { TaskPriority, TaskRecord } from '../types/task';

interface TaskListProps {
  tasks: TaskRecord[];
  totalTaskCount: number;
  loading: boolean;
  togglingIds: Record<string, boolean>;
  onToggleComplete: (task: TaskRecord) => void;
  onEditTask: (task: TaskRecord) => void;
  onDeleteRequest: (task: TaskRecord) => void;
  onCreateTask: () => void;
  onResetFilters: () => void;
  onLoadSampleTasks?: () => void;
}

const PRIORITY_STYLES: Record<
  TaskPriority,
  { label: string; badgeClass: string }
> = {
  high: {
    label: 'High priority',
    badgeClass: 'bg-red-50 text-red-700 border-red-200/80',
  },
  medium: {
    label: 'Medium priority',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200/80',
  },
  low: {
    label: 'Low priority',
    badgeClass: 'bg-slate-100 text-[#5B5670] border-slate-200/80',
  },
};

export const TaskList: React.FC<TaskListProps> = ({
  tasks,
  totalTaskCount,
  loading,
  togglingIds,
  onToggleComplete,
  onEditTask,
  onDeleteRequest,
  onCreateTask,
  onResetFilters,
  onLoadSampleTasks,
}) => {
  if (loading) {
    return (
      <div
        className="rounded-xl border border-[#E8E5F0] bg-white divide-y divide-[#EFEFF5]"
        aria-busy="true"
        aria-label="Loading tasks"
      >
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="p-4 sm:p-5 flex items-start gap-4">
            <div className="h-6 w-6 rounded-md bg-[#F5F3FF] shrink-0 animate-pulse mt-0.5" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-48 rounded bg-[#F5F3FF] animate-pulse" />
              <div className="h-3.5 w-72 max-w-full rounded bg-[#FAF9FD] animate-pulse" />
              <div className="h-3 w-40 rounded bg-[#FAF9FD] animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (totalTaskCount === 0) {
    return (
      <div className="rounded-xl border border-[#E8E5F0] bg-white px-6 py-14 text-center">
        <div className="mx-auto mb-4 h-11 w-11 rounded-xl bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center">
          <ClipboardList className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="text-base font-display font-bold text-[#181424]">
          No tasks yet
        </h3>
        <p className="mt-1.5 text-sm text-[#5B5670] max-w-sm mx-auto">
          Add your first task with a title, description, priority, and due date to start organizing your day.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onCreateTask}
            className="inline-flex items-center gap-2 rounded-lg bg-[#6D28D9] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5B21B6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Task</span>
          </button>
          {onLoadSampleTasks && (
            <button
              type="button"
              onClick={onLoadSampleTasks}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E8E5F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#181424] hover:bg-[#F5F3FF] hover:border-[#D6CCFA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4 text-[#6D28D9]" aria-hidden="true" />
              <span>Load Sample Tasks</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="rounded-xl border border-[#E8E5F0] bg-white px-6 py-12 text-center">
        <h3 className="text-base font-display font-bold text-[#181424]">
          No matching tasks
        </h3>
        <p className="mt-1.5 text-sm text-[#5B5670]">
          Adjust your search query or filters to see your other tasks.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#E8E5F0] bg-white px-4 py-2 text-xs font-semibold text-[#181424] hover:bg-[#F5F3FF] hover:border-[#D6CCFA] transition-colors whitespace-nowrap"
        >
          Reset Filters
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {tasks.map((task) => {
        const isToggling = Boolean(togglingIds[task.id]);
        const priorityInfo = PRIORITY_STYLES[task.priority] ?? PRIORITY_STYLES.medium;
        const dueInfo = formatDueDate(task.due_date, task.is_completed);
        const createdText = formatCreatedDate(task.created_at);

        return (
          <article
            key={task.id}
            className={`group rounded-xl border bg-white px-4 py-4 sm:px-5 sm:py-4.5 flex items-start gap-3.5 transition-all ${
              task.is_completed
                ? 'border-[#EFEFF5] bg-[#FCFBFE]'
                : 'border-[#E8E5F0] hover:border-[#D6CCFA] shadow-2xs'
            }`}
          >
            {/* Completion Toggle */}
            <button
              type="button"
              onClick={() => onToggleComplete(task)}
              disabled={isToggling}
              aria-label={
                task.is_completed
                  ? `Mark "${task.title}" as pending`
                  : `Mark "${task.title}" as completed`
              }
              aria-pressed={task.is_completed}
              className="flex h-10 w-10 -ml-2 -mt-1.5 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] shrink-0"
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${
                  task.is_completed
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-[#C8C2D8] bg-white group-hover:border-[#6D28D9]'
                }`}
              >
                {isToggling ? (
                  <Loader2
                    className={`h-3.5 w-3.5 animate-spin ${
                      task.is_completed ? 'text-white' : 'text-[#6D28D9]'
                    }`}
                    aria-hidden="true"
                  />
                ) : task.is_completed ? (
                  <Check className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
                ) : null}
              </span>
            </button>

            {/* Task Content */}
            <div className="min-w-0 flex-1">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={`text-sm sm:text-[15px] font-semibold leading-snug break-words ${
                        task.is_completed
                          ? 'line-through text-[#78718E]'
                          : 'text-[#181424]'
                      }`}
                    >
                      {task.title}
                    </h3>
                  </div>

                  {task.description ? (
                    <p
                      className={`mt-1.5 text-sm leading-relaxed break-words whitespace-pre-line ${
                        task.is_completed ? 'text-[#8E88A3]' : 'text-[#5B5670]'
                      }`}
                    >
                      {task.description}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs italic text-[#9E97B0]">
                      No description provided
                    </p>
                  )}

                  {/* Metadata Badges */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium ${
                        task.is_completed
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                          : 'bg-[#F5F3FF] text-[#5B21B6] border-[#E4DCFD]'
                      }`}
                    >
                      {task.is_completed ? (
                        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      ) : (
                        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                      )}
                      <span>{task.is_completed ? 'Completed' : 'Pending'}</span>
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium ${priorityInfo.badgeClass}`}
                    >
                      {task.priority === 'high' && (
                        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                      )}
                      <span>{priorityInfo.label}</span>
                    </span>

                    {dueInfo ? (
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-tabular ${
                          dueInfo.isOverdue
                            ? 'bg-red-50 text-red-700 border-red-200/80 font-semibold'
                            : dueInfo.isToday
                              ? 'bg-[#F5F3FF] text-[#6D28D9] border-[#D6CCFA] font-medium'
                              : 'bg-[#FAF9FD] text-[#5B5670] border-[#E8E5F0]'
                        }`}
                      >
                        <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{dueInfo.label}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#EFEFF5] bg-[#FAF9FD] px-2 py-0.5 text-[#78718E]">
                        <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>No due date</span>
                      </span>
                    )}

                    {createdText && (
                      <span className="font-mono-tabular text-[#78718E] ml-0.5">
                        Added {createdText}
                      </span>
                    )}
                  </div>
                </div>

                {/* Row Actions */}
                <div className="flex items-center gap-1 shrink-0 -mr-1.5 sm:mt-0 mt-1">
                  <button
                    type="button"
                    onClick={() => onEditTask(task)}
                    aria-label={`Edit "${task.title}"`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-transparent px-2.5 text-xs font-semibold text-[#5B5670] hover:border-[#E4DCFD] hover:bg-[#F5F3FF] hover:text-[#4C1D95] focus-visible:outline-2 focus-visible:outline-[#6D28D9] transition-colors whitespace-nowrap"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRequest(task)}
                    aria-label={`Delete "${task.title}"`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-transparent px-2.5 text-xs font-semibold text-[#5B5670] hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-red-600 transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
};
