# Govornik izjave

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

## Definicija

Govornik izjave je jedan akter kome rečenica sa glagolom izveštavanja („rekao”, „izjavio”, „naveo”, „poručio”, „saopštio”…) neposredno pripisuje izjavu; drugi prepoznati akteri u istoj rečenici beleže se kao „pomenuti”. Na profilu se par govornik i pomenuti prikazuje tek kada ga podrže najmanje 2 različita članka.

## Ulaz

- Privatni paket sačuvanih izvoda članaka; tekst se čita samo lokalno.
- `shared-data/harvest/stored-speech.jsonl.gz`: po tragu datum, medij, naslov, link, ID govornika i ID-jevi pomenutih, bez rečenice i citata.
- `data-core.js`: imena aktera i funkcije iz registra.

## Skripta

- `harvest/speaker.py`: `classify` i `article_attributions` odlučuju o govorniku rečenice.
- `harvest/stored_analysis.py`: pokreće ga nad privatnim izvodima i piše `stored-speech.jsonl.gz`.
- `scripts/build_speech.py`: parovi sa najmanje 2 članka, samo dozvoljena polja.
- `scripts/speech_release.py`: uključuje se uz `build_pages.py --include-speech` i piše `speech-data.js`.

## Test

- `harvest/test_speaker.py` i `harvest/test_speaker_guards.py`
- `scripts/test_speech.py` i `scripts/test_speech_release.py`

## Ponavljanje

```sh
python3 -B -m unittest harvest.test_speaker harvest.test_speaker_guards
python3 -B -m unittest scripts.test_speech scripts.test_speech_release
python3 -B scripts/build_speech.py --output /tmp/speech-data.js
python3 -B scripts/audit_attribution.py      # automatske provere i ručne presude
```

## Poznate greške

Zaštite iz revizije pripisivanja (decembar 2026), sve u `harvest/speaker.py`:

- **Padež.** Govornik mora stajati u osnovnom obliku: „o X je rekao” i „za X rekao” imenuju temu ili primaoca, ne govornika; ime iza predloga nikad ne govori.
- **Ustanova i medij** govore samo kao subjekat rečenice. Medij u apoziciji („za televiziju X”, „na mreži X”) je mesto izjave, a društvena mreža nikad ne govori.
- **Citat.** Glagol unutar navodnika ne pripisuje spoljnu rečenicu akterima iz citata.
- **Imenjaci.** Ime sa više mogućih ID-jeva ne postaje govornik. Profil iz registra govori samo kada uz ime stoji njegova registrovana funkcija ili ga prethodna rečenica imenuje sa tom funkcijom; druga trenutna funkcija prekida prenošenje.
- **Opšte reči.** Generički naziv iz registra („Predsednik opštine”, „Skupština grada”) nije ni govornik ni pomenuti; obična imenica nije medij („fiskalne politike” nije „Politika”).
- **Titula i mesto.** Ime unutar govornikove titule i mesto izjave odmah iza glagola („izjavio je u Skupštini”) nisu pominjanje.
- **Potpis autora** uklanja se pre analize.
- **Datum objave naspram datuma izjave.** Trag nosi datum objave članka, ne dan kada je izjava data.
- Pojedinačni sporni izvori mogu biti na uredničkoj zadršci u `build_speech.py`; tada se njihov par ne objavljuje.

## Izmerena preciznost

Nije izmerena. `scripts/audit_attribution.py` spaja uzorak sloja „speech” sa ručnim presudama u `research/quality/attribution-audit-labels.json`, ali uzorak nije potpuno označen, pa broj nije objavljen (M3).

## Šta mera ne znači

- Pomenuti akter nije nužno predmet izjave: beleži se samo da je u istoj rečenici.
- Izjava nije utvrđena činjenica, a par govornik–pomenuti ne znači saradnju, sukob ni optužbu.
- Ne znači da je iko kriv za ono što je izgovoreno ili o čemu se govori.
