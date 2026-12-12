window.DOSIJE_SOURCE_VERIFICATION_TASKS = {
  "schema": "dosije.public.source-verification-tasks.v1",
  "tasks": [
    {
      "taskId": "tamnava-award-date",
      "sourceId": "source-f457e731c389284266aa",
      "sourceUrl": "https://www.ujn.gov.rs/wp-content/uploads/2018/11/img-Y21121408.pdf",
      "status": "chronological-conflict",
      "prompt": "Razjasniti razliku datuma zaključenja ugovora u izveštaju i primarnom obaveštenju.",
      "why": "Primarna odluka o dodeli je pronađena i datirana 13.8.2014; izvorni navod 13.8.2013 u izveštaju ostaje označen kao neusaglašen. Za zaključenje ugovora izveštaj navodi 21.8.2014, dok primarno obaveštenje navodi 19.8.2014 i ima registracioni datum 21.8.2014.",
      "locator": {
        "page": 13
      },
      "whatWouldResolve": "Potpisani ugovor i pouzdan zapis objavljivanja koji razdvajaju datum zaključenja, evidentiranja i objave za istu nabavku. Već pregledanu odluku o dodeli ne treba ponovo tražiti. Isplate, izvršenje i izvorna odluka o zaštiti prava ostaju zasebno neprovereni.",
      "automaticGraphFacts": 0,
      "requiredReviewedSources": [
        {
          "sourceId": "source-bd6d7b2f34ae94e1cc70",
          "sourceUrl": "https://www.eps.rs/cir/Nabavke/Odluka%20o%20dodeli%20ugovora%20u%20pregovarackom%20postupku%20bez%20objavljivanja%20poziva%20za%20podnosenje%20ponuda%20CJN%2008-14.pdf",
          "pages": [
            1,
            2
          ]
        },
        {
          "sourceId": "source-12b5a4e4e55022e85f49",
          "sourceUrl": "https://www.eps.rs/cir/Nabavke/Obavestenje%20o%20zakljucenom%20ugovoru%20CJN%2008-14.pdf",
          "pages": [
            1,
            2
          ]
        }
      ]
    },
    {
      "taskId": "tamnava-remedy-primary",
      "sourceId": "source-f457e731c389284266aa",
      "sourceUrl": "https://www.ujn.gov.rs/wp-content/uploads/2018/11/img-Y21121408.pdf",
      "status": "report-only",
      "prompt": "Pribaviti i proveriti primarnu odluku4-00-2125/2014 od20.8.2014.",
      "why": "Odbijanje zahteva preneto je u izveštaju nadzornika; izvorna odluka nije pregledana u ovom paketu.",
      "locator": {
        "page": 13
      },
      "whatWouldResolve": "Izvorni akt sa podudarnim brojem, datumom i nabavkom; obim odluke preneti bez širenja na krivičnu odgovornost.",
      "automaticGraphFacts": 0
    },
    {
      "taskId": "eps-it-annulment-primary",
      "sourceId": "source-0bd958079543ca341b70",
      "sourceUrl": "https://www.ujn.gov.rs/wp-content/uploads/2018/11/img-807123404.pdf",
      "status": "report-only",
      "prompt": "Proveriti izvornu odluku4-00-811/2015 o poništenju postupka.",
      "why": "CRTA izveštaj prenosi poništenje16.6.2015; primarna odluka nije ovde nezavisno proverena.",
      "locator": {
        "page": 12
      },
      "whatWouldResolve": "Primarna odluka vezana za76/14/DIKT i njen tačan procesni obim.",
      "automaticGraphFacts": 0
    },
    {
      "taskId": "koridor-contract-execution",
      "sourceId": "source-57792e9bf19c88404e7a",
      "sourceUrl": "https://www.ujn.gov.rs/wp-content/uploads/2018/11/Izvestaj-gradjanskog-nadzornika.pdf",
      "status": "execution-unverified",
      "prompt": "Proveriti izvršenje i plaćanja konkretnog ugovora Srpska Kuća–Levosoje.",
      "why": "Pregledani izveštaj potvrđuje ugovaranje i iznos, ne konačni obračun ili izvršenje.",
      "locator": {
        "page": 14
      },
      "whatWouldResolve": "Ugovor i aneksi, potvrde izvršenja i konačni obračun za isti lot; ne pripisivati drugim deonicama.",
      "automaticGraphFacts": 0
    },
    {
      "taskId": "eps-transport-response",
      "sourceId": "source-dbd33bb92a26c59af89a",
      "sourceUrl": "https://www.ujn.gov.rs/wp-content/uploads/2018/11/ponudjaci-srbije-kragujevac.pdf",
      "status": "response-present",
      "prompt": "Sačuvati odgovor naručioca uz tumačenje izveštaja.",
      "why": "Nadzornik navodi odgovor1.8.2016 i korekciju izveštaja; ovo nije slučaj bez odgovora.",
      "locator": {
        "page": 24
      },
      "whatWouldResolve": "Odgovor je već zabeležen u pregledanom izveštaju. Eventualno pribavljanje originala dopunjuje kontekst, ne menja status u bez odgovora.",
      "automaticGraphFacts": 0
    },
    {
      "taskId": "eps-tamnava-measured-payment",
      "sourceId": "source-6160ebe277718056ee49",
      "sourceUrl": "https://www.eps.rs/cir/Nabavke/TD%20CJN%2008-14%20Dewatering.pdf",
      "status": "execution-unverified",
      "prompt": "Uporediti uslove tendera sa prihvaćenom ponudom, ugovorom i overenim obračunima stvarno izvršenog ispumpavanja.",
      "why": "Tender predviđa avans do 750.000 EUR uz garanciju i njegovo vraćanje kroz fakture; procenjena ukupna količina ne utvrđuje obim rada spoljnog izvođača.",
      "locator": {
        "page": 7
      },
      "whatWouldResolve": "Dokumenti sa potvrđenim identitetom 08/14/DUKN: potpisan ugovor i ponuda, eventualna avansna garancija i potvrda plaćanja, overene količine, fakture i obračun energije/PDV-a. Ne sabirati avans ponovo u ukupne fakture bez obračuna njegovog povraćaja.",
      "automaticGraphFacts": 0
    }
  ],
  "reviewedAt": "2026-11-11",
  "scope": "Unverified in this review package does not mean documents do not exist. Source-specific tasks only, no inferred case or actor connections."
};
