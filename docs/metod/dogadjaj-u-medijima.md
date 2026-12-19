# Događaj u medijima

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

## Definicija

Događaj u medijima je rečnički trag: u naslovu članka ili u izdvojenom pasusu sačuvanog članka nađen je izraz iz jedne od 13 vrsta (navod, podnošenje prijave, postupanje tužilaštva, hapšenje ili pritvor, optužnica ili suđenje, sudski ishod, ostavka ili promena funkcije, izbori, pomilovanje, regulacija medija, demanti ili odgovor, ispravka, obustava). Svaki trag ima status kandidata za pregled i ne potvrđuje da se događaj desio, ko ga je učinio ni kada.

## Ulaz

- `inbox.json`: naslov, adresa, medij i datum objave, za trag iz naslova.
- Lokalno i privatno: `research/corpus.store.sqlite` (sačuvana tela), `research/media-source-registry.json` i, ako postoji, `research/mentions.sqlite`, za trag iz pasusa.
- Izlaz: `headline-events-data.js` (samo naslovi) i `media-events-data.js` (hešovi tela i pasusa, bez teksta).

## Skripta

- `scripts/media_event_dimensions.py`: rečnik vrsta i funkcija `classify`, zajednička za oba izlaza.
- `scripts/headline_event_export.py`: trag iz naslova (`basis: HEADLINE_ONLY`).
- `scripts/corpus_event_index.py`: trag iz pasusa sačuvanih članaka. Postojeći `media-events-data.js` je zatečen snimak, a ovaj niz nije postupak za objavljivanje (`scripts/README-research.md`).
- Oznake vrste u javnoj arhivi (hapšenje, presuda, ostavka…) dolaze iz zasebnog rečnika u `harvest/analyze.py` i imaju ista ograničenja.

## Test

- `scripts/test_media_event_dimensions.py`
- `scripts/test_headline_event_export.py`
- `scripts/test_corpus_event_index.py` (traži paket `zstandard` iz `requirements.txt`)

## Ponavljanje

```sh
python3 -B scripts/headline_event_export.py --inbox inbox.json --output /tmp/headline-events-data.js
python3 -B scripts/test_media_event_dimensions.py && python3 -B scripts/test_headline_event_export.py
python3 -B scripts/test_corpus_event_index.py
python3 -B scripts/corpus_event_index.py --root . --output /tmp/media-events-data.js   # samo lokalno, uz privatni korpus
```

## Poznate greške

- **Opšte reči.** Rečnik hvata reč i van značenja događaja: „izbor” kao izbor pesama, „odgovor” i „saopštenje” u svakoj vesti, „REM” i „regulator” u bilo kom kontekstu.
- **Negacija i uloga.** Rečnik ne čita negaciju („nije uhapšen”), subjekat ni redosled; govornik, meta i uloge se ne izvode (`attribution: NOT_PARSED`, `actorIdentity: UNRESOLVED`).
- **Imenjaci.** Trag nije vezan ni za jednu osobu; povezivanje sa akterom je posebna mera ([pominjanje-aktera.md](pominjanje-aktera.md)).
- **Datum objave naspram datuma radnje.** `eventDate` je uvek prazan; datumi nađeni u tekstu ostaju samo kandidati. Godina dolazi isključivo iz izričitih i međusobno saglasnih metapodataka objave (`article:published_time`, JSON-LD `datePublished`, datum priče kod RTS-a); bez njih je godina nepoznata.
- **Ponovljena vest.** Isti tekst izdvojenih pasusa na više adresa broji se jednom; slični prepisi nisu spojeni.
- **Demanti i povoljan ishod** su posebne vrste i ne poništavaju raniji navod u istom pasusu.
- **Neobrađena tela** (nepoznat izvor, video bez teksta, naslovna strana, preveliko telo) prebrojana su posebno, a ne kao „bez traga”.

## Izmerena preciznost

Nije izmerena.

## Šta mera ne znači

- Trag „hapšenje” ne znači da je iko uhapšen, a „navod” nije utvrđena činjenica.
- Broj tragova nije broj događaja ni mera ozbiljnosti predmeta.
- Ne znači da je iko kriv ili da je postupak pokrenut.
- Odsustvo traga ne dokazuje da medij nije izveštavao.
