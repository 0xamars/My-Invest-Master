-- Warehouse and feed cache tables are server-managed.
-- RLS policies do not grant table privileges. Explicit GRANTs are required
-- so the service role can read and write, and so anon/authenticated can
-- read the public market tables the policies already allow.
-- market_cache stays service-role only (search keys are not for the browser).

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

grant select, insert, update, delete on table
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

grant usage, select on sequence public.financial_statements_id_seq to service_role;
grant usage, select on sequence public.financial_ratios_id_seq to service_role;
grant usage, select on sequence public.company_metrics_id_seq to service_role;
