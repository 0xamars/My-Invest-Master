-- Watchlist comparison toggles live on the existing preferences row.
-- Signed-in users can read the table (migration 001) and may write this
-- column. plan stays locked (migration 017).
-- quote_change is a shared warehouse dataset, not per user.

alter table public.user_preferences
  add column if not exists watchlist_view jsonb not null default '{}'::jsonb;

comment on column public.user_preferences.watchlist_view is
  'Per-account watchlist comparison toggles. Not a recommendation setting.';

grant insert (watchlist_view)
  on table public.user_preferences
  to authenticated;

grant update (watchlist_view)
  on table public.user_preferences
  to authenticated;

alter table public.company_metrics
  drop constraint if exists company_metrics_dataset_check;

alter table public.company_metrics
  add constraint company_metrics_dataset_check
  check (
    dataset in (
      'key_metrics',
      'key_metrics_ttm',
      'key_metrics_annual',
      'financial_scores',
      'enterprise_values',
      'owner_earnings',
      'growth',
      'estimates',
      'street_consensus',
      'investor_events',
      'peers',
      'dcf',
      'ratios_ttm',
      'ratios_annual',
      'quote_change'
    )
  );
