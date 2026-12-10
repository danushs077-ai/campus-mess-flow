CREATE OR REPLACE FUNCTION public.get_schedule_availability(p_schedule_id uuid)
RETURNS TABLE (batch_number integer, booked_count integer, seat_capacity integer)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  RETURN QUERY
    SELECT batches.batch_number,
      (SELECT count(*)::integer FROM public.bookings b WHERE b.schedule_id = p_schedule_id AND b.batch_number = batches.batch_number AND b.status <> 'cancelled') AS booked_count,
      s.seat_capacity
    FROM public.meal_schedules s
    CROSS JOIN LATERAL generate_series(1, s.batch_count) AS batches(batch_number)
    WHERE s.id = p_schedule_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.get_schedule_availability(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_schedule_availability(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.record_offline_payment(p_booking_id uuid)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking public.bookings%ROWTYPE;
  v_payment public.payments%ROWTYPE;
BEGIN
  IF NOT (SELECT public.has_role((SELECT auth.uid()), 'admin')) THEN RAISE EXCEPTION 'Admin access required'; END IF;
  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking not found'; END IF;
  IF v_booking.payment_status <> 'pending' OR v_booking.amount <= 0 THEN RAISE EXCEPTION 'This booking has no pending payment'; END IF;
  INSERT INTO public.payments (booking_id, student_id, amount, provider, status, paid_at)
  VALUES (v_booking.id, v_booking.student_id, v_booking.amount, 'recorded_by_admin', 'paid', now())
  RETURNING * INTO v_payment;
  UPDATE public.bookings SET payment_status = 'paid' WHERE id = v_booking.id;
  INSERT INTO public.notifications (user_id, title, message, kind)
  VALUES (v_booking.student_id, 'Payment recorded', '₹' || v_booking.amount || ' was recorded for your meal booking.', 'payment');
  RETURN v_payment;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.record_offline_payment(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.record_offline_payment(uuid) TO authenticated, service_role;
