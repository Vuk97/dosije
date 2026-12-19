# Pokrivenost korpusa

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

## Definicija

Pokrivenost korpusa je broj zapisa po izvoru (mediju) i godini objave, u dve odvojene kolone: cela baza prikupljanja i sačuvani analizirani članci. Kada je priložen raniji snimak, uz broj stoji neto promena, samo za izvor i godinu koji postoje u oba snimka iste kolone.

## Ulaz

- `shared-data/harvest/coverage.json`: baza prikupljanja (piše je `harvest.analyze export`).
- `shared-data/harvest/stored-coverage.json`: sačuvani analizirani članci (piše ga `harvest/stored_analysis.py`).
- Po želji raniji objavljeni `corpus-coverage.json` ili zapečaćena potvrda (`--previous-coverage`), uz trenutni trenutak izdanja (`--coverage-edition`).

## Skripta

- `scripts/build_corpus_coverage.py` (`snapshot`, `stage_corpus_coverage`), koju poziva `scripts/build_pages.py` uz `--archive`; piše `corpus-coverage.json`.
- Prikaz: `corpus-coverage-view.js`.

## Test

- `scripts/test_corpus_coverage.py`: javni izlaz i „unknown”, promena samo u istoj koloni, zapečaćena potvrda bez privatnih Git oznaka, odbijanje pogrešnih polja i dupliranih ključeva.
- `scripts/test_corpus_coverage_view.cjs`

## Ponavljanje

```sh
python3 -B scripts/build_pages.py --out /tmp/dosije-site --archive   # nov, prazan direktorijum; piše corpus-coverage.json
python3 -B -m unittest scripts.test_corpus_coverage && node --test scripts/test_corpus_coverage_view.cjs
```

## Poznate greške

- **Datum objave.** Godina je godina objave iz metapodataka članka. Zapis bez poznatog datuma ide u „unknown” („Bez poznate godine”) i ne učestvuje u promeni.
- **Preklapanje kolona.** Isti članak može biti u obe kolone; kolone se ne sabiraju i nisu broj naslova u javnoj arhivi.
- **Nula i praznina.** 0 je zabeležena nula, a „—” znači da podatak nedostaje.
- **Promena.** Razlika je neto promena broja zapisa u odnosu na raniji snimak, ne broj novih članaka; izvor ili godina koji postoje samo u jednom snimku se ne porede.
- **Poreklo ranijeg snimka.** Zapečaćena potvrda prihvata se samo ako se njen pečat proveri u zvaničnom javnom Git klonu bez mreže (`--coverage-public-git-dir`).
- **Ponovljena vest** se ovde ne spaja: preneta vest se broji u svakom mediju koji je objavio.

## Izmerena preciznost

Nije izmerena.

## Šta mera ne znači

- Pokrivenost nije broj svih članaka koje je medij objavio, samo broj zapisa koje korpus ima.
- Mala ili nulta brojka ne znači da je medij nešto prećutao.
- Rast brojke ne znači da je medij više pisao, nego da je korpus više prikupio.
