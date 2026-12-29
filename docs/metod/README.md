# Metodologija: kako se računa svaka mera i signal

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

Svaka mera i svaki signal na sajtu ima ovde jedan dokument: definiciju u dve rečenice, ulazne fajlove, skriptu koja računa, test koji je čuva, komandu za ponavljanje iz korena repoa, poznate greške, izmerenu preciznost (ako postoji) i šta mera **ne** znači. Opisi su napisani prema kodu; kada se kod promeni, menja se i dokument.

Sve mere su mehaničke. Prepoznato ime, zajedničko pominjanje, vrsta događaja i nivo pouzdanosti su signali za čitanje i proveru, ne tvrdnje o ljudima. Signal nije optužba. Granice rada su u `docs/misija-4.md`.

| Dokument | Šta opisuje |
| --- | --- |
| [Pominjanje aktera](pominjanje-aktera.md) | kada se smatra da članak imenuje aktera iz grafa i koje zaštite odbacuju lažne pogotke |
| [Zajedničko pominjanje i signali povezanosti](zajednicko-pominjanje-i-signali-povezanosti.md) | parovi aktera iz istih članaka i tri vrste signala sa nivoom LOW, MEDIUM, HIGH |
| [Događaj u medijima](dogadjaj-u-medijima.md) | rečnički tragovi vrste događaja u naslovima i pasusima |
| [Pokrivenost korpusa](pokrivenost-korpusa.md) | broj zapisa po izvoru i godini i promena od prethodnog snimka |
| [Učestalost po mediju](ucestalost-po-mediju.md) | udeo analiziranih članaka jednog medija u mesecu koji pominju aktera |
| [Govornik izjave](govornik-izjave.md) | kome rečenica pripisuje izjavu i koga pominje |
| [Funkcija u vremenu](funkcija-u-vremenu.md) | ko je bio na rukovodećoj javnoj funkciji na datum događaja predmeta |
| [Vlast na dan](vlast-na-dan.md) | ko je prema zapisima držao ključnu funkciju na izabrani dan, sa preciznošću, prazninama i protivrečnostima |
| [Šta se pomerilo](posle-promene.md) | koji predmeti imaju nov korak organa posle izbora 25. oktobra 2026, koji stoje i koliko dana, bez zaključka o uzroku |
| [Predmet za dva minuta](predmet-za-dva-minuta.md) | kako pravila od zapisa jednog predmeta prave nekoliko kartica, bez skraćivanja rečenica i bez jezičkog modela |
| [Sudnica](sudnica.md) | kako je utvrđena faza svakog postupka, kako se broje dani od poslednjeg zabeleženog koraka i iz kojih predmeta je računato trajanje |
| [Gde zapne](zastoj.md) | kako je svakom postupku utvrđen organ, kako se broje dani bez novog koraka u našem zapisu i ko je po registru tada vodio organ |
| [Istražni sto](sto.md) | koje se veze između do osam zapisa računaju, kuda put ne sme da ide i kako se traže praznine |
| [Budžet tvog mesta](budzet.md) | koje tabele prolaze proveru, kako se mesta porede po stanovniku, šta je samo drugo knjiženje i zašto je ovo plan, a ne isplata |
| [Isti dan u naslovima](cutanje.md) | po kojim rečima naslov pripada predmetu, koje naslove ne prenosimo i zašto ne kažemo ko nije pisao |
| [Predmet kao film](film.md) | kako se od kartica predmeta pravi kratak video, šta mora da ostane u svakom kadru i kako nastaje datoteka |
| [Dosije na engleskom](english.md) | kako se predmeti prevode rečenicu po rečenicu, šta se poredi i kako stranica kaže da prevod kasni |
| [Zidne novine](novine.md) | šta ulazi na odštampan list o jednom mestu, kojim redom i šta se nikad ne štampa |
| [Vremeplov](vremeplov.md) | kako se za jedan dan spajaju funkcije, faze predmeta, događaji i naslovi, i šta se radi sa datumom bez dana |
| [Iz ustanove u ustanovu](ekipa.md) | koji su prelazi iz tela u telo zajednički, zašto se velika tela ne broje i kako je svaki red pročitan |
| [Rentgen članka](rentgen.md) | koga i šta iz zapisa pominje nalepljeni tekst, i šta zapis o njima ima a tekst ne pominje |
| [Dosije uz vest](dodatak.md) | isto to u samoj vesti: dodatak za pregledač, dugme za obeleživače i „Podeli“ na telefonu |
| [Ko je nadležan](ko-je-nadlezan.md) | koji organ mora da postupi u konkretnom problemu, po kom zakonu i u kom roku, sa izvorom svake tvrdnje |
| [Prepoznaj šemu](sema.md) | kad predmet stoji u šemi, kako se rangiraju odgovori čitaoca i šta su pokazale probne priče |
| [Sef za dokaze](sef.md) | šta strana čita i čisti u datotekama čitaoca, kako je paket zaključan i od čega ne štiti |
| [Živa hronologija](ziva-hronologija.md) | jedna vremenska osa predmeta, poslednji korak organa i dani bez pomaka |
| [Ponovljena vest](ponovljena-vest.md) | kako se ista vest iz više medija prikazuje kao jedna stavka |
| [Mere misije](mere-misije.md) | deset mera M1–M10 iz `scripts/mission_metrics.py` |
| [Pitanja o imovinskim prijavama](pitanja-o-imovini.md) | pravila koja izdvajaju nelogičnosti u imovinskim prijavama za uredničku proveru |

Veze ka skriptama i testovima proverava `scripts/test_docs_links.py` (`python3 -B scripts/test_docs_links.py`): svaka relativna veza u `docs/**/*.md` mora voditi na postojeći fajl, a svaka putanja `scripts/…`, `harvest/…` i `tools/…` pomenuta u ovom direktorijumu mora postojati.

Izmerena preciznost: nijedna mera još nema objavljenu preciznost (M3 je `null` dok ne postoji `research/precision/rezultat.json`). Delimične ručne revizije postoje u `research/quality/`, sa alatima `scripts/audit_linking.py` i `scripts/audit_attribution.py`, ali njihovi uzorci nisu potpuno označeni.
