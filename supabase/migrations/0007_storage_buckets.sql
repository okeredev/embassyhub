-- Phase 1: Private Supabase Storage Buckets & Access Policies

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'order-documents',
    'order-documents',
    false,
    10485760, -- 10 MB
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'order-results',
    'order-results',
    false,
    15728640, -- 15 MB
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'funding-proofs',
    'funding-proofs',
    false,
    10485760, -- 10 MB
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  )
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies (Files live under <user_id>/<filename> or <order_id>/<filename>)
CREATE POLICY "Users upload own order documents and funding proofs"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('order-documents', 'funding-proofs')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users read own uploaded documents and funding proofs"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    (
      bucket_id IN ('order-documents', 'funding-proofs')
      AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_staff_or_admin())
    )
    OR (
      bucket_id = 'order-results'
      AND (
        public.is_staff_or_admin()
        OR EXISTS (
          SELECT 1 FROM public.order_files f
          JOIN public.orders o ON o.id = f.order_id
          WHERE f.storage_bucket = 'order-results'
            AND f.storage_path = storage.objects.name
            AND o.user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Staff and admins manage result files"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'order-results'
    AND public.is_staff_or_admin()
  );

CREATE POLICY "Admins delete storage objects"
  ON storage.objects FOR DELETE TO authenticated
  USING (public.is_admin());
