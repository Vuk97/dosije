# Mere misije (M1–M10)

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

## Definicija

Mere misije su deset brojeva iz `docs/misija-4.md` koje jedna skripta računa iz repoa i izgrađenog izdanja, svaku kao vrednost, brojilac, imenilac i ulaze. Mera čiji ulaz ne postoji ima vrednost `null`, nikad 0.

| Mera | Kako je računa kod |
| --- | --- |
| M1 | udeo sačuvanih članaka sa akterom `registry-issuer-`, `registry-payer-` ili `registry-person-` u kojima nema nijednog drugog aktera |
| M2 | udeo redova javne arhive (`archive/<godina>.json`) bez punog datuma (dan) |
| M3 | tačno / provereno iz `research/precision/rezultat.json`; `null` dok fajl ne postoji |
| M4 | predmeti sa bar 3 datirane tačke i poslednjim korakom sa izvorom, iz `slucaj-hronologija/` ([ziva-hronologija.md](ziva-hronologija.md)) |
| M5 | 1 ako izdanje ima `podaci/izdanje.json`, inače 0 |
| M6 | udeo fajlova u `podaci/` čiji se SHA-256 poklapa sa redom u `podaci/SHA256SUMS` |
| M7 | dani od najnovijeg datuma u arhivi (ne posle datuma izdanja) do datuma izdanja |
| M8 | izvori iz `stored-coverage.json` sa bar jednim člankom u svakoj godini 2020–2026 ([pokrivenost-korpusa.md](pokrivenost-korpusa.md)) |
| M9 | nalazi u `research/findings/` sa nepraznim `alternativeExplanations` i `nextQuestions` |
| M10 | mere M1–M10 koje imaju sopstveni fajl `docs/metod/m<broj>-….md` (tačan broj) ili popunjen red u ovoj tabeli, uz odeljke Ulaz, Skripta, Test, Ponavljanje i Šta mera ne znači (`described_measures`) |

## Ulaz

- Iz repoa: `shared-data/harvest/stored-articles.jsonl.gz`, `shared-data/harvest/stored-coverage.json`, `research/precision/rezultat.json`, `research/findings/`, `docs/metod/`.
- Iz izgrađenog izdanja (`--out`): `archive/`, `slucaj-hronologija/`, `podaci/`.

## Skripta

- `scripts/mission_metrics.py`: `compute`, javni oblik `public` (samo nazivi i brojevi, bez putanja i otisaka ulaza) i `compare` (mere koje su se pogoršale od prethodnog izdanja; za M1, M2 i M7 manje je bolje).
- `scripts/build_pages.py` piše `mission-metrics.json` u svako izdanje.

## Test

- `scripts/test_mission_metrics.py`: sve mere na izmišljenom ulazu, `null` bez ulaza, javni oblik bez putanja, poređenje izdanja.

## Ponavljanje

```sh
python3 -B scripts/mission_metrics.py                                  # samo mere iz repoa; ostale su null
python3 -B scripts/build_pages.py --out /tmp/dosije-site --archive     # nov, prazan direktorijum
python3 -B scripts/mission_metrics.py --out /tmp/dosije-site --edition-date 2026-12-18 --private /tmp/mere-ulazi.json
python3 -B scripts/test_mission_metrics.py
```

## Poznate greške

- **M1 meri članke, ne veze.** Članak sa jednim generičkim registarskim tragom i jednim uređenim akterom ne ulazi u brojilac.
- **M2 i datum objave.** Datum samo sa mesecom ili godinom računa se kao „bez datuma”; datum je datum objave, ne datum radnje.
- **M7** zavisi od datuma izdanja (`--edition-date`, inače današnji dan); datum u arhivi posle datuma izdanja se zanemaruje.
- **M8** traži bar jedan članak u svakoj godini; jedan članak godišnje je dovoljan, pa mera ne govori o gustini.
- **M10** meri da li opis postoji, ne da li je tačan: red u tabeli se broji čim nije prazan i dok dokument ima sve odeljke. Tačnost opisa čuvaju testovi navedeni u svakom dokumentu.
- **Bez izdanja** (bez `--out`) M2, M4, M5, M6 i M7 ostaju `null`.

## Izmerena preciznost

Nije izmerena. M3 je sama mera preciznosti i ostaje `null` dok ne postoji `research/precision/rezultat.json`.

## Šta mera ne znači

- Mere opisuju stanje podataka i rada na sajtu (koliko je očišćeno, datirano, pokriveno, opisano), ne stanje u društvu.
- Nijedna mera nije ocena osobe, institucije ili medija, i nijedna ne znači da je iko kriv.
- Pogoršanje mere može značiti da je korpus porastao brže od čišćenja, ne da je rad lošiji.
