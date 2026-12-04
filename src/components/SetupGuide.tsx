import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Database,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import {
  SUPABASE_SCHEMA_SQL,
  checkSupabaseHealth,
  isSupabaseConfigured,
  supabaseUrl,
  type SupabaseHealthResult,
} from '../lib/supabase';

interface SetupGuideProps {
  compact?: boolean;
  health?: SupabaseHealthResult;
  onRefreshHealth?: () => Promise<void> | void;
}

export const SetupGuide: React.FC<SetupGuideProps> = ({
  compact = false,
  health: externalHealth,
  onRefreshHealth,
}) => {
  const [copied, setCopied] = useState(false);
  const [localHealth, setLocalHealth] = useState<SupabaseHealthResult>({
    state: isSupabaseConfigured ? 'checking' : 'not_configured',
    detail: isSupabaseConfigured
      ? 'Checking Supabase connection...'
      : 'Environment keys needed in .env.',
  });
  const [testing, setTesting] = useState(false);

  const activeHealth = externalHealth ?? localHealth;

  const runHealthCheck = useCallback(async () => {
    setTesting(true);
    try {
      if (onRefreshHealth) {
        await onRefreshHealth();
      } else {
        const res = await checkSupabaseHealth(null);
        setLocalHealth(res);
      }
    } finally {
      setTesting(false);
    }
  }, [onRefreshHealth]);

  useEffect(() => {
    if (!externalHealth) {
      void runHealthCheck();
    }
  }, [externalHealth, runHealthCheck]);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className={compact ? 'space-y-6' : 'space-y-6 max-w-4xl'}>
      <div className="rounded-xl border border-[#E8E5F0] bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#EFEFF5]">
          <div>
            <h2 className="text-lg font-display font-bold text-[#181424]">
              Supabase Database &amp; Environment Setup
            </h2>
            <p className="mt-1 text-sm text-[#5B5670]">
              Connect DoList to your Supabase project with Email Auth and Row Level Security.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-xs font-medium text-[#5B5670] whitespace-nowrap">
              {activeHealth.state === 'connected' ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Connected (Authenticated)
                </span>
              ) : activeHealth.state === 'signed_out' ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Reachable (Sign in to sync)
                </span>
              ) : activeHealth.state === 'checking' ? (
                <span className="inline-flex items-center gap-1.5 text-[#5B5670]">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Checking connection...
                </span>
              ) : activeHealth.state === 'unreachable' ? (
                <span className="inline-flex items-center gap-1.5 text-red-700">
                  <WifiOff className="h-4 w-4" aria-hidden="true" />
                  Project URL unreachable
                </span>
              ) : activeHealth.state === 'missing_table' ||
                activeHealth.state === 'invalid_key' ? (
                <span className="inline-flex items-center gap-1.5 text-amber-700">
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  {activeHealth.state === 'missing_table'
                    ? 'Tasks table missing'
                    : 'Invalid API key'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-amber-700">
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  Environment keys needed
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => void runHealthCheck()}
              disabled={testing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E5F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#181424] hover:bg-[#F5F3FF] hover:border-[#D6CCFA] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#6D28D9] ${testing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Test Connection</span>
            </button>
          </div>
        </div>

        <div
          className={`mt-4 rounded-lg border p-3.5 text-xs leading-relaxed ${
            activeHealth.state === 'connected' || activeHealth.state === 'signed_out'
              ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900'
              : activeHealth.state === 'unreachable' ||
                  activeHealth.state === 'invalid_key'
                ? 'border-red-200 bg-red-50/60 text-red-900'
                : 'border-amber-200 bg-amber-50/60 text-amber-900'
          }`}
        >
          <p className="font-semibold">
            {supabaseUrl
              ? `Target URL: ${supabaseUrl}`
              : 'Target URL: Not configured'}
          </p>
          <p className="mt-0.5">{activeHealth.detail}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-5 border-b border-[#EFEFF5]">
          <div>
            <p className="text-xs font-semibold text-[#6D28D9]">01. Environment Variables</p>
            <p className="mt-1.5 text-sm text-[#5B5670] leading-relaxed">
              Add <code className="font-mono-tabular text-xs bg-[#F5F3FF] px-1.5 py-0.5 rounded text-[#4C1D95]">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono-tabular text-xs bg-[#F5F3FF] px-1.5 py-0.5 rounded text-[#4C1D95]">VITE_SUPABASE_PUBLISHABLE_KEY</code>{' '}
              (or <code className="font-mono-tabular text-xs bg-[#F5F3FF] px-1.5 py-0.5 rounded text-[#4C1D95]">VITE_SUPABASE_ANON_KEY</code>) in <code className="font-mono-tabular text-xs bg-[#F5F3FF] px-1.5 py-0.5 rounded text-[#4C1D95]">.env</code>.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6D28D9]">02. Run Table &amp; RLS SQL</p>
            <p className="mt-1.5 text-sm text-[#5B5670] leading-relaxed">
              Paste the SQL below into Supabase SQL Editor to create <code className="font-mono-tabular text-xs bg-[#F5F3FF] px-1.5 py-0.5 rounded text-[#4C1D95]">public.tasks</code> and enable per-user Row Level Security.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6D28D9]">03. Email Auth &amp; Safety</p>
            <p className="mt-1.5 text-sm text-[#5B5670] leading-relaxed">
              Enable Email/Password under Authentication &rarr; Providers. Never place your <code className="font-mono-tabular text-xs bg-[#F5F3FF] px-1.5 py-0.5 rounded text-[#4C1D95]">service_role</code> key in frontend variables.
            </p>
          </div>
        </div>

        <div className="pt-5">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#181424]">
              <Database className="h-4 w-4 text-[#6D28D9]" aria-hidden="true" />
              <span>supabase/schema.sql</span>
            </div>
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E5F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#181424] hover:bg-[#F5F3FF] hover:border-[#D6CCFA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copied SQL</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#6D28D9]" aria-hidden="true" />
                  <span>Copy SQL</span>
                </>
              )}
            </button>
          </div>

          <pre className="overflow-x-auto rounded-lg border border-[#E8E5F0] bg-[#FAF9FD] p-4 text-xs font-mono-tabular text-[#2E2744] leading-relaxed">
            <code>{SUPABASE_SCHEMA_SQL}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
