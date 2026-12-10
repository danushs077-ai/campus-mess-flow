CREATE TYPE public.app_role AS ENUM ('admin', 'mess_staff', 'student');
CREATE TYPE public.student_category AS ENUM ('hostel', 'day_scholar');
CREATE TYPE public.meal_type AS ENUM ('breakfast', 'lunch', 'dinner');
CREATE TYPE public.booking_status AS ENUM ('booked', 'entered', 'cancelled');
CREATE TYPE public.payment_status AS ENUM ('not_required', 'pending', 'paid', 'failed', 'refunded');
CREATE TYPE public.entry_result AS ENUM ('success', 'duplicate');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  student_id text UNIQUE,
  roll_number text UNIQUE,
  department text,
  year integer CHECK (year BETWEEN 1 AND 6),
  category public.student_category,
  student_qr_token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.meal_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_type public.meal_type NOT NULL,
  service_date date NOT NULL,
  booking_opens_at timestamptz NOT NULL,
  booking_closes_at timestamptz NOT NULL,
  starts_at timestamptz NOT NULL,
  batch_duration_minutes integer NOT NULL DEFAULT 30 CHECK (batch_duration_minutes BETWEEN 5 AND 180),
  seat_capacity integer NOT NULL DEFAULT 50 CHECK (seat_capacity > 0),
  batch_count integer NOT NULL DEFAULT 3 CHECK (batch_count > 0),
  price numeric(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (meal_type, service_date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meal_schedules TO authenticated;
GRANT ALL ON public.meal_schedules TO service_role;
ALTER TABLE public.meal_schedules ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  schedule_id uuid NOT NULL REFERENCES public.meal_schedules(id) ON DELETE RESTRICT,
  batch_number integer NOT NULL CHECK (batch_number > 0),
  seat_number integer NOT NULL,
  qr_token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  amount numeric(10,2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
  payment_status public.payment_status NOT NULL,
  status public.booking_status NOT NULL DEFAULT 'booked',
  booked_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, schedule_id),
  UNIQUE (schedule_id, batch_number, seat_number)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.entry_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  schedule_id uuid NOT NULL REFERENCES public.meal_schedules(id) ON DELETE CASCADE,
  scanned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  scanned_at timestamptz NOT NULL DEFAULT now(),
  result public.entry_result NOT NULL
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.entry_logs TO authenticated;
GRANT ALL ON public.entry_logs TO service_role;
ALTER TABLE public.entry_logs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE RESTRICT,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount numeric(10,2) NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'INR',
  provider text NOT NULL DEFAULT 'stripe',
  provider_session_id text UNIQUE,
  provider_payment_id text,
  status public.payment_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  kind text NOT NULL DEFAULT 'general',
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE INDEX profiles_student_id_idx ON public.profiles (student_id);
CREATE INDEX user_roles_user_id_role_idx ON public.user_roles (user_id, role);
CREATE INDEX meal_schedules_service_date_idx ON public.meal_schedules (service_date, meal_type);
CREATE INDEX meal_schedules_created_by_idx ON public.meal_schedules (created_by);
CREATE INDEX bookings_student_created_idx ON public.bookings (student_id, booked_at DESC);
CREATE INDEX bookings_schedule_batch_idx ON public.bookings (schedule_id, batch_number);
CREATE INDEX bookings_qr_token_idx ON public.bookings (qr_token);
CREATE INDEX entry_logs_student_scanned_idx ON public.entry_logs (student_id, scanned_at DESC);
CREATE INDEX entry_logs_schedule_scanned_idx ON public.entry_logs (schedule_id, scanned_at DESC);
CREATE INDEX entry_logs_scanned_by_idx ON public.entry_logs (scanned_by);
CREATE UNIQUE INDEX entry_logs_one_success_per_booking_idx ON public.entry_logs (booking_id) WHERE result = 'success';
CREATE INDEX payments_student_created_idx ON public.payments (student_id, created_at DESC);
CREATE INDEX payments_booking_idx ON public.payments (booking_id);
CREATE INDEX notifications_user_created_idx ON public.notifications (user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_mess_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (SELECT auth.uid()) AND role IN ('admin', 'mess_staff')
  )
$$;
REVOKE EXECUTE ON FUNCTION public.is_mess_staff() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_mess_staff() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER meal_schedules_updated_at BEFORE UPDATE ON public.meal_schedules
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER bookings_updated_at BEFORE UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text;
  v_roll text;
  v_department text;
  v_year integer;
  v_category public.student_category;
BEGIN
  v_name := COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''), 'SmartMess Student');
  v_roll := NULLIF(NEW.raw_user_meta_data ->> 'roll_number', '');
  v_department := NULLIF(NEW.raw_user_meta_data ->> 'department', '');
  v_year := NULLIF(NEW.raw_user_meta_data ->> 'year', '')::integer;
  v_category := COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'category', '')::public.student_category, 'day_scholar');

  INSERT INTO public.profiles (id, full_name, student_id, roll_number, department, year, category)
  VALUES (
    NEW.id,
    v_name,
    'SM' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
    v_roll,
    v_department,
    v_year,
    v_category
  ) ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student') ON CONFLICT DO NOTHING;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'SmartMess profile creation failed for %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE POLICY "Users read own profile and staff read profiles"
ON public.profiles FOR SELECT TO authenticated
USING (id = (SELECT auth.uid()) OR (SELECT public.is_mess_staff()));
CREATE POLICY "Admins insert profiles"
ON public.profiles FOR INSERT TO authenticated
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins update profiles"
ON public.profiles FOR UPDATE TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins delete profiles"
ON public.profiles FOR DELETE TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Users read own roles and admins read roles"
ON public.user_roles FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins insert roles"
ON public.user_roles FOR INSERT TO authenticated
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins update roles"
ON public.user_roles FOR UPDATE TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins delete roles"
ON public.user_roles FOR DELETE TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Students read active schedules and staff read all"
ON public.meal_schedules FOR SELECT TO authenticated
USING (is_active OR (SELECT public.is_mess_staff()));
CREATE POLICY "Admins insert schedules"
ON public.meal_schedules FOR INSERT TO authenticated
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins update schedules"
ON public.meal_schedules FOR UPDATE TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins delete schedules"
ON public.meal_schedules FOR DELETE TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Students read own bookings and staff read all"
ON public.bookings FOR SELECT TO authenticated
USING (student_id = (SELECT auth.uid()) OR (SELECT public.is_mess_staff()));
CREATE POLICY "Admins insert bookings"
ON public.bookings FOR INSERT TO authenticated
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins update bookings"
ON public.bookings FOR UPDATE TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins delete bookings"
ON public.bookings FOR DELETE TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Students read own entries and staff read all"
ON public.entry_logs FOR SELECT TO authenticated
USING (student_id = (SELECT auth.uid()) OR (SELECT public.is_mess_staff()));
CREATE POLICY "Staff insert entry records"
ON public.entry_logs FOR INSERT TO authenticated
WITH CHECK ((SELECT public.is_mess_staff()));

CREATE POLICY "Students read own payments and admins read all"
ON public.payments FOR SELECT TO authenticated
USING (student_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins insert payments"
ON public.payments FOR INSERT TO authenticated
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins update payments"
ON public.payments FOR UPDATE TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Users read own notifications"
ON public.notifications FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Admins insert notifications"
ON public.notifications FOR INSERT TO authenticated
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Users mark own notifications read"
ON public.notifications FOR UPDATE TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Users delete own notifications"
ON public.notifications FOR DELETE TO authenticated
USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.book_meal(p_schedule_id uuid, p_batch_number integer)
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := (SELECT auth.uid());
  v_profile public.profiles%ROWTYPE;
  v_schedule public.meal_schedules%ROWTYPE;
  v_booking public.bookings%ROWTYPE;
  v_count integer;
  v_amount numeric(10,2);
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in to book a meal'; END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_user AND is_active = true;
  IF NOT FOUND OR v_profile.category IS NULL THEN RAISE EXCEPTION 'Active student profile required'; END IF;

  SELECT * INTO v_schedule FROM public.meal_schedules WHERE id = p_schedule_id FOR UPDATE;
  IF NOT FOUND OR NOT v_schedule.is_active THEN RAISE EXCEPTION 'This meal schedule is unavailable'; END IF;
  IF now() < v_schedule.booking_opens_at OR now() > v_schedule.booking_closes_at THEN
    RAISE EXCEPTION 'Booking is closed for this meal';
  END IF;
  IF p_batch_number < 1 OR p_batch_number > v_schedule.batch_count THEN
    RAISE EXCEPTION 'Choose a valid batch';
  END IF;
  IF EXISTS (SELECT 1 FROM public.bookings WHERE student_id = v_user AND schedule_id = p_schedule_id AND status <> 'cancelled') THEN
    RAISE EXCEPTION 'You already booked this meal';
  END IF;

  SELECT count(*) INTO v_count FROM public.bookings
  WHERE schedule_id = p_schedule_id AND batch_number = p_batch_number AND status <> 'cancelled';
  IF v_count >= v_schedule.seat_capacity THEN RAISE EXCEPTION 'This batch is full'; END IF;

  v_amount := CASE WHEN v_profile.category = 'day_scholar' THEN v_schedule.price ELSE 0 END;
  INSERT INTO public.bookings (student_id, schedule_id, batch_number, seat_number, amount, payment_status)
  VALUES (
    v_user, p_schedule_id, p_batch_number, v_count + 1, v_amount,
    CASE WHEN v_amount > 0 THEN 'pending'::public.payment_status ELSE 'not_required'::public.payment_status END
  ) RETURNING * INTO v_booking;

  INSERT INTO public.notifications (user_id, title, message, kind)
  VALUES (v_user, 'Meal booked', 'Your ' || v_schedule.meal_type::text || ' booking is confirmed for batch ' || p_batch_number || '.', 'booking');
  RETURN v_booking;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.book_meal(uuid, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.book_meal(uuid, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.cancel_meal_booking(p_booking_id uuid)
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking public.bookings%ROWTYPE;
  v_schedule public.meal_schedules%ROWTYPE;
BEGIN
  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id AND student_id = (SELECT auth.uid()) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking not found'; END IF;
  IF v_booking.status <> 'booked' THEN RAISE EXCEPTION 'This booking cannot be cancelled'; END IF;
  IF v_booking.payment_status = 'paid' THEN RAISE EXCEPTION 'Paid bookings need an admin refund'; END IF;
  SELECT * INTO v_schedule FROM public.meal_schedules WHERE id = v_booking.schedule_id;
  IF now() >= v_schedule.starts_at THEN RAISE EXCEPTION 'This meal service has already started'; END IF;
  UPDATE public.bookings SET status = 'cancelled' WHERE id = p_booking_id RETURNING * INTO v_booking;
  INSERT INTO public.notifications (user_id, title, message, kind)
  VALUES ((SELECT auth.uid()), 'Booking cancelled', 'Your ' || v_schedule.meal_type::text || ' booking was cancelled.', 'booking');
  RETURN v_booking;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.cancel_meal_booking(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cancel_meal_booking(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.scan_meal_ticket(p_token text, p_schedule_id uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean text := trim(p_token);
  v_kind text;
  v_uuid uuid;
  v_profile_id uuid;
  v_booking public.bookings%ROWTYPE;
  v_student public.profiles%ROWTYPE;
  v_schedule public.meal_schedules%ROWTYPE;
  v_entry public.entry_logs%ROWTYPE;
  v_existing public.entry_logs%ROWTYPE;
BEGIN
  IF NOT (SELECT public.is_mess_staff()) THEN RAISE EXCEPTION 'Mess staff access required'; END IF;
  v_kind := CASE WHEN v_clean LIKE 'SMARTMESS:STUDENT:%' THEN 'STUDENT' ELSE 'MEAL' END;
  BEGIN
    v_uuid := CASE WHEN v_clean LIKE 'SMARTMESS:%' THEN split_part(v_clean, ':', 3)::uuid ELSE v_clean::uuid END;
  EXCEPTION WHEN invalid_text_representation THEN
    RETURN jsonb_build_object('status', 'invalid', 'message', 'This QR code is not a valid SmartMess ticket.');
  END;

  IF v_kind = 'STUDENT' THEN
    IF p_schedule_id IS NULL THEN RETURN jsonb_build_object('status', 'needs_schedule', 'message', 'Select a meal schedule before scanning a student ID.'); END IF;
    SELECT id INTO v_profile_id FROM public.profiles WHERE student_qr_token = v_uuid;
    SELECT * INTO v_booking FROM public.bookings
      WHERE student_id = v_profile_id AND schedule_id = p_schedule_id AND status <> 'cancelled' FOR UPDATE;
  ELSE
    SELECT * INTO v_booking FROM public.bookings WHERE qr_token = v_uuid FOR UPDATE;
  END IF;

  IF NOT FOUND THEN RETURN jsonb_build_object('status', 'invalid', 'message', 'No active booking matches this QR code and meal.'); END IF;
  SELECT * INTO v_student FROM public.profiles WHERE id = v_booking.student_id;
  SELECT * INTO v_schedule FROM public.meal_schedules WHERE id = v_booking.schedule_id;
  IF p_schedule_id IS NOT NULL AND v_booking.schedule_id <> p_schedule_id THEN
    RETURN jsonb_build_object('status', 'invalid', 'message', 'This ticket belongs to a different meal or date.', 'student', jsonb_build_object('name', v_student.full_name, 'studentId', v_student.student_id));
  END IF;
  IF v_schedule.service_date <> CURRENT_DATE THEN
    RETURN jsonb_build_object('status', 'invalid', 'message', 'This ticket is dated ' || v_schedule.service_date::text || ', not today.', 'student', jsonb_build_object('name', v_student.full_name, 'studentId', v_student.student_id));
  END IF;

  SELECT * INTO v_existing FROM public.entry_logs WHERE booking_id = v_booking.id AND result = 'success' LIMIT 1;
  IF v_existing.id IS NOT NULL THEN
    INSERT INTO public.entry_logs (booking_id, student_id, schedule_id, scanned_by, result)
    VALUES (v_booking.id, v_booking.student_id, v_booking.schedule_id, (SELECT auth.uid()), 'duplicate')
    RETURNING * INTO v_entry;
    RETURN jsonb_build_object(
      'status', 'duplicate', 'message', 'Duplicate entry: this ticket was already used.',
      'firstEntryAt', v_existing.scanned_at, 'scannedAt', v_entry.scanned_at,
      'student', jsonb_build_object('name', v_student.full_name, 'studentId', v_student.student_id, 'rollNumber', v_student.roll_number, 'category', v_student.category),
      'booking', jsonb_build_object('batch', v_booking.batch_number, 'seat', v_booking.seat_number, 'meal', v_schedule.meal_type, 'serviceDate', v_schedule.service_date)
    );
  END IF;

  UPDATE public.bookings SET status = 'entered' WHERE id = v_booking.id;
  INSERT INTO public.entry_logs (booking_id, student_id, schedule_id, scanned_by, result)
  VALUES (v_booking.id, v_booking.student_id, v_booking.schedule_id, (SELECT auth.uid()), 'success')
  RETURNING * INTO v_entry;
  INSERT INTO public.notifications (user_id, title, message, kind)
  VALUES (v_booking.student_id, 'Entry verified', 'Your ' || v_schedule.meal_type::text || ' entry was recorded.', 'entry');
  RETURN jsonb_build_object(
    'status', 'success', 'message', 'Entry approved. Enjoy your meal!', 'scannedAt', v_entry.scanned_at,
    'student', jsonb_build_object('name', v_student.full_name, 'studentId', v_student.student_id, 'rollNumber', v_student.roll_number, 'category', v_student.category),
    'booking', jsonb_build_object('batch', v_booking.batch_number, 'seat', v_booking.seat_number, 'meal', v_schedule.meal_type, 'serviceDate', v_schedule.service_date)
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.scan_meal_ticket(text, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.scan_meal_ticket(text, uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.send_monthly_bill_notifications(p_year integer, p_month integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_start date := make_date(p_year, p_month, 1);
  v_end date := (make_date(p_year, p_month, 1) + interval '1 month')::date;
  v_row record;
  v_count integer := 0;
BEGIN
  IF NOT (SELECT public.has_role((SELECT auth.uid()), 'admin')) THEN RAISE EXCEPTION 'Admin access required'; END IF;
  IF p_year < 2000 OR p_year > 2100 OR p_month < 1 OR p_month > 12 THEN RAISE EXCEPTION 'Invalid billing month'; END IF;
  FOR v_row IN
    SELECT b.student_id, sum(b.amount) AS total,
      sum(b.amount) FILTER (WHERE b.payment_status = 'paid' OR b.payment_status = 'not_required') AS paid,
      sum(b.amount) FILTER (WHERE b.payment_status = 'pending') AS pending
    FROM public.bookings b JOIN public.meal_schedules s ON s.id = b.schedule_id
    WHERE s.service_date >= v_start AND s.service_date < v_end AND b.status <> 'cancelled'
    GROUP BY b.student_id
  LOOP
    INSERT INTO public.notifications (user_id, title, message, kind)
    VALUES (v_row.student_id, to_char(v_start, 'Month YYYY') || ' food bill',
      'Total: ₹' || COALESCE(v_row.total, 0) || ' · Paid: ₹' || COALESCE(v_row.paid, 0) || ' · Pending: ₹' || COALESCE(v_row.pending, 0), 'billing');
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.send_monthly_bill_notifications(integer, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.send_monthly_bill_notifications(integer, integer) TO authenticated, service_role;

ALTER PUBLICATION supabase_realtime ADD TABLE public.meal_schedules;
ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.entry_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE public.payments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
