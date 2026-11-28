-- 1. إنشاء جدول رموز التفعيل
CREATE TABLE IF NOT EXISTS report_access_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  is_used BOOLEAN DEFAULT FALSE NOT NULL,
  used_at TIMESTAMPTZ,
  client_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. تفعيل الحماية (Row Level Security) ومنع القراءة المباشرة للجدول من المتصفح
ALTER TABLE report_access_codes ENABLE ROW LEVEL SECURITY;

-- 3. إنشاء دالة آمنة (RPC) تتحقق من الرمز وتجعله "مُستخدماً" في عملية ذرية واحدة
CREATE OR REPLACE FUNCTION verify_and_consume_code(input_code TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  target_id UUID;
BEGIN
  SELECT id INTO target_id
  FROM report_access_codes
  WHERE UPPER(TRIM(code)) = UPPER(TRIM(input_code))
    AND is_used = FALSE
  FOR UPDATE;

  IF target_id IS NULL THEN
    RETURN FALSE;
  END IF;

  UPDATE report_access_codes
  SET is_used = TRUE,
      used_at = NOW()
  WHERE id = target_id;

  RETURN TRUE;
END;
$$;

-- 4. السماح للزوار باستدعاء دالة التحقق فقط (دون كشف باقي الرموز)
GRANT EXECUTE ON FUNCTION verify_and_consume_code(TEXT) TO anon, authenticated;
