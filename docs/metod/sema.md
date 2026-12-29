# Prepoznaj šemu

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

Strana `sema.html` pravi se pri izradi izdanja (`scripts/build_sema.py`). Znanje je ručno pregledano i stoji u `research/seme.json`: 14 šema, znaci koje građanin može da vidi, veze sa predmetima i pet priča za vežbu.

## Kad predmet stoji u šemi

Samo kad to nosi rečenica samog predmeta u `data-core.js`: sažetak, naslov, događaj ili uloga učesnika. Veza čuva mesto, datum događaja, tačnu rečenicu, izvore i osnov:

- `presuda`: sud je odlučio, i napomena kaže o čemu (prekršaj, nabavka, prvi stepen);
- `organ`: tužilaštvo sumnja, revizija ili Agencija je utvrdila, posmatračka misija je zabeležila;
- `mediji`: pišu mediji ili udruženja.

Polje `ishod` kaže kad je sud oslobodio optužene ili je tužilaštvo obustavilo postupak. Takav predmet ostaje na strani sa tom oznakom, jer pokazuje kako sumnja izgleda i kako se završila. Build odbija tabelu kad rečenice više nema u zapisu, kad izvor ne pripada toj rečenici i kad veza stoji dva puta. Predmeti koji ne liče ni na jednu šemu ostali su van.

Šema „Privremeni direktor“ ima granicu napisanu na strani: predmeti beleže status vršioca dužnosti, a ne da je on uzrok odluke. Deljenje jedne nabavke na manje delove nema nijedan predmet, i to piše uz znak.

## Zakon

Strana ne uvodi nove članove zakona. Uzima samo tvrdnje iz `research/nadleznosti.json`, sa citatom i danom čitanja. Zakon o javnim nabavkama i Zakon o javnoj svojini nisu mogli da se otvore 27. 12. 2026, pa iz njih nema članova. To piše i na strani.

## Rangiranje (`sema-engine.js`)

Čitalac bira temu i odgovara na najviše šest pitanja: prvo zajednička, pa ona koja mogu da potvrde ili obore šemu koja vodi. Svako „da“ nosi 1 do 3 poena jednoj ili više šema. Jedno jasno „ne“ na glavni znak oduzima jedan poen, samo jednom. Šema se pokazuje sa bar dva potvrđena znaka i četiri poena, najviše tri šeme. Inače piše „Nema dovoljno znakova“.

Provera je u `scripts/sema_scenariji.json`, pisana pre podešavanja:

| Grupa | Prvi prolaz | Posle podešavanja |
|---|---|---|
| 30 priča, 10 nevinih | 30 | 30 |
| 10 težih, dodatih kad je prva prošla bez greške | 5 | 8 |

Priče i pitanja pisao je isti autor, pa rezultat ne kaže kako bi prošli pravi čitaoci. Dve teže nevine priče (33 i 40) i dalje liče na šemu, jer imaju dva jaka znaka. Zato uz svaki znak stoji obično objašnjenje.

## Ponavljanje imena

Samo dokumentovani učesnici u dva ili više predmeta iste šeme, sa ulogom iz zapisa. Ne ulaze oštećeni, svedoci, oni koji su prijavili, puka pominjanja i osobe iz registra bez proverene veze. Sudovi, tužilaštva, revizija i posmatrači stoje odvojeno, jer je njihov posao da se tu pojave. Ponavljanje nije krivica.

## Privatnost i tišina

Odgovori ostaju u adresi strane kao slova `d`, `n`, `z`. Strana ništa ne čuva i ne šalje. Predmet o izboru predsednika i imena kandidata ne ulaze u izdanja do 27. 12. 2026, a strana učitava `izborna-tisina.js`.

Provere: `scripts/test_build_sema.py`, `scripts/test_sema.cjs`, `scripts/checks.d/94-sema.sh`.

## Повучено 27. децембра 2026.

Други читалац је прочитао свих 132 везе предмета и шеме уз реченицу из записа. Повучена је 31 веза: реченица није говорила о тој шеми, или су људи у предмету ослобођени, или је истрага обустављена. Остала је 101. Build од тада одбија предмет чији је исход ослобађање или обустава. Налази страних посматрача више не стоје као „орган”, а првостепена пресуда носи ознаку да није коначна.
