-- Kayıt formunda kullanıcı adının uygunluğunu önceden söyler (eski sistemdeki is_username_available).
-- Büyük harfler küçültülerek karşılaştırılır: "Feyza" ile "feyza" aynı addır. Kesin karar yine kayıttaki UNIQUE kısıtındadır.
CREATE FUNCTION accounts.username_available(p_username text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT translate(coalesce(p_username,''),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz') ~ '^[a-z][a-z0-9_.]{2,29}$'
    AND NOT EXISTS(SELECT 1 FROM collection.profiles
      WHERE username=translate(p_username,'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'));
$$;
REVOKE ALL ON FUNCTION accounts.username_available(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION accounts.username_available(text) TO collection_app;
