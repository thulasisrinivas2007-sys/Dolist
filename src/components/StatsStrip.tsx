import React from 'react';
import { CheckCircle2, Clock, ListTodo } from 'lucide-react';

interface StatsStripProps {
  total: number;
  pending: number;
  completed: number;
  loading: boolean;
}

export const StatsStrip: React.FC<StatsStripProps> = ({
  total,
  pending,
  completed,
  loading,
}) => {
  const completionPct =
    total > 0 ? Math.round((completed / total) * 100) : 0;

  const cards = [
    {
      label: 'Total Tasks',
      value: total,
      detail:
        total === 0
          ? 'No tasks recorded yet'
          : `${completionPct}% completion rate`,
      valueClass: 'text-[#181424]',
      icon: <ListTodo className="h-4 w-4 text-[#4C1D95]" aria-hidden="true" />,
      iconBg: 'bg-[#F5F3FF]',
    },
    {
      label: 'Pending Tasks',
      value: pending,
      detail:
        pending === 0
          ? total === 0
            ? 'Nothing pending yet'
            : 'All tasks completed'
          : `${pending} ${pending === 1 ? 'task' : 'tasks'} remaining`,
      valueClass: 'text-[#6D28D9]',
      icon: <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />,
      iconBg: 'bg-amber-50',
    },
    {
      label: 'Completed Tasks',
      value: completed,
      detail:
        completed === 0
          ? 'None completed yet'
          : `${completed} ${completed === 1 ? 'task' : 'tasks'} finished`,
      valueClass: 'text-emerald-700',
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />,
      iconBg: 'bg-emerald-50',
    },
  ];

  return (
    <section
      aria-label="Task summary"
      className="rounded-xl border border-[#E8E5F0] bg-white overflow-hidden shadow-2xs"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#EFEFF5]">
        {cards.map((card) => (
          <div key={card.label} className="px-5 py-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#5B5670]">{card.label}</p>
              {loading ? (
                <div className="mt-2 h-8 w-14 rounded bg-[#F5F3FF] animate-pulse" />
              ) : (
                <p
                  className={`mt-1 text-2xl sm:text-3xl font-display font-bold font-mono-tabular tracking-tight ${card.valueClass}`}
                >
                  {card.value}
                </p>
              )}
              <p className="mt-1 text-xs text-[#78718E]">{card.detail}</p>
            </div>
            <div className={`h-9 w-9 rounded-lg ${card.iconBg} flex items-center justify-center shrink-0`}>
              {card.icon}
            </div>
          </div>
        ))}
      </div>
      {total > 0 && (
        <div className="h-1.5 w-full bg-[#F5F3FF]" aria-label={`Overall progress: ${completionPct}%`}>
          <div
            className="h-full bg-[#6D28D9] transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      )}
    </section>
  );
};
