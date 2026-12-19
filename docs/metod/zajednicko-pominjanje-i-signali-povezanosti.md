# Zajedničko pominjanje i signali povezanosti

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

## Definicija

Zajedničko pominjanje je par aktera koje sačuvani članci imenuju zajedno češće nego što bi se očekivalo slučajno: najmanje 3 zajednička članka i odnos posmatranog i očekivanog (lift) najmanje 3. Signal povezanosti je jedan od tri mehanička traga (zajedno u člancima, zajednički zapis u bazi, zajedno u danima oko događaja predmeta) sa nivoom LOW, MEDIUM ili HIGH po zapisanom pravilu.

## Ulaz

- `shared-data/harvest/stored-articles.jsonl.gz`, `events.jsonl.gz`, `stored-events.jsonl.gz`: datum, medij, naslov, link i ID-jevi aktera po članku i po rečenici sa događajem.
- `shared-data/harvest/actor-mentions.json.gz` i `stored-mentions.json.gz`: oznaka dvosmislenog imena.
- `data-core.js`, `data-relations.js`: imena, tipovi i dokumentovane veze sa izvorom.
- Za signale: isti metapodaci javne arhive koje čita `scripts/build_archive.py`. Tekst članka se ne čita.

## Skripta

- `scripts/build_comentions.py` piše `comention-data.js`. Jačina: „jak” uz 3+ zajedničke rečenice i 5+ članaka; „srednji” uz 1+ rečenicu i 3+ članka, ili uz 8+ članaka; inače „slab”.
- `scripts/build_affiliation_signals.py` piše `affiliation-signals.json` (u izdanju uz `--archive --affiliation-signals`). Pragovi, Poasonov test i tri vrste signala opisani su u `docs/signali-povezanosti.md`; vrsta „oko događaja predmeta” nikad ne dostiže HIGH.

## Test

- `scripts/test_comentions.py`
- `scripts/test_affiliation_signals.py` i `scripts/test_affiliation_signals_view.cjs`
- `scripts/test_linking_precision.py`: klase grešaka iz revizije povezivanja, i za parove.

## Ponavljanje

```sh
python3 -B scripts/build_comentions.py --out /tmp/comention-data.js
python3 -B scripts/build_affiliation_signals.py --out /tmp/affiliation-signals.json
python3 -B scripts/test_comentions.py
python3 -B scripts/test_affiliation_signals.py && node scripts/test_affiliation_signals_view.cjs
```

## Poznate greške

- **Imenjaci.** Ime koje rečnik imena označi kao deljeno ne ulazi u parove; osoba čije je puno ime deo naziva ustanove (škola, ulica) se izostavlja, jer bi članci o ustanovi bili brojani kao članci o osobi.
- **Opšte reči i generički nazivi.** Organizacija bez vlastitog imena („ВИШИ СУД”, „Гимназија”) ne ulazi u parove.
- **Ponovljena vest.** Isti naslov u više medija broji se jednom; vidi [ponovljena-vest.md](ponovljena-vest.md).
- **Okvir stranice.** Dva imena koja jedan medij lepi uz skoro svaki članak (bočna kolona, „pročitajte još”), ispod naslova koji ne pominju nijedno, brišu se iz tih članaka.
- **Spiskovi.** Članak sa više od 15 aktera (zajedničko pominjanje), odnosno priča sa više od 8 (signali), ne računa se.
- **Dupli zapis.** Par istog tipa čija imena sadrže jedno drugo ide na listu mogućih duplikata, ne među veze.
- **Organi postupka.** Sudovi, tužilaštva i policija ne uparuju se na osnovu članaka.
- **Datum objave naspram datuma radnje.** Prozor od 7 dana oko događaja predmeta poredi datum objave članka sa datumom događaja, ne datum radnje opisane u tekstu.
- **Lični finansijski podaci.** Prijavljeni prihodi i akcije ne grade strukturni signal.

## Izmerena preciznost

Nije izmerena. `scripts/audit_linking.py` spaja uzorak parova sa ručnim presudama iz `research/quality/linking-audit-labels.json`, ali uzorak nije potpuno označen, a za signale ne postoji označen uzorak; broj nije objavljen (M3).

## Šta mera ne znači

- Zajedničko pominjanje nije odnos: isti članci mogu pominjati saradnike, suparnike, suprotne strane u postupku ili samo istu temu.
- Signal nije optužba ni dokaz veze, kontrole ili koristi; HIGH znači samo da su ispunjeni pragovi učestalosti.
- Ne znači da je iko kriv, korumpiran ili umešan u bilo šta.
- Odsustvo signala ne znači da veze nema: korpus ne pokriva sve medije ni sve godine.
