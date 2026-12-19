# Funkcija u vremenu

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

## Definicija

Za svaki događaj predmeta, funkcija u vremenu navodi rukovodeće javne funkcije (ministar, direktor, tužilac, gradonačelnik, predsednik Narodne skupštine i njihovi vršioci dužnosti) osoba i ustanova koje su učesnici tog događaja, a ako događaj nema učesnike, učesnici predmeta. Svaka funkcija nosi status „within” kada njen period sigurno obuhvata datum događaja ili „unknown” kada to nije sigurno; funkcija čiji period sigurno ne obuhvata datum („outside”) se ne prikazuje.

## Ulaz

- `data-core.js`: entiteti, izvori sa adresom, predmeti i njihovi događaji sa datumom.
- `data-relations.js`: veze osoba–ustanova sa labelom funkcije, periodom, nivoom tvrdnje i izvorima.

## Skripta

- `scripts/build_office_at_time.py` piše `office-at-time-data.js` (u izdanju uz `build_pages.py --office-at-time`).
- Prikaz: `scene-office-at-time.js`.
- Veza ulazi samo ako je nivo `FACT`, labela je rukovodeća funkcija, vrsta je imenovanje, javna funkcija ili izvršna uloga (ili dokumentovana veza bez vrste) i ima bar jedan izvor sa http(s) adresom. Funkcija u firmi ili organizaciji ulazi samo kada je označena kao javna funkcija.

## Test

- `scripts/test_build_office_at_time.py`: deset pregledanih predmeta, nevažeći i delimični datumi, bez izmišljanja mandata, korporativne titule, zakazani događaj.
- `scripts/test_office_state_date.py`: datum stanja nije kraj mandata.

## Ponavljanje

```sh
python3 -B scripts/build_office_at_time.py --output /tmp/office-at-time-data.js
python3 -B scripts/test_build_office_at_time.py && python3 -B scripts/test_office_state_date.py
```

## Poznate greške

- **Datum stanja nije kraj mandata.** Kraj koji samo ponavlja dan kada je zapis ili izvor video funkciju ne računa se kao kraj, osim ako tekst veze kaže da je funkcija prestala (ostavka, razrešenje, smena, istek…).
- **Datum imenovanja nije mandat.** Izvor koji beleži samo datum događaja imenovanja ne daje period; tada je status „unknown”.
- **Protivrečni ili delimični datumi.** Dva različita datuma za isti kraj daju nepoznat period; datum samo sa godinom ili mesecom daje „unknown” kada se preklapa sa granicom perioda. Datumi se nikad ne izvlače iz slobodnog teksta.
- **Zakazan događaj** je uvek „unknown”.
- **Imenjaci.** Funkcija se vezuje po ID-ju iz grafa, ne po imenu; greška u identitetu u grafu prenosi se ovde.
- **Datum objave naspram datuma radnje.** Poređenje važi samo ako je događaj predmeta datiran danom radnje; događaj datiran danom izveštaja pomera poređenje.

## Izmerena preciznost

Nije izmerena. `scripts/audit_attribution.py` ima sloj „office” sa ručnim presudama u `research/quality/attribution-audit-labels.json` za periode funkcija, ne za ovaj spoj sa događajima; broj nije objavljen (M3).

## Šta mera ne znači

- Funkcija u vreme događaja ne znači da je ta osoba odlučivala o događaju niti da je za njega odgovorna.
- „Unknown” ne znači da osoba tada nije bila na funkciji.
- Ne znači da je iko kriv ili umešan u predmet.
