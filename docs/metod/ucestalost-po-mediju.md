# Učestalost po mediju

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

## Definicija

Za jednog aktera, medij i kalendarski mesec, učestalost je broj analiziranih članaka tog medija u tom mesecu u kojima je akter prepoznat (brojilac), uz ukupan broj analiziranih članaka tog medija u tom mesecu (imenilac). Meri uzorak sačuvanih analiziranih članaka ovog izdanja, ne celu arhivu medija.

## Ulaz

- `shared-data/harvest/stored-census.jsonl.gz`: svaki analizirani članak, sa prepoznatim akterom ili bez njega (imenilac).
- `shared-data/harvest/stored-coverage.json`: broj po izvoru i godini, za proveru potpunosti popisa.
- `shared-data/harvest/stored-articles.jsonl.gz`: ID-jevi aktera po članku, spojeni po adresi.
- U izdanju i `data-core.js`, da svaki akter postoji u javnom grafu.

## Skripta

- `scripts/build_media_frequency.py`: mesečni brojevi po mediju i nizovi po akteru.
- `scripts/media_frequency_release.py`: uključuje se uz `build_pages.py --media-frequency` i piše `media-frequency-data.js`.
- Prikaz: `media-frequency.js`. Čitanje prikaza: `docs/media-frequency.md`.

## Test

- `scripts/test_media_frequency.py`
- `scripts/test_media_frequency_self_mention.py`
- `scripts/test_media_frequency_render.cjs`

## Ponavljanje

```sh
python3 -B scripts/build_media_frequency.py --output /tmp/media-frequency-data.js
python3 -B scripts/build_pages.py --out /tmp/dosije-site --media-frequency   # nov, prazan direktorijum
python3 -B scripts/test_media_frequency.py && python3 -B scripts/test_media_frequency_self_mention.py
node scripts/test_media_frequency_render.cjs media-frequency.js
```

## Poznate greške

- **Imenjaci i opšte reči.** Brojilac nasleđuje sve greške prepoznavanja imena; vidi [pominjanje-aktera.md](pominjanje-aktera.md).
- **Medij u sopstvenom članku.** „Rekao je za X” u članku medija X imenuje mesto izjave, pa se ne broji kao pominjanje medija X.
- **Datum objave.** Mesec je iz kalendarskog datuma objave u metapodacima, bez pretvaranja u UTC. Članci bez upotrebljivog meseca ili bez medija su van svih imenilaca i prebrojani su jednom za celo izdanje (`excludedUndatedOrUnassigned`).
- **Potpunost popisa.** Ako se broj adresa po izvoru i godini ne poklapa sa `stored-coverage.json`, gradnja se prekida umesto da prikaže delimičan imenilac.
- **Ista adresa.** Adresa koja se razlikuje samo po delu iza `#` broji se jednom; ista adresa sa različitim medijem ili datumom prekida gradnju.
- **Ponovljena vest** se ne spaja: preneta vest broji se u svakom mediju koji ju je objavio.
- **Nula i praznina.** Izmerena nula (medij ima analizirane članke u mesecu, ali nijedan sa akterom) razlikuje se od meseca bez podatka, koji se ne prikazuje kao nula.

## Izmerena preciznost

Nije izmerena. `scripts/audit_attribution.py` ima sloj „frequency” sa ručnim presudama u `research/quality/attribution-audit-labels.json`, ali trenutni uzorak nije označen, pa broj nije objavljen.

## Šta mera ne znači

- Udeo nije mera aktivnosti, važnosti ni odgovornosti aktera.
- Nije mera pristrasnosti ni uređivačke politike medija: uzorak po mediju i mesecu nije ujednačen.
- Mesec bez članaka u uzorku ne znači da medij tada nije pisao o akteru.
