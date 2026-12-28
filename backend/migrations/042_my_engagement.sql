-- Yorumlarım ve Beğendiğim içerikler: arama, tür, yer, sıralama ve sayfa sayfa listeleme.
-- Beğenme zamanı bundan sonra tutulur; eski beğenilerde boş kalır ve listenin sonunda görünür.
ALTER TABLE collection.item_reactions ADD COLUMN reacted_at timestamptz;
ALTER TABLE collection.item_reactions ALTER COLUMN reacted_at SET DEFAULT now();
CREATE INDEX item_reactions_voter ON collection.item_reactions(voter_id) WHERE reaction=1;

-- Aramada büyük/küçük harf ve Türkçe I/İ/ı farkı gözetilmez.
CREATE FUNCTION collection.search_fold(p_text text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT translate(lower(translate(coalesce(p_text,''),'İIıÇĞÖŞÜ','iiiçğöşü')),'âîû'||chr(775),'aiu');
$$;

CREATE FUNCTION collection.my_engagement(p_session text,p_kind text,p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); result jsonb; total integer;
 page_size constant integer:=10;
 term text:=btrim(coalesce(p_data->>'q','')); kind text:=p_data->>'category';
 place text:=p_data->>'place'; sort text:=coalesce(p_data->>'sort','newest');
 page integer:=coalesce((p_data->>'page')::integer,1);
BEGIN
 IF length(term)>100 OR page NOT BETWEEN 1 AND 10000 OR sort NOT IN ('newest','oldest','az')
   OR kind IS NOT NULL AND kind NOT IN ('kitap','film','dizi','muzik') OR place IS NOT NULL AND place NOT IN ('own','friends')
   OR p_kind IS NULL OR p_kind NOT IN ('comments','liked') THEN
   RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz listeleme parametresi.';
 END IF;
 term:=collection.search_fold(term);
 IF p_kind='comments' THEN
   WITH found AS (
     SELECT c.id,c.item_id,c.body,c.anonymous,c.created_at,i.title,i.category,i.user_id,i.user_id=actor AS own,p.display_name
     FROM collection.comments c JOIN collection.items i ON i.id=c.item_id JOIN collection.profiles p ON p.id=i.user_id
     WHERE c.author_id=actor AND c.deleted_at IS NULL AND (kind IS NULL OR i.category=kind)
       AND (place IS NULL OR (i.user_id=actor)=(place='own'))
       AND (term='' OR strpos(collection.search_fold(c.body),term)>0 OR strpos(collection.search_fold(i.title),term)>0)
   ), shown AS (
     SELECT f.*,row_number() OVER(ORDER BY CASE WHEN sort='az' THEN collection.search_fold(f.title) END,
       CASE WHEN sort='oldest' THEN f.id END,f.id DESC) AS position FROM found f
   )
   SELECT (SELECT count(*) FROM found),coalesce(jsonb_agg(jsonb_build_object('id',s.id::text,'item_id',s.item_id::text,'body',s.body,
     'anonymous',s.anonymous,'created_at',s.created_at,'title',s.title,'category',s.category,'owner_id',s.user_id,'own',s.own,
     'owner_name',CASE WHEN NOT s.own THEN s.display_name END) ORDER BY s.position),'[]'::jsonb)
   INTO total,result FROM shown s WHERE s.position>(page-1)*page_size AND s.position<=page*page_size;
 ELSE
   -- Yalnızca şu an görebildiği içerikler: herkese açık hesaplar ve arkadaşlar.
   WITH found AS (
     SELECT i.id,i.title,i.creator,i.category,i.year,i.poster_path,i.source,i.music_release_id,i.youtube_id,i.user_id,p.display_name,r.reacted_at
     FROM collection.item_reactions r JOIN collection.items i ON i.id=r.item_id JOIN collection.profiles p ON p.id=i.user_id
     JOIN accounts.users u ON u.id=i.user_id
     WHERE r.voter_id=actor AND r.reaction=1 AND i.user_id<>actor AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL
       AND (p.is_public OR EXISTS(SELECT 1 FROM collection.friendships f WHERE f.status='accepted' AND
         least(f.requester_id,f.recipient_id)=least(actor,i.user_id) AND greatest(f.requester_id,f.recipient_id)=greatest(actor,i.user_id)))
       AND (kind IS NULL OR i.category=kind)
       AND (term='' OR strpos(collection.search_fold(i.title),term)>0 OR strpos(collection.search_fold(i.creator),term)>0
         OR strpos(collection.search_fold(p.display_name),term)>0)
   ), shown AS (
     SELECT f.*,row_number() OVER(ORDER BY CASE WHEN sort='az' THEN collection.search_fold(f.title) END,
       CASE WHEN sort='oldest' THEN coalesce(f.reacted_at,'-infinity'::timestamptz) END,
       CASE WHEN sort='newest' THEN f.reacted_at END DESC NULLS LAST,
       CASE WHEN sort='oldest' THEN f.id END,f.id DESC) AS position FROM found f
   )
   SELECT (SELECT count(*) FROM found),coalesce(jsonb_agg(jsonb_build_object('id',s.id::text,'title',s.title,'creator',s.creator,
     'category',s.category,'year',s.year,'poster_path',s.poster_path,'source',s.source,'music_release_id',s.music_release_id,'youtube_id',s.youtube_id,
     'owner_id',s.user_id,'owner_name',s.display_name,'liked_at',s.reacted_at) ORDER BY s.position),'[]'::jsonb)
   INTO total,result FROM shown s WHERE s.position>(page-1)*page_size AND s.position<=page*page_size;
 END IF;
 RETURN jsonb_build_object('entries',result,'total',total,'page',page,'pages',greatest(1,ceil(total::numeric/page_size)::integer));
END;
$$;
REVOKE ALL ON FUNCTION collection.search_fold(text),collection.my_engagement(text,text,jsonb) FROM PUBLIC,collection_app;
GRANT EXECUTE ON FUNCTION collection.my_engagement(text,text,jsonb) TO collection_app;
