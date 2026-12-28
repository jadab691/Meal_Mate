-- Meal Mate baseline schema for Supabase Postgres.
-- Auth users are managed by Supabase; this migration only references auth.users.

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.messes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(btrim(name)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE public.members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes (id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(btrim(name)) > 0),
  phone TEXT NOT NULL DEFAULT '',
  joined_on DATE NOT NULL DEFAULT CURRENT_DATE,
  left_on DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (id, mess_id),
  CHECK (left_on IS NULL OR left_on >= joined_on)
);

CREATE TABLE public.daily_meals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes (id) ON DELETE CASCADE,
  member_id UUID NOT NULL,
  meal_date DATE NOT NULL,
  breakfast BOOLEAN NOT NULL DEFAULT FALSE,
  lunch BOOLEAN NOT NULL DEFAULT FALSE,
  dinner BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (mess_id, member_id, meal_date),
  FOREIGN KEY (member_id, mess_id)
    REFERENCES public.members (id, mess_id) ON DELETE CASCADE
);

CREATE TABLE public.guest_meals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes (id) ON DELETE CASCADE,
  host_member_id UUID NOT NULL,
  meal_date DATE NOT NULL,
  meal_count INTEGER NOT NULL CHECK (meal_count > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  FOREIGN KEY (host_member_id, mess_id)
    REFERENCES public.members (id, mess_id) ON DELETE CASCADE
);

CREATE TABLE public.market_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes (id) ON DELETE CASCADE,
  buyer_member_id UUID NOT NULL,
  product TEXT NOT NULL CHECK (length(btrim(product)) > 0),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  purchased_on DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  FOREIGN KEY (buyer_member_id, mess_id)
    REFERENCES public.members (id, mess_id) ON DELETE CASCADE
);

CREATE TABLE public.member_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes (id) ON DELETE CASCADE,
  member_id UUID NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  paid_on DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  FOREIGN KEY (member_id, mess_id)
    REFERENCES public.members (id, mess_id) ON DELETE CASCADE
);

CREATE TABLE public.utility_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes (id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(btrim(name)) > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (mess_id, name),
  UNIQUE (id, mess_id)
);

CREATE TABLE public.monthly_utility_bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes (id) ON DELETE CASCADE,
  utility_type_id UUID NOT NULL,
  bill_month DATE NOT NULL
    CHECK (bill_month = date_trunc('month', bill_month)::DATE),
  amount NUMERIC(12, 2) CHECK (amount IS NULL OR amount >= 0),
  is_allocated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE (mess_id, utility_type_id, bill_month),
  UNIQUE (id, mess_id),
  FOREIGN KEY (utility_type_id, mess_id)
    REFERENCES public.utility_types (id, mess_id) ON DELETE CASCADE
);

-- Each row is an equal-share snapshot for a member selected by the owner.
-- Payments are applied to the member's combined monthly balance, not this row.
CREATE TABLE public.utility_member_dues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes (id) ON DELETE CASCADE,
  utility_bill_id UUID NOT NULL,
  member_id UUID NOT NULL,
  amount_due NUMERIC(12, 2) NOT NULL CHECK (amount_due >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (utility_bill_id, member_id),
  FOREIGN KEY (utility_bill_id, mess_id)
    REFERENCES public.monthly_utility_bills (id, mess_id) ON DELETE CASCADE,
  FOREIGN KEY (member_id, mess_id)
    REFERENCES public.members (id, mess_id) ON DELETE CASCADE
);

CREATE INDEX idx_messes_owner_id
  ON public.messes (owner_id)
  WHERE deleted_at IS NULL;
CREATE INDEX idx_members_mess_active
  ON public.members (mess_id, is_active)
  WHERE deleted_at IS NULL;
CREATE INDEX idx_daily_meals_mess_date
  ON public.daily_meals (mess_id, meal_date)
  WHERE deleted_at IS NULL;
CREATE INDEX idx_guest_meals_mess_date
  ON public.guest_meals (mess_id, meal_date)
  WHERE deleted_at IS NULL;
CREATE INDEX idx_market_purchases_mess_date
  ON public.market_purchases (mess_id, purchased_on)
  WHERE deleted_at IS NULL;
CREATE INDEX idx_member_payments_mess_date
  ON public.member_payments (mess_id, paid_on)
  WHERE deleted_at IS NULL;
CREATE INDEX idx_utility_types_mess_active
  ON public.utility_types (mess_id, is_active)
  WHERE deleted_at IS NULL;
CREATE INDEX idx_utility_bills_mess_month
  ON public.monthly_utility_bills (mess_id, bill_month)
  WHERE deleted_at IS NULL;
CREATE INDEX idx_unallocated_utility_bills
  ON public.monthly_utility_bills (mess_id, bill_month)
  WHERE is_allocated = FALSE AND deleted_at IS NULL;
CREATE INDEX idx_utility_dues_member
  ON public.utility_member_dues (mess_id, member_id);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_messes_updated_at
  BEFORE UPDATE ON public.messes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_members_updated_at
  BEFORE UPDATE ON public.members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_daily_meals_updated_at
  BEFORE UPDATE ON public.daily_meals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_guest_meals_updated_at
  BEFORE UPDATE ON public.guest_meals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_market_purchases_updated_at
  BEFORE UPDATE ON public.market_purchases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_member_payments_updated_at
  BEFORE UPDATE ON public.member_payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_utility_types_updated_at
  BEFORE UPDATE ON public.utility_types
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_monthly_utility_bills_updated_at
  BEFORE UPDATE ON public.monthly_utility_bills
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_utility_member_dues_updated_at
  BEFORE UPDATE ON public.utility_member_dues
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.invalidate_utility_allocation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.amount IS DISTINCT FROM OLD.amount
     OR NEW.bill_month IS DISTINCT FROM OLD.bill_month
     OR NEW.mess_id IS DISTINCT FROM OLD.mess_id THEN
    NEW.is_allocated := FALSE;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER invalidate_utility_allocation_on_bill_change
  BEFORE UPDATE OF amount, bill_month, mess_id
  ON public.monthly_utility_bills
  FOR EACH ROW EXECUTE FUNCTION public.invalidate_utility_allocation();

CREATE OR REPLACE FUNCTION public.owns_mess(p_mess_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.messes AS m
    WHERE m.id = p_mess_id
      AND m.owner_id = (SELECT auth.uid())
      AND m.deleted_at IS NULL
  );
$$;

REVOKE ALL ON FUNCTION public.owns_mess(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.owns_mess(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user_signup()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_full_name TEXT;
  v_mess_name TEXT;
  v_mess_id UUID;
BEGIN
  v_full_name := COALESCE(
    NULLIF(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'Mess Owner'
  );
  v_mess_name := COALESCE(
    NULLIF(btrim(NEW.raw_user_meta_data ->> 'mess_name'), ''),
    v_full_name || '''s Mess'
  );

  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, v_full_name)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.messes (owner_id, name)
  VALUES (NEW.id, v_mess_name)
  RETURNING id INTO v_mess_id;

  INSERT INTO public.utility_types (mess_id, name)
  VALUES
    (v_mess_id, 'House Rent'),
    (v_mess_id, 'Electricity Bill'),
    (v_mess_id, 'Gas Bill'),
    (v_mess_id, 'Wifi Bill'),
    (v_mess_id, 'Cook Bill');

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user_signup() FROM PUBLIC;

CREATE TRIGGER on_auth_user_created_meal_mate
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_signup();

CREATE OR REPLACE FUNCTION public.allocate_utility_bill(
  p_utility_bill_id UUID,
  p_member_ids UUID[]
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_mess_id UUID;
  v_bill_month DATE;
  v_month_end DATE;
  v_amount NUMERIC(12, 2);
  v_amount_cents BIGINT;
  v_input_count INTEGER;
  v_valid_count INTEGER;
BEGIN
  SELECT b.mess_id, b.bill_month, b.amount
    INTO v_mess_id, v_bill_month, v_amount
  FROM public.monthly_utility_bills AS b
  WHERE b.id = p_utility_bill_id
    AND b.deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND OR NOT public.owns_mess(v_mess_id) THEN
    RAISE EXCEPTION 'Utility bill not found or access denied'
      USING ERRCODE = '42501';
  END IF;

  IF v_amount IS NULL THEN
    RAISE EXCEPTION 'Set the bill amount before allocating it'
      USING ERRCODE = '22023';
  END IF;

  IF p_member_ids IS NULL OR cardinality(p_member_ids) = 0 THEN
    RAISE EXCEPTION 'Select at least one member for the utility split'
      USING ERRCODE = '22023';
  END IF;

  SELECT count(*)
    INTO v_input_count
  FROM (
    SELECT DISTINCT selected.member_id
    FROM unnest(p_member_ids) AS selected(member_id)
    WHERE selected.member_id IS NOT NULL
  ) AS unique_members;

  IF v_input_count <> cardinality(p_member_ids) THEN
    RAISE EXCEPTION 'Member IDs must be non-null and unique'
      USING ERRCODE = '22023';
  END IF;

  v_month_end := (v_bill_month + INTERVAL '1 month - 1 day')::DATE;

  SELECT count(*)
    INTO v_valid_count
  FROM public.members AS m
  WHERE m.id = ANY (p_member_ids)
    AND m.mess_id = v_mess_id
    AND m.deleted_at IS NULL
    AND m.joined_on <= v_month_end
    AND (m.left_on IS NULL OR m.left_on >= v_bill_month);

  IF v_valid_count <> cardinality(p_member_ids) THEN
    RAISE EXCEPTION 'Every selected member must belong to this mess and overlap the bill month'
      USING ERRCODE = '22023';
  END IF;

  v_amount_cents := round(v_amount * 100)::BIGINT;

  DELETE FROM public.utility_member_dues
  WHERE utility_bill_id = p_utility_bill_id;

  WITH selected_members AS (
    SELECT
      m.id AS member_id,
      row_number() OVER (ORDER BY m.id) AS row_number,
      count(*) OVER () AS member_count
    FROM public.members AS m
    WHERE m.id = ANY (p_member_ids)
      AND m.mess_id = v_mess_id
      AND m.deleted_at IS NULL
      AND m.joined_on <= v_month_end
      AND (m.left_on IS NULL OR m.left_on >= v_bill_month)
  )
  INSERT INTO public.utility_member_dues (
    mess_id,
    utility_bill_id,
    member_id,
    amount_due
  )
  SELECT
    v_mess_id,
    p_utility_bill_id,
    selected_members.member_id,
    (
      v_amount_cents / selected_members.member_count
      + CASE
          WHEN selected_members.row_number
               <= v_amount_cents % selected_members.member_count
          THEN 1
          ELSE 0
        END
    )::NUMERIC / 100
  FROM selected_members;

  UPDATE public.monthly_utility_bills
  SET is_allocated = TRUE
  WHERE id = p_utility_bill_id;
END;
$$;

REVOKE ALL ON FUNCTION public.allocate_utility_bill(UUID, UUID[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.allocate_utility_bill(UUID, UUID[]) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_monthly_mess_report(
  p_mess_id UUID,
  p_month DATE
)
RETURNS TABLE (
  period_start DATE,
  member_id UUID,
  member_name TEXT,
  meal_count BIGINT,
  market_cost_per_meal NUMERIC(18, 6),
  member_meal_cost NUMERIC(12, 2),
  member_utility_share NUMERIC(12, 2),
  member_payments NUMERIC(12, 2),
  member_balance NUMERIC(12, 2),
  mess_meal_count BIGINT,
  mess_market_cost NUMERIC(12, 2),
  mess_utility_cost NUMERIC(12, 2),
  unallocated_utility_cost NUMERIC(12, 2)
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_month_start DATE;
  v_month_end DATE;
  v_market_cost NUMERIC(12, 2);
  v_utility_cost NUMERIC(12, 2);
  v_unallocated_utility_cost NUMERIC(12, 2);
  v_total_meals BIGINT;
  v_market_cost_per_meal NUMERIC(18, 6);
BEGIN
  IF p_month IS NULL OR p_mess_id IS NULL THEN
    RAISE EXCEPTION 'Mess ID and report month are required'
      USING ERRCODE = '22023';
  END IF;

  IF NOT public.owns_mess(p_mess_id) THEN
    RAISE EXCEPTION 'Mess not found or access denied'
      USING ERRCODE = '42501';
  END IF;

  v_month_start := date_trunc('month', p_month)::DATE;
  v_month_end := (v_month_start + INTERVAL '1 month - 1 day')::DATE;

  SELECT COALESCE(sum(p.amount), 0)
    INTO v_market_cost
  FROM public.market_purchases AS p
  WHERE p.mess_id = p_mess_id
    AND p.purchased_on >= v_month_start
    AND p.purchased_on <= v_month_end
    AND p.deleted_at IS NULL;

  SELECT COALESCE(sum(b.amount), 0),
         COALESCE(sum(b.amount) FILTER (WHERE b.is_allocated = FALSE), 0)
    INTO v_utility_cost, v_unallocated_utility_cost
  FROM public.monthly_utility_bills AS b
  WHERE b.mess_id = p_mess_id
    AND b.bill_month = v_month_start
    AND b.deleted_at IS NULL;

  SELECT
    COALESCE((
      SELECT sum(d.breakfast::INTEGER + d.lunch::INTEGER + d.dinner::INTEGER)
      FROM public.daily_meals AS d
      WHERE d.mess_id = p_mess_id
        AND d.meal_date >= v_month_start
        AND d.meal_date <= v_month_end
        AND d.deleted_at IS NULL
    ), 0)
    +
    COALESCE((
      SELECT sum(g.meal_count)
      FROM public.guest_meals AS g
      WHERE g.mess_id = p_mess_id
        AND g.meal_date >= v_month_start
        AND g.meal_date <= v_month_end
        AND g.deleted_at IS NULL
    ), 0)
    INTO v_total_meals;

  v_market_cost_per_meal :=
    CASE
      WHEN v_total_meals = 0 THEN 0
      ELSE v_market_cost / v_total_meals
    END;

  RETURN QUERY
  WITH scoped_members AS (
    SELECT m.id, m.name
    FROM public.members AS m
    WHERE m.mess_id = p_mess_id
      AND m.joined_on <= v_month_end
      AND (m.left_on IS NULL OR m.left_on >= v_month_start)
      AND (m.deleted_at IS NULL OR m.deleted_at::DATE >= v_month_start)
  ),
  member_meals AS (
    SELECT activity.member_id, sum(activity.meal_count)::BIGINT AS meal_count
    FROM (
      SELECT
        d.member_id,
        (d.breakfast::INTEGER + d.lunch::INTEGER + d.dinner::INTEGER)::BIGINT
          AS meal_count
      FROM public.daily_meals AS d
      WHERE d.mess_id = p_mess_id
        AND d.meal_date >= v_month_start
        AND d.meal_date <= v_month_end
        AND d.deleted_at IS NULL
      UNION ALL
      SELECT g.host_member_id, g.meal_count::BIGINT
      FROM public.guest_meals AS g
      WHERE g.mess_id = p_mess_id
        AND g.meal_date >= v_month_start
        AND g.meal_date <= v_month_end
        AND g.deleted_at IS NULL
    ) AS activity
    GROUP BY activity.member_id
  ),
  member_utility_shares AS (
    SELECT d.member_id, sum(d.amount_due) AS amount_due
    FROM public.utility_member_dues AS d
    JOIN public.monthly_utility_bills AS b
      ON b.id = d.utility_bill_id
     AND b.mess_id = d.mess_id
    WHERE d.mess_id = p_mess_id
      AND b.bill_month = v_month_start
      AND b.is_allocated = TRUE
      AND b.deleted_at IS NULL
    GROUP BY d.member_id
  ),
  member_payments_for_month AS (
    SELECT p.member_id, sum(p.amount) AS amount_paid
    FROM public.member_payments AS p
    WHERE p.mess_id = p_mess_id
      AND p.paid_on >= v_month_start
      AND p.paid_on <= v_month_end
      AND p.deleted_at IS NULL
    GROUP BY p.member_id
  )
  SELECT
    v_month_start,
    sm.id,
    sm.name,
    COALESCE(mm.meal_count, 0)::BIGINT,
    v_market_cost_per_meal,
    calculation.meal_cost,
    COALESCE(us.amount_due, 0)::NUMERIC(12, 2),
    COALESCE(pay.amount_paid, 0)::NUMERIC(12, 2),
    (
      calculation.meal_cost
      + COALESCE(us.amount_due, 0)
      - COALESCE(pay.amount_paid, 0)
    )::NUMERIC(12, 2),
    v_total_meals,
    v_market_cost,
    v_utility_cost,
    v_unallocated_utility_cost
  FROM scoped_members AS sm
  LEFT JOIN member_meals AS mm ON mm.member_id = sm.id
  LEFT JOIN member_utility_shares AS us ON us.member_id = sm.id
  LEFT JOIN member_payments_for_month AS pay ON pay.member_id = sm.id
  CROSS JOIN LATERAL (
    SELECT round(
      COALESCE(mm.meal_count, 0)::NUMERIC * v_market_cost_per_meal,
      2
    )::NUMERIC(12, 2) AS meal_cost
  ) AS calculation
  ORDER BY sm.name, sm.id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_monthly_mess_report(UUID, DATE) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_monthly_mess_report(UUID, DATE) TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guest_meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.utility_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_utility_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.utility_member_dues ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_select_own
  ON public.profiles FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()));
CREATE POLICY profiles_update_own
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY messes_select_owned
  ON public.messes FOR SELECT TO authenticated
  USING (owner_id = (SELECT auth.uid()));
CREATE POLICY messes_insert_owned
  ON public.messes FOR INSERT TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY messes_update_owned
  ON public.messes FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

CREATE POLICY members_select_owned_mess
  ON public.members FOR SELECT TO authenticated
  USING (public.owns_mess(mess_id));
CREATE POLICY members_insert_owned_mess
  ON public.members FOR INSERT TO authenticated
  WITH CHECK (public.owns_mess(mess_id));
CREATE POLICY members_update_owned_mess
  ON public.members FOR UPDATE TO authenticated
  USING (public.owns_mess(mess_id))
  WITH CHECK (public.owns_mess(mess_id));

CREATE POLICY daily_meals_select_owned_mess
  ON public.daily_meals FOR SELECT TO authenticated
  USING (public.owns_mess(mess_id));
CREATE POLICY daily_meals_insert_owned_mess
  ON public.daily_meals FOR INSERT TO authenticated
  WITH CHECK (public.owns_mess(mess_id));
CREATE POLICY daily_meals_update_owned_mess
  ON public.daily_meals FOR UPDATE TO authenticated
  USING (public.owns_mess(mess_id))
  WITH CHECK (public.owns_mess(mess_id));

CREATE POLICY guest_meals_select_owned_mess
  ON public.guest_meals FOR SELECT TO authenticated
  USING (public.owns_mess(mess_id));
CREATE POLICY guest_meals_insert_owned_mess
  ON public.guest_meals FOR INSERT TO authenticated
  WITH CHECK (public.owns_mess(mess_id));
CREATE POLICY guest_meals_update_owned_mess
  ON public.guest_meals FOR UPDATE TO authenticated
  USING (public.owns_mess(mess_id))
  WITH CHECK (public.owns_mess(mess_id));

CREATE POLICY market_purchases_select_owned_mess
  ON public.market_purchases FOR SELECT TO authenticated
  USING (public.owns_mess(mess_id));
CREATE POLICY market_purchases_insert_owned_mess
  ON public.market_purchases FOR INSERT TO authenticated
  WITH CHECK (public.owns_mess(mess_id));
CREATE POLICY market_purchases_update_owned_mess
  ON public.market_purchases FOR UPDATE TO authenticated
  USING (public.owns_mess(mess_id))
  WITH CHECK (public.owns_mess(mess_id));

CREATE POLICY member_payments_select_owned_mess
  ON public.member_payments FOR SELECT TO authenticated
  USING (public.owns_mess(mess_id));
CREATE POLICY member_payments_insert_owned_mess
  ON public.member_payments FOR INSERT TO authenticated
  WITH CHECK (public.owns_mess(mess_id));
CREATE POLICY member_payments_update_owned_mess
  ON public.member_payments FOR UPDATE TO authenticated
  USING (public.owns_mess(mess_id))
  WITH CHECK (public.owns_mess(mess_id));

CREATE POLICY utility_types_select_owned_mess
  ON public.utility_types FOR SELECT TO authenticated
  USING (public.owns_mess(mess_id));
CREATE POLICY utility_types_insert_owned_mess
  ON public.utility_types FOR INSERT TO authenticated
  WITH CHECK (public.owns_mess(mess_id));
CREATE POLICY utility_types_update_owned_mess
  ON public.utility_types FOR UPDATE TO authenticated
  USING (public.owns_mess(mess_id))
  WITH CHECK (public.owns_mess(mess_id));

CREATE POLICY monthly_utility_bills_select_owned_mess
  ON public.monthly_utility_bills FOR SELECT TO authenticated
  USING (public.owns_mess(mess_id));
CREATE POLICY monthly_utility_bills_insert_owned_mess
  ON public.monthly_utility_bills FOR INSERT TO authenticated
  WITH CHECK (public.owns_mess(mess_id));
CREATE POLICY monthly_utility_bills_update_owned_mess
  ON public.monthly_utility_bills FOR UPDATE TO authenticated
  USING (public.owns_mess(mess_id))
  WITH CHECK (public.owns_mess(mess_id));

CREATE POLICY utility_member_dues_select_owned_mess
  ON public.utility_member_dues FOR SELECT TO authenticated
  USING (public.owns_mess(mess_id));

REVOKE ALL ON TABLE
  public.profiles,
  public.messes,
  public.members,
  public.daily_meals,
  public.guest_meals,
  public.market_purchases,
  public.member_payments,
  public.utility_types,
  public.monthly_utility_bills,
  public.utility_member_dues
FROM anon, authenticated;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON
  public.messes,
  public.members,
  public.daily_meals,
  public.guest_meals,
  public.market_purchases,
  public.member_payments,
  public.utility_types,
  public.monthly_utility_bills
TO authenticated;
GRANT SELECT ON public.utility_member_dues TO authenticated;
