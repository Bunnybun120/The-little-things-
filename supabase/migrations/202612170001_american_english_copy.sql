create or replace function pg_temp.normalize_american_english(value text)
returns text
language plpgsql
immutable
as $function$
declare
  replacements text[][] := array[
    ['colours', 'colors'], ['colour', 'color'],
    ['favourites', 'favorites'], ['favourite', 'favorite'],
    ['honours', 'honors'], ['honour', 'honor'],
    ['labour', 'labor'], ['behaviour', 'behavior'],
    ['neighbours', 'neighbors'], ['neighbour', 'neighbor'],
    ['organisations', 'organizations'], ['organisation', 'organization'],
    ['organised', 'organized'], ['organising', 'organizing'], ['organise', 'organize'],
    ['realised', 'realized'], ['realise', 'realize'],
    ['recognised', 'recognized'], ['recognise', 'recognize'],
    ['centres', 'centers'], ['centre', 'center'],
    ['theatres', 'theaters'], ['theatre', 'theater'],
    ['travellers', 'travelers'], ['traveller', 'traveler'],
    ['travelling', 'traveling'], ['travelled', 'traveled'],
    ['cancelled', 'canceled'], ['greys', 'grays'], ['grey', 'gray'],
    ['catalogues', 'catalogs'], ['catalogue', 'catalog'],
    ['licences', 'licenses'], ['licence', 'license'],
    ['practised', 'practiced'], ['practising', 'practicing'], ['practise', 'practice'],
    ['normalised', 'normalized'], ['normalise', 'normalize']
  ];
  pair text[];
begin
  if value is null then
    return null;
  end if;
  foreach pair slice 1 in array replacements
  loop
    value := replace(value, pair[1], pair[2]);
  end loop;
  return value;
end;
$function$;

update public.questions
set text = pg_temp.normalize_american_english(text),
    original_text = pg_temp.normalize_american_english(original_text),
    subsection = pg_temp.normalize_american_english(subsection);

update public.chapters
set title = pg_temp.normalize_american_english(title),
    description = pg_temp.normalize_american_english(description),
    intro = pg_temp.normalize_american_english(intro);

update public.published_replies
set body = pg_temp.normalize_american_english(body),
    follow_up_prompt = pg_temp.normalize_american_english(follow_up_prompt);

update public.interstitials
set body = pg_temp.normalize_american_english(body);

update public.site_settings
set value = pg_temp.normalize_american_english(value::text)::jsonb;
