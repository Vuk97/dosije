# Živa hronologija predmeta

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

## Definicija

Živa hronologija je jedna vremenska osa po predmetu koja spaja dokumentovane događaje predmeta, pregledane institucionalne korake i medijske signale (članke koje predmet navodi, a nijedan događaj ne koristi), svaku tačku sa datumom, nivoom i izvorom. „Poslednji korak” je najnoviji institucionalni korak ili dokumentovani korak organa sa punim datumom, nikad medijski signal ni zakazan datum, a „dana bez pomaka” broji dane od njega do datuma commita izdanja.

## Ulaz

- `data-core.js`: predmeti, njihovi događaji i izvori (sa `publishedAt` za članke).
- `case-institutional-steps-data.js` i nazivi vrsta koraka iz `case-institutional-steps.js`.

## Skripta

- `scripts/build_case_timeline.py` piše `slucaj-hronologija/<id>.json`; `scripts/build_pages.py` ga poziva pri svakoj gradnji izdanja.
- `scripts/case_timeline_evidence_bridge.py`: za dva predmeta proverava da li dele učesnika koga obe hronologije citiraju istim izvorom.
- Prikaz: `case-timeline-view.js`. Mera M4 se računa iz ovih fajlova ([mere-misije.md](mere-misije.md)).

## Test

- `scripts/test_build_case_timeline.py`: tri vrste tačaka, poredak po datumu, nedatirane tačke, provera polja.
- `tools/tests/test-case-timeline-view.cjs`: signal se nikad ne prikazuje kao činjenica.
- `scripts/test_case_timeline_evidence_bridge.py`

## Ponavljanje

```sh
python3 -B scripts/build_case_timeline.py --out /tmp/dosije-hronologija   # ispisuje broj predmeta i M4
python3 -B scripts/test_build_case_timeline.py && node tools/tests/test-case-timeline-view.cjs
python3 -B -m unittest discover -s scripts -p test_case_timeline_evidence_bridge.py
```

## Poznate greške

- **Datum objave naspram datuma radnje.** Medijski signal nosi datum objave članka, ne datum radnje o kojoj piše; zato ima nivo `SIGNAL` i nikad nije poslednji korak.
- **Nedatirane tačke** izostavljaju se i broje u `undatedCount`; tačka bez bezbedne adrese izvora se izostavlja.
- **Preciznost datuma.** Tačka može imati dan, mesec ili godinu; poslednji korak bira se samo među tačkama sa punim danom.
- **Zakazan datum** (najavljeno ročište, rok) nije korak organa.
- **Skraćen tekst.** Labela se skraćuje na 280 znakova, a provera odbija svako drugo polje i svaku vrednost dužu od 300 znakova, da tekst članka ne bi stigao u javne fajlove.
- **Imenjaci u spoju predmeta.** Zapisi iz registra (`registry-`) se ne uzimaju; zajednički učesnik bez izvora koji obe hronologije citiraju ostaje „zadržan”, ne „potvrđen”.
- **Ponovljiva gradnja.** Isti commit daje iste fajlove; bez Git istorije `asOf` je današnji datum.

## Izmerena preciznost

Nije izmerena.

## Šta mera ne znači

- „Dana bez pomaka” ne znači da organ ništa nije uradio, nego da baza nema datiran korak sa izvorom.
- Medijski signal nije događaj ni dokaz da se nešto desilo.
- Zajednički učesnik dva predmeta nije veza među predmetima ni potvrda bilo čega.
- Hronologija ne govori ko je kriv ili umešan.
