-- Yılın özetindeki ay kutuları artık o ay başlananları da yazar.
-- Her satırın türü vardır: "done" (o ay bitirildi) ya da "started" (o ay başlandı).
-- Aynı ay başlanıp bitirilen içerik yalnızca bir kez, "done" olarak yazılır;
-- başlama ve bitiş ayları farklıysa içerik iki ayın kutusunda da görünür.
CREATE OR REPLACE FUNCTION collection.year_summary_data(p_user uuid,p_year integer,p_until timestamptz DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE
 w_start timestamptz:=collection.year_start(p_year);
 w_end timestamptz:=least(collection.year_start(p_year+1),coalesce(p_until,'infinity'::timestamptz));
 result jsonb;
BEGIN
 WITH mine AS (
   SELECT i.*,collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at) AS fin,
     collection.item_started_moment(i.status,i.started_at,i.start_date) AS began
   FROM collection.items i WHERE i.user_id=p_user
 ), done AS (
   SELECT *,(fin AT TIME ZONE 'Europe/Istanbul')::date AS fin_day FROM mine
   WHERE category<>'muzik' AND fin>=w_start AND fin<w_end
 ), songs AS (SELECT * FROM mine WHERE category='muzik' AND added_at>=w_start AND added_at<w_end),
 days AS (SELECT DISTINCT fin_day AS d FROM done),
 runs AS (SELECT count(*) AS n FROM (SELECT d,d-(row_number() OVER (ORDER BY d))::integer AS grp FROM days) x GROUP BY grp),
 people AS (
   SELECT p_user AS id,true AS me
   UNION
   SELECT CASE WHEN fr.requester_id=p_user THEN fr.recipient_id ELSE fr.requester_id END,false
   FROM collection.friendships fr WHERE fr.status='accepted' AND p_user IN (fr.requester_id,fr.recipient_id)
 ), league AS (
   SELECT pe.me,pr.display_name AS name,pr.username,
     count(*) FILTER(WHERE i.category<>'muzik' AND collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at)>=w_start
       AND collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at)<w_end) AS finished,
     count(*) FILTER(WHERE i.category='film' AND collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at)>=w_start
       AND collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at)<w_end) AS films,
     count(*) FILTER(WHERE i.category='kitap' AND collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at)>=w_start
       AND collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at)<w_end) AS books,
     count(*) FILTER(WHERE i.category='muzik' AND i.added_at>=w_start AND i.added_at<w_end) AS songs
   FROM people pe JOIN collection.profiles pr ON pr.id=pe.id JOIN accounts.users u ON u.id=pe.id AND u.disabled_at IS NULL
   LEFT JOIN collection.items i ON i.user_id=pe.id
   GROUP BY pe.me,pr.display_name,pr.username
 ), ranked AS (
   SELECT *,finished+songs AS total,row_number() OVER (ORDER BY finished+songs DESC,me DESC,username) AS place FROM league
 ),
 pick AS (
   SELECT id,title,creator,category,rating,poster_path,music_release_id,youtube_id,fin,added_at,featured_at FROM done
   UNION ALL
   SELECT id,title,creator,category,rating,poster_path,music_release_id,youtube_id,NULL,added_at,featured_at FROM songs
 )
 SELECT jsonb_build_object(
  'year',p_year,
  'name',(SELECT display_name FROM collection.profiles WHERE id=p_user),
  'counts',jsonb_build_object('film',(SELECT count(*) FROM done WHERE category='film'),'dizi',(SELECT count(*) FROM done WHERE category='dizi'),
     'kitap',(SELECT count(*) FROM done WHERE category='kitap'),'muzik',(SELECT count(*) FROM songs)),
  'total',(SELECT count(*) FROM done)+(SELECT count(*) FROM songs),
  'added',(SELECT count(*) FROM mine WHERE added_at>=w_start AND added_at<w_end),
  'busiest',(SELECT jsonb_build_object('month',m,'count',n) FROM (
     SELECT extract(month FROM fin_day)::integer AS m,count(*) AS n FROM done GROUP BY 1 ORDER BY 2 DESC,1 LIMIT 1) b),
  'avg_rating',(SELECT round(avg(rating))::integer FROM done WHERE rating IS NOT NULL),
  'tens_total',(SELECT count(*) FROM pick WHERE rating=10),
  'tens',(SELECT coalesce(jsonb_agg(jsonb_build_object('title',title,'category',category,'poster_path',poster_path,
     'music_release_id',music_release_id,'youtube_id',youtube_id) ORDER BY coalesce(fin,added_at) DESC,id DESC),'[]'::jsonb)
     FROM (SELECT * FROM pick WHERE rating=10 ORDER BY coalesce(fin,added_at) DESC,id DESC LIMIT 5) t),
  'first',(SELECT jsonb_build_object('title',title,'category',category,'date',fin_day) FROM done ORDER BY fin,id LIMIT 1),
  'last',(SELECT jsonb_build_object('title',title,'category',category,'date',fin_day) FROM done ORDER BY fin DESC,id DESC LIMIT 1),
  'months',(SELECT jsonb_agg(coalesce((SELECT jsonb_agg(jsonb_build_object('title',title,'category',category,'kind',kind) ORDER BY at,id)
     FROM (SELECT * FROM (
       SELECT id,title,category,'done' AS kind,fin AS at FROM done WHERE extract(month FROM fin_day)=m
       UNION ALL
       -- Başlanan: o ay başlanmış; aynı ay bitirildiyse yalnızca "bitirdin" olarak yazılır.
       SELECT s.id,s.title,s.category,'started',s.began FROM mine s
       WHERE s.category<>'muzik' AND s.began>=w_start AND s.began<w_end
         AND extract(month FROM (s.began AT TIME ZONE 'Europe/Istanbul'))=m
         AND NOT coalesce(s.fin>=w_start AND s.fin<w_end
           AND date_trunc('month',s.fin AT TIME ZONE 'Europe/Istanbul')=date_trunc('month',s.began AT TIME ZONE 'Europe/Istanbul'),false)
     ) u ORDER BY at,id LIMIT 60) x),'[]'::jsonb) ORDER BY m)
     FROM generate_series(1,12) m),
  'awards',jsonb_build_object(
     'film',(SELECT jsonb_build_object('title',title,'rating',rating) FROM done WHERE category='film' ORDER BY rating DESC NULLS LAST,fin DESC,id DESC LIMIT 1),
     'dizi',(SELECT jsonb_build_object('title',title,'rating',rating) FROM done WHERE category='dizi' ORDER BY rating DESC NULLS LAST,fin DESC,id DESC LIMIT 1),
     'kitap',(SELECT jsonb_build_object('title',title,'rating',rating) FROM done WHERE category='kitap' ORDER BY rating DESC NULLS LAST,fin DESC,id DESC LIMIT 1),
     'muzik',(SELECT jsonb_build_object('title',title,'rating',rating) FROM songs ORDER BY rating DESC NULLS LAST,featured_at DESC NULLS LAST,added_at DESC,id DESC LIMIT 1)),
  'records',jsonb_build_object(
     'fastest_book',(SELECT jsonb_build_object('title',title,'days',fin_day-start_date+1) FROM done
        WHERE category='kitap' AND start_date IS NOT NULL AND start_date<=fin_day ORDER BY fin_day-start_date,fin,id LIMIT 1),
     'streak',coalesce((SELECT max(n) FROM runs),0),
     'best_day',(SELECT jsonb_build_object('date',fin_day,'count',count(*)) FROM done GROUP BY fin_day ORDER BY count(*) DESC,fin_day LIMIT 1)),
  'league',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'username',username,'me',me,'total',total,'place',place) ORDER BY place),'[]'::jsonb)
     FROM (SELECT * FROM ranked ORDER BY place LIMIT 20) r),
  'league_place',(SELECT place FROM ranked WHERE me),
  'league_size',(SELECT count(*) FROM ranked),
  'film_champ',(SELECT jsonb_build_object('name',CASE WHEN me THEN NULL ELSE name END,'me',me,'count',films) FROM ranked WHERE films>0 ORDER BY films DESC,me DESC,username LIMIT 1),
  'book_champ',(SELECT jsonb_build_object('name',CASE WHEN me THEN NULL ELSE name END,'me',me,'count',books) FROM ranked WHERE books>0 ORDER BY books DESC,me DESC,username LIMIT 1),
  'carry_total',(SELECT count(*) FROM mine WHERE category<>'muzik' AND status='devam'),
  'carry',(SELECT coalesce(jsonb_agg(jsonb_build_object('title',title,'category',category) ORDER BY s DESC NULLS LAST,id DESC),'[]'::jsonb)
     FROM (SELECT id,title,category,coalesce(started_at,start_date::timestamptz,added_at) AS s FROM mine
       WHERE category<>'muzik' AND status='devam' ORDER BY 4 DESC NULLS LAST,id DESC LIMIT 4) c)
 ) INTO result;
 RETURN result;
END; $$;
