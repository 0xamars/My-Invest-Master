-- Default Supabase privileges grant INSERT/UPDATE/DELETE/TRUNCATE/TRIGGER/
-- REFERENCES on new public tables to anon and authenticated. RLS does not
-- remove those grants. Market tables are written only by the service role.

revoke all privileges on table
  public.market_symbols,
  public.company_profiles,
  public.financial_statements,
  public.financial_ratios,
  public.company_metrics,
  public.market_quotes,
  public.price_history,
  public.data_refresh_state,
  public.market_cache
from public, anon, authenticated;

grant select on table
  public.market_symbols,
  public.company_profiles,
  public.financial_statements,
  public.financial_ratios,
  public.company_metrics,
  public.market_quotes,
  public.price_history,
  public.data_refresh_state
to anon, authenticated;

grant select, insert, update, delete, truncate, references, trigger on table
  public.market_symbols,
  public.company_profiles,
  public.financial_statements,
  public.financial_ratios,
  public.company_metrics,
  public.market_quotes,
  public.price_history,
  public.data_refresh_state,
  public.market_cache
to service_role;

revoke all privileges on sequence
  public.financial_statements_id_seq,
  public.financial_ratios_id_seq,
  public.company_metrics_id_seq
from public, anon, authenticated;

grant usage, select on sequence
  public.financial_statements_id_seq,
  public.financial_ratios_id_seq,
  public.company_metrics_id_seq
to service_role;
