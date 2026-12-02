GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.businesses TO service_role;

DO $$
DECLARE
  id_sequence regclass;
BEGIN
  id_sequence := pg_get_serial_sequence('public.businesses', 'id');

  IF id_sequence IS NOT NULL THEN
    EXECUTE format(
      'GRANT USAGE, SELECT ON SEQUENCE %s TO service_role',
      id_sequence
    );
  END IF;
END
$$;
