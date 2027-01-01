-- İçeriğe yazılan not da "Spoiler içeriyor" diye işaretlenebilir; arayüz başkalarına bu notu dokununca açar.
ALTER TABLE collection.items ADD COLUMN note_spoiler boolean NOT NULL DEFAULT false;

-- Not silinince işaret de kalkar.
CREATE FUNCTION collection.clear_note_spoiler() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.note IS NULL OR btrim(NEW.note)='' THEN NEW.note_spoiler:=false; END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION collection.clear_note_spoiler() FROM PUBLIC,collection_app;
CREATE TRIGGER items_clear_note_spoiler BEFORE INSERT OR UPDATE ON collection.items
 FOR EACH ROW EXECUTE FUNCTION collection.clear_note_spoiler();

-- Notu kaydeden ve gösteren işlevlere yalnızca bu alan eklenir; gerisi aynı kalır.
DO $$
DECLARE step text[]; old text; new text;
BEGIN
 FOREACH step SLICE 1 IN ARRAY ARRAY[
  ['collection.write_manual_internal(text,bigint,integer,jsonb)',$q$'status','note',$q$,$q$'status','note','note_spoiler',$q$],
  ['collection.write_manual_internal(text,bigint,integer,jsonb)',$q$e.key<>'rating'$q$,$q$e.key NOT IN ('rating','note_spoiler')$q$],
  ['collection.write_manual_internal(text,bigint,integer,jsonb)',$q$old_item.status:='bekliyor';$q$,$q$old_item.status:='bekliyor'; old_item.note_spoiler:=false;$q$],
  ['collection.write_manual_internal(text,bigint,integer,jsonb)','year,status,note,start_date','year,status,note,note_spoiler,start_date'],
  ['collection.write_manual_internal(text,bigint,integer,jsonb)','item.status,item.note,','item.status,item.note,item.note_spoiler,'],
  ['collection.write_manual_internal(text,bigint,integer,jsonb)','note=item.note,','note=item.note,note_spoiler=item.note_spoiler,'],
  ['collection.write_own_item(text,bigint,integer,jsonb)',$q$'status','note',$q$,$q$'status','note','note_spoiler',$q$],
  ['collection.write_own_item(text,bigint,integer,jsonb)','note=old_item.note,','note=old_item.note,note_spoiler=old_item.note_spoiler,'],
  ['collection.create_catalog_item(text,jsonb,jsonb)',$q$'status','note',$q$,$q$'status','note','note_spoiler',$q$],
  ['collection.music_write(text,bigint,integer,jsonb,jsonb)',$q$('note','rating')$q$,$q$('note','note_spoiler','rating')$q$],
  ['collection.music_write(text,bigint,integer,jsonb,jsonb)','note=entry.note,','note=entry.note,note_spoiler=entry.note_spoiler,'],
  ['collection.social(text,text,jsonb)','status,note,rating','status,note,note_spoiler,rating'],
  ['collection.favorites(text,text,jsonb)',$q$'note',i.note,$q$,$q$'note',i.note,'note_spoiler',i.note_spoiler,$q$],
  ['collection.notifications(text,text,jsonb)',$q$'note',note,$q$,$q$'note',note,'note_spoiler',note_spoiler,$q$]] LOOP
  old:=pg_get_functiondef(step[1]::regprocedure); new:=replace(old,step[2],step[3]);
  IF new=old THEN RAISE EXCEPTION 'İşlev beklenen biçimde değil: % %',step[1],step[2]; END IF;
  EXECUTE new;
 END LOOP;
END; $$;
