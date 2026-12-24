-- Aylık mektup hikâye sahneleri: mektup verisine tam listeler, ayın takvimi, puan özeti ve
-- arkadaş bilgileri eklenir. Eski alanlar aynen kalır; önceden kaydedilmiş mektuplar bozulmaz.
CREATE OR REPLACE FUNCTION collection.letter_data(p_user uuid,p_period date) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE
 w_start timestamptz:=collection.letter_cutoff((p_period-interval '1 month')::date);
 w_end timestamptz:=collection.letter_cutoff(p_period);
 prev_start timestamptz:=collection.letter_cutoff((p_period-interval '2 months')::date);
 ly_start timestamptz:=collection.letter_cutoff((p_period-interval '13 months')::date);
 ly_end timestamptz:=collection.letter_cutoff((p_period-interval '12 months')::date);
 result jsonb;
BEGIN
 WITH mine AS (
   SELECT i.*,collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at) AS fin,
     collection.item_started_moment(i.status,i.started_at,i.start_date) AS began
   FROM collection.items i WHERE i.user_id=p_user
 ), done AS (
   SELECT *,(fin AT TIME ZONE 'Europe/Istanbul')::date AS fin_day,
     coalesce(start_date,(began AT TIME ZONE 'Europe/Istanbul')::date) AS from_day
   FROM mine WHERE category<>'muzik' AND fin>=w_start AND fin<w_end
 ),
 begun AS (SELECT *,(began AT TIME ZONE 'Europe/Istanbul')::date AS began_day FROM mine WHERE category<>'muzik' AND began>=w_start AND began<w_end),
 friend_adds AS (
   SELECT lower(btrim(f.title)) AS key,f.category,min(f.title) AS title,count(DISTINCT f.user_id) AS people
   FROM collection.items f
   JOIN collection.friendships fr ON fr.status='accepted' AND
     ((fr.requester_id=p_user AND fr.recipient_id=f.user_id) OR (fr.recipient_id=p_user AND fr.requester_id=f.user_id))
   JOIN accounts.users u ON u.id=f.user_id AND u.disabled_at IS NULL
   WHERE f.added_at>=w_start AND f.added_at<w_end AND f.category<>'muzik'
   GROUP BY lower(btrim(f.title)),f.category HAVING count(DISTINCT f.user_id)>=2
 ),
 -- Ayın takvimi: önceki ayın son günü öğleden sonrası ayın 1'ine sayılır.
 cal AS (
   SELECT d,sum(f)::int AS f,sum(s)::int AS s FROM (
     SELECT greatest(p_period,fin_day) AS d,1 AS f,0 AS s FROM done
     UNION ALL SELECT greatest(p_period,began_day),0,1 FROM begun
   ) x GROUP BY d
 ),
 comments_in AS (
   SELECT c.item_id,i.title FROM collection.comments c
   JOIN collection.items i ON i.id=c.item_id AND i.user_id=p_user
   WHERE c.author_id IS DISTINCT FROM p_user AND c.deleted_at IS NULL AND c.created_at>=w_start AND c.created_at<w_end
 ),
 new_friends AS (
   SELECT p.display_name,fr.accepted_at FROM collection.friendships fr
   JOIN collection.profiles p ON p.id=CASE WHEN fr.requester_id=p_user THEN fr.recipient_id ELSE fr.requester_id END
   JOIN accounts.users u ON u.id=p.id AND u.disabled_at IS NULL
   WHERE fr.status='accepted' AND (fr.requester_id=p_user OR fr.recipient_id=p_user) AND fr.accepted_at>=w_start AND fr.accepted_at<w_end
 )
 SELECT jsonb_build_object(
  'period',to_char(p_period,'YYYY-MM'),
  'finished',(SELECT jsonb_build_object('total',count(*),'film',count(*) FILTER(WHERE category='film'),
     'dizi',count(*) FILTER(WHERE category='dizi'),'kitap',count(*) FILTER(WHERE category='kitap')) FROM done),
  'started',(SELECT jsonb_build_object('total',count(*),'film',count(*) FILTER(WHERE category='film'),
     'dizi',count(*) FILTER(WHERE category='dizi'),'kitap',count(*) FILTER(WHERE category='kitap')) FROM begun),
  'previous_total',(SELECT count(*) FROM mine WHERE category<>'muzik' AND fin>=prev_start AND fin<w_start),
  'added',(SELECT count(*) FROM mine WHERE category<>'muzik' AND added_at>=w_start AND added_at<w_end),
  'songs',(SELECT count(*) FROM mine WHERE category='muzik' AND added_at>=w_start AND added_at<w_end),
  'top',(SELECT jsonb_build_object('id',id::text,'title',title,'creator',creator,'category',category,'rating',rating,
     'poster_path',poster_path,'music_release_id',music_release_id,'youtube_id',youtube_id)
     FROM done WHERE rating IS NOT NULL ORDER BY rating DESC,fin DESC,id DESC LIMIT 1),
  'lowest',(SELECT jsonb_build_object('id',id::text,'title',title,'category',category,'rating',rating)
     FROM done WHERE rating IS NOT NULL ORDER BY rating,fin DESC,id DESC LIMIT 1),
  'ratings',(SELECT jsonb_build_object('count',count(rating),'average',round(avg(rating))) FROM done),
  'longest',(SELECT jsonb_build_object('id',id::text,'title',title,'category',category,
     'days',(fin AT TIME ZONE 'Europe/Istanbul')::date-start_date+1)
     FROM done WHERE category='kitap' AND start_date IS NOT NULL AND start_date<=(fin AT TIME ZONE 'Europe/Istanbul')::date
     ORDER BY (fin AT TIME ZONE 'Europe/Istanbul')::date-start_date DESC,id DESC LIMIT 1),
  'friends_top',(SELECT jsonb_build_object('title',a.title,'category',a.category,'people',a.people,
     'own_status',(SELECT m.status FROM mine m WHERE lower(btrim(m.title))=a.key AND m.category=a.category ORDER BY m.id LIMIT 1))
     FROM friend_adds a ORDER BY a.people DESC,a.title LIMIT 1),
  'waiting_total',(SELECT count(*) FROM mine WHERE category<>'muzik' AND status='bekliyor'),
  'waiting',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',w.id::text,'title',w.title,'creator',w.creator,'category',w.category,
     'status',w.status,'poster_path',w.poster_path,'music_release_id',w.music_release_id,'youtube_id',w.youtube_id) ORDER BY w.pick),'[]'::jsonb)
     FROM (SELECT *,md5(id::text||':'||p_period::text) AS pick FROM mine WHERE category<>'muzik' AND status='bekliyor'
       ORDER BY md5(id::text||':'||p_period::text) LIMIT 3) w),
  'last_year',(SELECT jsonb_build_object('title',title,'category',category,'rating',rating)
     FROM mine WHERE category<>'muzik' AND fin>=ly_start AND fin<ly_end ORDER BY rating DESC NULLS LAST,fin DESC,id DESC LIMIT 1),
  -- Tam listeler (aşırı büyümesin diye sınırlı; toplamlar yukarıda).
  'finished_items',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',x.id::text,'title',x.title,'creator',x.creator,'category',x.category,
     'rating',x.rating,'poster_path',x.poster_path,'day',x.fin_day,
     'days',CASE WHEN x.from_day IS NOT NULL AND x.from_day<=x.fin_day THEN x.fin_day-x.from_day+1 END) ORDER BY x.fin,x.id),'[]'::jsonb)
     FROM (SELECT * FROM done ORDER BY fin,id LIMIT 60) x),
  'started_items',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',x.id::text,'title',x.title,'creator',x.creator,'category',x.category,
     'status',x.status,'progress',x.progress,'poster_path',x.poster_path,'day',x.began_day) ORDER BY x.began,x.id),'[]'::jsonb)
     FROM (SELECT * FROM begun ORDER BY began,id LIMIT 60) x),
  'ongoing_total',(SELECT count(*) FROM mine WHERE category<>'muzik' AND status='devam'),
  'ongoing',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',x.id::text,'title',x.title,'creator',x.creator,'category',x.category,
     'status',x.status,'progress',x.progress,'poster_path',x.poster_path,'since',(x.began AT TIME ZONE 'Europe/Istanbul')::date) ORDER BY x.began DESC NULLS LAST,x.id),'[]'::jsonb)
     FROM (SELECT * FROM mine WHERE category<>'muzik' AND status='devam' ORDER BY began DESC NULLS LAST,id LIMIT 30) x),
  'added_items',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',x.id::text,'title',x.title,'creator',x.creator,'category',x.category,
     'poster_path',x.poster_path) ORDER BY x.added_at,x.id),'[]'::jsonb)
     FROM (SELECT * FROM mine WHERE category<>'muzik' AND added_at>=w_start AND added_at<w_end ORDER BY added_at,id LIMIT 60) x),
  'added_songs',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',x.id::text,'title',x.title,'creator',x.creator,'category',x.category,
     'music_release_id',x.music_release_id,'youtube_id',x.youtube_id) ORDER BY x.added_at,x.id),'[]'::jsonb)
     FROM (SELECT * FROM mine WHERE category='muzik' AND added_at>=w_start AND added_at<w_end ORDER BY added_at,id LIMIT 40) x),
  'calendar',(SELECT coalesce(jsonb_agg(jsonb_build_object('day',extract(day FROM d)::int,'finished',f,'started',s) ORDER BY d),'[]'::jsonb) FROM cal),
  'social',jsonb_build_object(
     'likes',(SELECT count(*) FROM collection.notifications n WHERE n.owner_id=p_user AND n.kind='reaction' AND n.reaction=1
       AND n.created_at>=w_start AND n.created_at<w_end),
     'comments',(SELECT count(*) FROM comments_in),
     'top_item',(SELECT jsonb_build_object('title',min(title),'comments',count(*)) FROM comments_in
       GROUP BY item_id ORDER BY count(*) DESC,item_id LIMIT 1),
     'friends_total',(SELECT count(*) FROM new_friends),
     'friends',(SELECT coalesce(jsonb_agg(x.display_name ORDER BY x.accepted_at),'[]'::jsonb)
       FROM (SELECT * FROM new_friends ORDER BY accepted_at LIMIT 5) x))
 ) INTO result;
 RETURN result;
END; $$;
