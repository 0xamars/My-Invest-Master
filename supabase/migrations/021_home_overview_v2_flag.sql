-- Allow home_overview_v2 on per-account feature flag overrides.
-- Updates the check constraint introduced in 019_admin_and_flags.sql.
-- No new tables.

alter table public.feature_flag_overrides
  drop constraint if exists feature_flag_overrides_flag_check;

alter table public.feature_flag_overrides
  add constraint feature_flag_overrides_flag_check check (
    flag in (
      'bank_connect',
      'fmp_display',
      'retire_no_login_planner',
      'home_overview_v2'
    )
  );
