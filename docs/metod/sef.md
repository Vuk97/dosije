# Sef za dokaze

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

Strana `sef.html` pomaže nekome ko ima fotografije ili dokumenta o zloupotrebi vlasti da ih pripremi pre nego što ih da novinaru, advokatu ili organu: da vidi šta datoteke odaju, napravi čiste kopije, zapiše poreklo i zaključa ih. Sve se računa u pregledaču. Datoteke, imena, beleške i lozinka se ne šalju, ne čuvaju i nisu deo adrese ni naslova.

Fajlovi: `sef-engine.js` (čiste funkcije), `sef-view.js` (stranica), `sef.css`, `scripts/build_sef.py`.

## Šta se čita i šta se čisti

| Vrsta | Čita se | Čisti se |
|---|---|---|
| JPEG, PNG, WebP | EXIF, XMP, IPTC, komentari, C2PA, umanjena slika, profil boja, dodatak iza kraja slike | da: slika se ponovo crta, iz nove datoteke ostaju samo delovi potrebni za prikaz, pa se gotovi bajtovi čitaju ponovo |
| DOCX | `docProps`, autori komentara i izmena, korisničko ime iz putanja, podaci u slikama | da: `docProps`, `people.xml`, imena, datumi izmena, `rsid`, šablon i podaci u JPEG i PNG slikama. Tekst, komentari i praćene izmene ostaju, i strana to kaže. Ako ime i dalje piše u tekstu, navodi se |
| XLSX, PPTX, ODT i drugo u ZIP-u | `docProps` ako postoji | ne |
| PDF | autor, program, datumi, autori beleški, ranije verzije, prilozi | ne: strana savetuje snimak ekrana |
| Ostalo | ništa | ne |

DOCX sa makroom ili digitalnim potpisom, i svaki kod koga završna provera ne prođe, ne dobija čistu kopiju. Opisi slika, ugrađeni objekti i `customXml` se ne prepravljaju; navode se kao ostatak.

Pokrivanje je puna crna boja upisana u piksele i raširena za po jedan piksel. Gotova kopija se otvara ponovo i svaki pokriveni deo mora da bude crn (PNG tačno, JPEG sa odstupanjem do 12 od 255, i do 96 u 16 piksela uz ivicu). Čim se oznake promene, stara kopija više ne može da se preuzme.

Ako pregledač ne dozvoljava čitanje platna (Tor Browser), skriveni podaci se isecaju bez ponovnog crtanja, a pokrivanje nije moguće. Strana to kaže.

Granice: 100 MB po datoteci, 100 MB po paketu, 200 datoteka.

## Dnevnik

Za original i čistu kopiju: SHA-256, veličina, vreme (UTC, po satu uređaja) i beleška. Otisak dokazuje samo da je datoteka ista. Ne dokazuje ko ju je napravio, kada, ni da je sadržaj istinit.

## Paket

Jedan HTML dokument, bez imena sajta. U elementu `#paket` je base64 ovog bloka:

| Bajtovi | Sadržaj |
|---|---|
| 0–7 | `ZAKLJUC1` |
| 8–11 | broj krugova, big endian (1.000.000; čitač odbija manje od 600.000) |
| 12–27 | so |
| 28–39 | jednokratni broj |
| 40– | AES-256-GCM sa oznakom od 16 bajtova na kraju; prvih 40 bajtova je dodatni podatak (AAD) |

Ključ: PBKDF2-SHA-256 od lozinke u UTF-8, posle NFKC i svođenja razmaka na jedan. Otvoren sadržaj: 4 bajta dužine spiska, spisak (`{"v":1,"files":[{name,type,size,sha256}]}`), datoteke redom, nule do punih 64 KB. Veličina paketa zato pokazuje samo približnu veličinu sadržaja.

CSP u paketu: `default-src 'none'`, `connect-src 'none'`, program i stil samo po otisku. `scripts/test_sef_paket.py` otvara paket samo po ovom opisu, bez koda sajta.

Predložena lozinka: sedam reči sa spiska u `sef-engine.js`, svaka jednako verovatna (`crypto.getRandomValues`, bez ostatka pri deljenju). Procena je broj reči puta log2(dužina spiska). Za sopstvenu lozinku se broj ne navodi; prima se šest različitih reči ili 20 nepovezanih znakova.

## Kome dalje

Samo tvrdnje i izvori iz `nadlezni-data/` ([Ko je nadležan](ko-je-nadlezan.md)). Strana ne preporučuje novinare ni advokate i ne obećava anonimnost ni zaštitu.

## Šta nije pokriveno

- Čišćenje ne menja ono što se na slici vidi, niti uporedive tragove senzora.
- Zaključan paket i dalje pokazuje da postoji, kome je poslat i približno koliki je.
- Tokom izborne tišine dnevnik i paket se ne menjaju: u njima su samo reči i datoteke čitaoca, bez podataka iz Dosijea.

Provere: `scripts/test_sef.cjs` u redovnoj proveri, `scripts/proba_sef.cjs` u pregledaču, ručno.
