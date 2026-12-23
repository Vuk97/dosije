# Ko je nadležan

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

Strana `nadlezni.html` za konkretan problem pokazuje organ koji mora da postupi, zakon i član, rok, sadržaj dopisa i sledeći korak kad organ ćuti.

- **Pravni deo je ručno sastavljen** u `research/nadleznosti.json`. Svaka tvrdnja ima zakon, član, kratak navod i dan čitanja. `scripts/build_nadlezni.py` odbija tvrdnju bez izvora, rok kog nema u navodu i rok ili član napisan van tvrdnje.
- **Kako je čitano.** Oznaka `citanje: tekst` znači da je navod prepisan iz punog teksta otvorenog u pregledaču (Zakon o policiji, Zakon o planiranju i izgradnji). Oznaka `citanje: izvod` znači da je navod izdvojio alat za čitanje strana. Pre izmene takvog navoda uporedi ga sa tekstom na adresi izvora.
- **Druga provera.** Polje `provera` nosi dan i ishod kad je isti član otvorio neko ko tvrdnju nije pisao: `potvrdjeno` ili `ispravljeno`. Tvrdnja sa rokom bez tog polja ne prolazi. Kad menjaš tvrdnju, obriši `provera` dok je drugi ne pročita.
- **Šta nije potvrđeno** piše na kartici rečenicom „Rok nismo potvrdili“. Rok se ne nagađa.
- **Ko je na čelu organa** dolazi iz pravila strane „Vlast na dan“ za dan izdanja, sa istom ogradom. Predsednički kandidat se izostavlja.
- **Predmeti i gotovi zahtevi** su ručno izabrani po oblasti ili organu. Nisu dokaz o slučaju čitaoca.
- **Pretraga** radi u pregledaču, u oba pisma, bez dijakritika i sa padežima. Merilo je `scripts/nadlezni_upiti.json`.
- **Dopis** nastaje u pregledaču. Podaci čitaoca se ne čuvaju, ne šalju i ne ulaze u adresu strane.
