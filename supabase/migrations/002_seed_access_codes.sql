-- توليد وإدراج 20 رمز تفعيل عشوائي فريد بصيغة JO-XXXX دون أحرف متشابهة بصرياً
WITH generated_codes AS (
  SELECT DISTINCT
    'JO-' || string_agg(
      substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', floor(random() * 32 + 1)::int, 1),
      ''
    ) AS new_code
  FROM generate_series(1, 30) AS s(batch),
       generate_series(1, 4)  AS c(char_pos)
  GROUP BY batch
)
INSERT INTO report_access_codes (code, client_note)
SELECT new_code, 'دفعة رموز جاهزة للتسليم'
FROM generated_codes
WHERE new_code NOT IN (SELECT code FROM report_access_codes)
LIMIT 20
RETURNING id, code, is_used, created_at;
