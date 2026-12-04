import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey =
  (import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  (import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  '';

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const supabaseUrl = rawUrl;

export const isSupabaseConfigured =
  isValidHttpUrl(rawUrl) && rawAnonKey.length > 20;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export type SupabaseConnectionState =
  | 'checking'
  | 'connected'
  | 'signed_out'
  | 'unreachable'
  | 'invalid_key'
  | 'missing_table'
  | 'not_configured';

export interface SupabaseHealthResult {
  state: SupabaseConnectionState;
  detail: string;
}

export async function checkSupabaseHealth(
  accessToken?: string | null
): Promise<SupabaseHealthResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      state: 'not_configured',
      detail:
        'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY / VITE_SUPABASE_ANON_KEY in .env.',
    };
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 6000);

  try {
    const authRes = await fetch(`${rawUrl.replace(/\/+$/, '')}/auth/v1/settings`, {
      method: 'GET',
      headers: {
        apikey: rawAnonKey,
      },
      signal: controller.signal,
    });

    if (authRes.status === 401 || authRes.status === 403) {
      let authErrText = '';
      try {
        authErrText = await authRes.text();
      } catch {
        authErrText = '';
      }
      return {
        state: 'invalid_key',
        detail: `Supabase rejected the API key (HTTP ${authRes.status}${authErrText ? `: ${authErrText}` : ''}).`,
      };
    }

    if (!authRes.ok) {
      return {
        state: 'unreachable',
        detail: `Supabase Auth returned HTTP ${authRes.status}. Check your project status in the Supabase dashboard.`,
      };
    }

    const restRes = await fetch(
      `${rawUrl.replace(/\/+$/, '')}/rest/v1/tasks?select=id&limit=1`,
      {
        method: 'GET',
        headers: {
          apikey: rawAnonKey,
          Authorization: `Bearer ${accessToken || rawAnonKey}`,
        },
        signal: controller.signal,
      }
    );

    if (!restRes.ok) {
      let bodyText = '';
      try {
        bodyText = await restRes.text();
      } catch {
        bodyText = '';
      }

      if (restRes.status === 401 || restRes.status === 403) {
        return {
          state: 'invalid_key',
          detail: `Supabase REST API rejected credentials (HTTP ${restRes.status}${bodyText ? `: ${bodyText}` : ''}).`,
        };
      }

      if (
        restRes.status === 404 ||
        bodyText.includes('42P01') ||
        bodyText.includes('PGRST205') ||
        bodyText.includes('does not exist')
      ) {
        return {
          state: 'missing_table',
          detail: `Table "public.tasks" was not found (HTTP ${restRes.status}${bodyText ? `: ${bodyText}` : ''}). Run supabase/schema.sql in Supabase SQL Editor.`,
        };
      }

      return {
        state: 'unreachable',
        detail: `Supabase REST check failed (HTTP ${restRes.status}${bodyText ? `: ${bodyText}` : ''}).`,
      };
    }

    if (!accessToken) {
      return {
        state: 'signed_out',
        detail:
          'Supabase is reachable. Sign in to sync tasks to your cloud database (localStorage active).',
      };
    }

    return {
      state: 'connected',
      detail: 'Connected to Supabase with active session and tasks table.',
    };
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    const errorMessage = err instanceof Error ? err.message : String(err);
    return {
      state: 'unreachable',
      detail: isAbort
        ? `Connection timed out reaching ${rawUrl}.`
        : `Connection failed for ${rawUrl}: ${errorMessage}`,
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export const SUPABASE_SCHEMA_SQL = `-- Run this in your Supabase SQL Editor
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 120),
  description text not null default '' check (char_length(description) <= 1000),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date date null,
  is_completed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists tasks_user_id_created_at_idx
  on public.tasks (user_id, created_at desc);

create index if not exists tasks_user_id_is_completed_idx
  on public.tasks (user_id, is_completed);

alter table public.tasks enable row level security;

drop policy if exists "Users can view their own tasks" on public.tasks;
drop policy if exists "Users can insert their own tasks" on public.tasks;
drop policy if exists "Users can update their own tasks" on public.tasks;
drop policy if exists "Users can delete their own tasks" on public.tasks;

create policy "Users can view their own tasks"
  on public.tasks for select to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert their own tasks"
  on public.tasks for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own tasks"
  on public.tasks for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own tasks"
  on public.tasks for delete to authenticated
  using (auth.uid() = user_id);`;
