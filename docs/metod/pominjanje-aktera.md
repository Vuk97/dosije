# Pominjanje aktera u članku

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

## Definicija

Akter se „pominje” u članku kada se u naslovu ili telu sačuvanog članka nađe jedno od njegovih zapisanih imena iz javnog grafa, u osnovnom obliku ili u padežnom ili prisvojnom obliku. To je mehaničko prepoznavanje imena, bez modela, i ne potvrđuje da je reč o istoj osobi ili istom telu koje graf opisuje.

## Ulaz

- `data-core.js`: imena, tipovi i pseudonimi aktera, i za profile iz registra funkcija koju registar navodi.
- Privatni paket sačuvanih izvoda članaka; tekst se čita samo lokalno i ne objavljuje se.
- Javni izlaz su samo metapodaci: `shared-data/harvest/stored-articles.jsonl.gz` (datum, medij, naslov, link, ID-jevi aktera) i `shared-data/harvest/stored-mentions.json.gz`.

## Skripta

- `harvest/analyze.py`: rečnik imena i poklapanje po stablu reči; vodi skup dvosmislenih imena.
- `harvest/names.py`: potvrda da je pisana reč baš ime ili njegov padežni oblik.
- `harvest/mention.py`: zaštite koje odlučuju da li pogodak stvarno imenuje aktera.
- `harvest/stored_analysis.py`: pokreće analizu nad privatnim izvodima i piše javne metapodatke.
- `scripts/mention_index.py`: odvojen lokalni istraživački indeks (`mentions.sqlite`, `doc-mentions.json`). Nije postupak za objavljivanje; vidi `scripts/README-research.md`.

## Test

- `harvest/test_mention_guards.py`: padežni oblici, sudar stabla sa običnom reči, generički nazivi, potpis autora.
- `scripts/test_linking_precision.py`: po jedan izmišljen primer za svaku klasu greške iz revizije povezivanja.
- `scripts/test_mention_index.py`: lokalni indeks (traži paket `zstandard` iz `requirements.txt`).

## Ponavljanje

```sh
python3 -B -m unittest harvest.test_mention_guards
python3 -B scripts/test_linking_precision.py
python3 -B scripts/audit_linking.py          # automatske provere nad javnim metapodacima
python3 -B -m harvest.stored_analysis --out /tmp/stored-analysis   # samo uz privatni paket izvoda
python3 -B scripts/mention_index.py --out /tmp/mention-index   # samo lokalno, uz research/corpus.store.sqlite
```

## Poznate greške

- **Imenjaci.** Ime koje nosi više zapisa ne dodeljuje se nijednom od njih. Profil iz registra koji se od drugog razlikuje samo nastavkom imena nikad se ne razrešava, a ostali profili iz registra vezuju se samo kad članak sadrži i reč iz funkcije koju registar navodi. Profil čije se ime poklapa sa nepoznatom osobom van grafa ovim nije zaštićen.
- **Opšte reči.** Skraćeno stablo poklapa nepovezane reči (engleski „program” i stranka „Progres”, imenica „politike” i dnevnik „Politika”); pogodak važi samo ako je reč ime ili njegov oblik, a jednorečni naziv koji nije osoba, napisan malim slovom, smatra se običnom imenicom.
- **Generički nazivi iz registra.** Naziv koji kaže samo vrstu tela („Установа”, „Народна библиотека”, „Виши суд”) ne imenuje određeno telo i ne pravi pominjanje.
- **Potpis autora.** „Piše …” u telu članka imenuje autora, ne temu.
- **Drugo pismo ili prepis.** Strano ime u drugačijem prepisu može biti propušteno; propušteno pominjanje je jeftinije od pogrešnog.
- **Datum objave naspram datuma radnje.** Članak nosi datum objave iz metapodataka, ne datum događaja o kom piše.

## Izmerena preciznost

Nije izmerena. Ručna revizija povezivanja postoji (`scripts/audit_linking.py`, presude u `research/quality/linking-audit-labels.json`), ali uzorak za pominjanja nije potpuno označen, pa broj nije objavljen. Mera M3 čeka `research/precision/rezultat.json`.

## Šta mera ne znači

- Pominjanje ne znači da je akter bilo šta uradio: članak ga može navesti kao sagovornika, kritičara, oštećenog ili uzgred.
- Broj pominjanja nije mera važnosti, odgovornosti ni ugleda.
- Ne znači da je iko kriv ili umešan u ono o čemu članak piše.
