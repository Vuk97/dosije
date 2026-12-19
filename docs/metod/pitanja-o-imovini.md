# Pitanja o imovinskim prijavama („nelogičnosti za proveru”)

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

## Definicija

Za profil funkcionera u javnom registru imovine, pravila izdvajaju pitanja za proveru poređenjem brojeva iz prikaza registra: skok ili pad imovine između dve uzastopne prijave, površina nestala iz prikaza, nepokretnosti bez površine, rast imovine uz nizak prijavljeni prihod i izostala prijava posle stupanja na funkciju ili njenog prestanka. Svako pitanje čeka uredničku proveru dok ga urednik ne označi kao provereno, objašnjeno ili odbačeno.

## Ulaz

- `shared-data/registry-profiles.zip`, raspakovan u izdanju kao `registry-profiles/person-<id>.json.gz`: prijave sa datumom podnošenja, površinama, brojem nepokretnosti, prihodom i funkcijama.
- U izdanju `data-core.js` (predmeti i imena) i `asset-register-index.json` (pregledane veze profila sa akterom).
- `research/asset-question-reviews.json`: uredničke odluke, proverene polje po polje.

## Skripta

- `asset-declarations-view.js`: `checks` (pravila), `summarize` i težine (`WEIGHT`).
- `scripts/build_asset_checks.cjs` piše `asset-checks-index.json`; `scripts/build_pages.py` ga poziva pri svakoj gradnji izdanja.

Pravila iz koda:

- **Skok / pad:** između dve uzastopne prijave površina objekata ili zemljišta poraste (ili padne) bar 100 m² i bar 50%, ili se broj nepokretnosti promeni bar za dva.
- **Rast uz nizak prihod:** bar tri prijave u bar tri godine, površina se bar udvostruči i poraste bar 200 m², a prosečan prijavljeni godišnji prihod je ispod 1,5 mil. RSD.
- **Bez prijave posle stupanja ili prestanka:** funkcija od 2010, starija od 120 dana, bez druge aktivne funkcije, i nema prijave od 30 dana pre do 90 dana posle tog datuma.
- Težine za redosled liste: rast uz nizak prihod 4, skok 3, pad 2, ostalo 1; pitanje koje sama prijava objašnjava nasleđem, poklonom ili restitucijom ima težinu 1.

## Test

- `tools/tests/test-asset-declarations-view.cjs`: pravila, identitet uredničke odluke, javno izdanje.
- `tools/tests/test-asset-checks-fairness.cjs`: hektari, prva prijava bez površine, navedeni osnov sticanja.

## Ponavljanje

```sh
python3 -B scripts/build_pages.py --out /tmp/dosije-site          # nov, prazan direktorijum; raspakuje profile
node scripts/build_asset_checks.cjs /tmp/dosije-site 2026-12-18
node tools/tests/test-asset-declarations-view.cjs && node tools/tests/test-asset-checks-fairness.cjs
```

## Poznate greške

- **Prikaz, ne original.** Brojevi su iz ogledala javnog registra; original Agencije nije nezavisno proveren, pa se greška prikaza prenosi.
- **Površina** je zbir celih parcela i objekata bez obzira na udeo; hektari se pretvaraju u m². Prva prijava sa nepokretnostima bez površine nije nula od koje se meri rast.
- **Šta prikaz nema.** Štednja, krediti, pokloni i imovina supružnika i dece nisu u prikazu, pa „nizak prihod” ne obuhvata sve izvore.
- **Datum.** Pitanje nosi datum podnošenja prijave, ne datum sticanja ili otuđenja.
- **Imenjaci.** Profil se vezuje za predmet samo preko pregledane veze identiteta ili preko organizacije; veza preko organizacije koju deli više od 12 profila se odbacuje.
- **Opseg liste.** Lista čuva do 3.000 profila po težini i, pored toga, sve profile vezane za predmet.

## Izmerena preciznost

Nije izmerena.

## Šta mera ne znači

- Pitanje nije dokaz nezakonitog sticanja, propusta ni krivice; lista je lista pitanja, ne lista sumnjivih.
- Pad imovine nije dokaz prodaje, a izostala prijava u prikazu ne znači da prijava nije podneta.
- Ne znači da je iko korumpiran ili kriv.
