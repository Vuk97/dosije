# Ponovljena (preneta) vest

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

## Definicija

Ponovljena vest je isti tekst objavljen u više medija ili na više adresa, najčešće agencijska vest ili regionalna izdanja jedne redakcije. U javnoj arhivi zapisi sa istim ključem naslova, objavljeni najviše jedan kalendarski dan posle prvog, prikazuju se kao jedna stavka: prvi zapis, a ostali ispod „Први објавио …; пренето у још N записа”.

## Ulaz

- `archive/index.json` i `archive/<godina>.json` iz izdanja: red je datum, izvor, naslov, link, akteri i vrste događaja; tekst članka se ne koristi.

## Skripta

- `archive-view.js`: `titleKey` i `groupReprints`. Ključ naslova je naslov preveden u latinicu, bez dijakritike, velikih slova, interpunkcije i oznaka kao FOTO, VIDEO, UŽIVO; brojevi ostaju. Naslov kraći od 4 reči ili 20 znakova nema ključ i nikad se ne grupiše. Uz broj članaka prikaz piše i broj nezavisnih objava.
- Srodna pravila u drugim merama:
  - `scripts/build_archive.py` (`dedupe`): isti medij, isti dan i isti naslov na više adresa (rubrike) postaju jedan zapis sa najkraćom adresom.
  - `scripts/build_comentions.py` (`drop_repeats`): isti naslov od 4+ reči broji se kao jedan članak, najraniji, bez obzira na razmak u danima.
  - `scripts/build_affiliation_signals.py` (`story_key`): isti naslov u više medija je jedna priča.
  - `scripts/corpus_event_index.py`: isti tekst izdvojenih pasusa broji se jednom.

## Test

- `scripts/test_archive_view.cjs`: grupisanje u roku od jednog dana, brojevi u naslovu ostaju različiti, kratki opšti naslovi se ne spajaju.
- `scripts/test_archive.py`: spajanje zapisa istog medija, dana i naslova u izgradnji arhive.

## Ponavljanje

```sh
node scripts/test_archive_view.cjs
python3 -B -m unittest scripts.test_archive
python3 -B scripts/build_pages.py --out /tmp/dosije-site --archive   # nov, prazan direktorijum; arhiva za prikaz
```

## Poznate greške

- **Opšti naslovi.** Rubrike kao „Vesti dana” nemaju ključ, pa se ne spajaju čak i kada su iste; zato važi donja granica od 4 reči i 20 znakova.
- **Promenjen naslov.** Preneta vest sa izmenjenim naslovom (druga reč, dodat medij) ostaje zasebna stavka; slični prepisi nisu razrešeni.
- **Isti naslov, različita vest.** Dva nezavisna teksta sa istim dugim naslovom istog ili narednog dana biće spojena.
- **Datum objave.** Grupisanje se oslanja na datum objave iz metapodataka; zapis bez datuma ili sa pogrešnim datumom ne spaja se sa ostalima. „Prvi objavio” je najraniji datum u korpusu, ne nužno stvarni izvor vesti.
- **Različita pravila po meri.** Arhiva traži razmak od najviše jednog dana, a zajedničko pominjanje i signali ne; učestalost po mediju i pokrivenost korpusa prenete vesti ne spajaju.

## Izmerena preciznost

Nije izmerena.

## Šta mera ne znači

- Preneta vest nije nov, nezavisan izvor: deset medija sa istim tekstom su jedna objava.
- „Prvi objavio” ne znači da je taj medij autor vesti.
- Broj prenosa nije mera tačnosti ni važnosti vesti.
