/* Питај Досије: the last gate. Every finished answer passes here once, whatever reading wrote it.
   It asks one thing: does what the reader sees first really answer what was asked? It compares the asked kinds (who, when, how much,
   how many, why, where), the subject, every other word of the question and the time with the shown text.
     full     → shown as it is;
     partial  → „Нисам сигуран да је ово оно што питаш.", how the question was read, the part that was not found, the nearest dated sentence;
     poor     → no answer, only which cases the site has about the subject, by title and date.
   Before that, four rules about time: what is true now comes from the newest dated point, a person sought by warrant is never shown as
   detained, a reported change of owner wins over an older register, and of a count that grew the newest comes first.
   Nothing here writes a claim of its own: every sentence is a line of the record with its date. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DOSIJE_PITAJ_SIGURNOST = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const OPEN = 'Нисам сигуран да је ово оно што питаш.';
  const NOW = /\b(sad|sada|trenutno|danas|i dalje|jos uvek|jos|vise|ovog trenutka)\b/;
  /* Words that ask, fill or say how the reader feels. They are read elsewhere or say nothing about the subject. */
  const LIGHT = /^(strane|ima\w*|kost[ai]\w*|vredi|vredn\w*|predmet\w*|koj\w*|optuzb\w*|istorij\w*|hronologij\w*|januar\w*|februar\w*|mart\w{0,2}|april\w*|maj\w{0,2}|jun\w{0,2}|jul\w{0,2}|avgust\w*|septemb\w*|oktob\w*|novemb\w*|decemb\w*|juce|danas|sutra|prosl\w*|ovogodis\w*|lane|nedelj\w*|desavanj\w*|desaval\w*|dogadjaj\w*|slucaj\w*|vest\w{0,2}|koju|koji\w*|kakvih|kakvu|cekanj\w*|dosta|bez|protiv|zbog|hoc\w*|fal[ie]\w*|stig\w*|dokle|stanj\w*|status\w*|faz[aeiu]|ishod\w*|epilog\w*|zavrs\w*|okonc\w*|zbiva\w*|dogadja\w*|deser?i\w*|desi\w*|dogodi\w*|dos(ao|la|lo|li)|bude|bude\w*|biti|jeste|nije|nisu|nis[at]\w*|mis?li\w*|kratko|ukratko|detaljno|ispricaj\w*|pricaj\w*|napis\w*|navedi|nabroj\w*|pokaz\w*|prikaz\w*|daj|kaz[iu]\w*|reci|recite|interesuj\w*|zanima\w*|molim|hvala|pozdrav|ljud\w*|coek|bree?|majke|boga|stvar\w*|prich\w*|pric\w*|situacij\w*|pitanj\w*|odgovor|tacno|konkretno|ukupno|zaista|zbilja|onaj|kakav|kakva|kakvo|kakve|kakvi|takodje|opet|inace|posle|nakon|pre|tokom|vreme|vremena|trenutno|sadasnj\w*|aktuel\w*|nov[iaeou]\w{0,2}|najnovij\w*|poslednj\w*|zadnj\w*|dobi\w*|dobij\w*|dalo|dao|dala|dali|dato|data|platil\w*|glavn\w*|velik\w*|neka|nekog\w*|bilo|budes|tih|ovih|one|ove|iko|niko|nista|svima|dalje|ikad\w*|nikad\w*|jedn\w*|dva|dve|tri|broj\w*|kol(ik|k)\w*|iznos\w*|sum[aeu]|cen[aeu]|evr\w*|dinar\w*|milion\w*|vezan\w*|povezan\w*|uradi\w*|uve[lod]\w*|podig\w*|podne[lost]\w*|stavi\w*|utvrdi\w*|zakljuci\w*|postoj\w*|pojavlj\w*|spominj\w*|pominj\w*|kog\w*|kome|covjek\w*|dje|gdje|sto|zato|eto|onog\w*|tog|ovog|nek\w{0,2}|svak\w*|cel\w*|celu|srbij\w*|srps\w*|drzav\w*|nas\w{0,2}|gospod\w*|pare?|lov[aeu]|taj|oni\w*|ovom|tom|kad\w*|otkad|dokad|dug\w*|traj\w*|mesec\w*|sajt\w*|dosij\w*|zapis\w*|podac\w*|podat\w*|informacij\w*)$/;
  const MONEY = /\d[\d.,]*\s*(миллион|милион|милијард|хиљад|динар|евр|долар|€|\$|РСД)|(милион|милијард)\S*\s+(динар|евр|долар)/i;
  /* What a thing cost: the sum must stand beside a word of price or contract, not beside a compensation, a fine or a loan. */
  const PRICED = /вредн|вредан|цен[аеиуо]|процен|кошта|понуд|укупн|купо|купи|плати|плаћ|прода|уговор|улага|инвестиц|износ|трош|издвој/i, UNPRICED = /разлик|накнад|отштет|обавезан|казн|кредит|зај[ам]|задуж|штет/i;
  const priced = (t) => [...t.matchAll(new RegExp(MONEY.source, 'gi'))].some((m) => { const v = t.slice(Math.max(0, m.index - 90), m.index + 60); return PRICED.test(v) && !UNPRICED.test(v); });
  const COUNT = /\d|(^|\s)(један|једн[аоу]|дв[ае]|двоје|двојиц\S|три|троје|тројиц\S|четири|четворо|четвориц\S|пет|петоро|петориц\S|шест\S*|седам\S*|осам\S*|девет\S*|десет\S*|једанаест|дванаест|двадесет\S*|нико|ниједан|ниједна)(?=[\s,.;)]|$)/i;
  const WHY = /због|јер(?=\s)|услед|сумњ|терет|образлож|објашњењ|разлог|зато|након што|пошто|није доказан|недостат\S* доказ|узрок|за (тешк|зло|изаз|учешћ|прев|трг|несав|при|давањ|непред)|на основу|основ\S* сумњ/i;
  /* A reason belongs to the act only when the word that gives it stands near the act. */
  const CAUSE = /^(zbog|jer|usled|zato|posto|dokazan\w*|nedostat\w*|obrazloz\w*|obrazlozen\w*|osnov|osnovu|razlog\w*|sumnj\w*|terete?|tereti)$/;
  const PEOPLE = [      // counts of people that grow while the news comes in
    {ask: /^(mrtv\w*|pogin\w*|strada\w*|nastrada\w*|zrt\w*|preminu\w*|ubijen\w*|umrl\w*|usmrc\w*)$/, told: /погинул|мртв|жртав|жртве|преминул|усмр/i, name: 'Број погинулих'},
    {ask: /^(povred\w*|povredj\w*|ranjen\w*)$/, told: /повређен|рањен/i, name: 'Број повређених'},
    {ask: /^(uhaps\w*|uapsen\w*|hapsen\w*|priveden\w*)$/, told: /ухапшен|приведен/i, name: 'Број ухапшених'},
  ];
  const WARRANT = /потерниц|ниј\S (се )?(\S+ ){0,6}јави|у бекству|у бегству|недоступ|побег/i, TAKEN = /ухапшен|приведен|лишен\S* слободе|предао се|предала се|изручен|спроведен/i;
  const LIBERTY = /\b(pritvor|poternic|uhaps|priveden|slobod[aeiu]\b|zatvor|uslovn\w* otpust|ni[js]\w (se )?(\w+ ){0,5}javi|javljanj|bekst|izruc|pomilov)/, DECIDED = /\b(osudi|osudj|presud|otpust|oslobodi|oslobodj)/;
  const OWNED = /(удео|удел|власни|контрол)/i, CHANGED = /прешао|прешла|прешло|продат|продао|продала|купи[ол]|преузе|стек[ао]|стекла|пренет|пренео/i, PLANNED = /одобри|предлож|намер|нацрт|преговар|најави|понуд/i;
  /* An everyday verb of the question and the words with which a record tells the same thing (without diacritics). */
  const SAID = [
    [/^(uhaps\w*|pohaps\w*|uap[sš]\w*|hapsen\w*|hapse|hapsi\w*|priveden\w*|priveli|pokupi\w*|strpa\w*|uhvat\w*|uhvacen\w*|zatvor(u|a|om|sk\w*)?|pritvor\w*|robij\w*|iza|resetak\w*|cuza|lezi|sedi|boravi|zavrsi\w*)$/, /\b(uhaps|hapsenj|pritv|priveden|zadrz|slobod|zatvor|poternic)/],
    [/^(poce[lt]\w*|poc[ei]\w*|krenu\w*|krece\w*|pocetak|pocetku|zapoce\w*)$/, /\b(poce|zapoce|krenu|zakaz|rocist|otpoc|pocetak|procen)/],
    [/^(izas\w*|izis\w*|pust[ie]\w*|slobod\w*|napolju)$/, /\b(slobod|pusten|otpust|pomilov|ukinut)/],
    [/^(poskup\w*|preplat\w*|skup\w{0,3}|probi\w*|narasl\w*|rasl\w*)$/, /\b(rast|poras|poskup|skuplj|visa|vise|iznad|procen|milion|milijard)/],
    [/^(grad[iej]\w*|izgrad\w*|izvod\w*|naprav\w*|prav[iel]\w*)$/, /\b(grad|izgrad|izvodj|radov|ugovor|ponudj)/],
    [/^(odgovar\w*|kriv\w*|nevin\w*|odgovor[na]\w*|procesuir\w*|osu[dj]\w*|osud\w*|kazn\w*|kaznj\w*|presu\w*|globa\w*|robij\w*)$/, /\b(osu[dj]|osud|optuz|kriv|krivic|presu|okriv|sumnj|osumnj|odgovorn|postup|kazn|oslob|obustav)/],
    [/^(optuz\w*|tuzen\w*|tereti\w*|osumnj\w*|prijav\w*|protiv|tuzi\w*)$/, /\b(optuz|sumnj|osumnj|teret|okriv|prijav|tuzi|tuzb|osu[dj]|pritv|postup)/],
    [/^(pozajm\w*|zaduz\w*|zaj[am]\w*|kredit\w*|duzn\w*|dugu\w*)$/, /\b(kredit|zajam|zajm|zaduz|pozajm|dug)/],
    [/^rudni[kc]\w*$/, /\b(rudn|rudar|rtb|bakar|bakr|rio tint|jadar)/],
    [/^(odbi\w*|odbac\w*)$/, /\b(odbi|odbac|nije usvoj)/],
    [/^prizna\w*$/, /\b(prizna|sporazum)/],
    [/^(ubi[lo]\w*|ubij\w*|ubic\w*|pobi\w*|usmrt\w*|pregazi\w*)$/, /\b(ubi|ubist|usmrt|smrt|izvrsi|pogin|strada)/],
    [/^(rek[lao]\w*|kaz[aeu]\w*|izjavi\w*|tvrd\w*|odgovori\w*|porica\w*|demant\w*|brani|branio)$/, /\b(reka|rekl|izjav|utvrdi|osudi|presud|odluci|nave[ol]|poric|negira|tvrd|odbac|demant|porec|brani|ocen)/],
    [/^(kup\w*|proda\w*|uze[lo]\w*|uzima\w*|preuze\w*|prima\w*|primi\w*|dobavlja\w*|naba[vc]\w*|naruc\w*)$/, /\b(kup|proda|ugovor|sticanj|stek|preuz|ponud|uze|dobi|primi|isplat|osteti|ostecen|naba|naruc|potpis|izdvoj)/],
    [/^(posao|posl[aou]\w*)$/, /\b(posa?l?o|poslov|ugovor|nabav|tender|izabran)/],
    [/^(uki[nd]\w*|skin\w*|oduz\w*|zatvori\w*|izgubi\w*|ponist\w*|skinu\w*|obori\w*)$/, /\b(ukinu|ukid|oduz|ponist|prest)/],
    [/^(smen\w*|smenj\w*|razres\w*|otpust\w*|otkaz\w*|otis\w*|oterа\w*|ostavk\w*|odstup\w*)$/, /\b(smen|razres|ostavk|odstup|prestan|prestal|otpust|otkaz|do \d)/],
    [/^(vrac\w*|vrat\w*)$/, /\b(vrac|vrat|povra)/],
    [/^(done(t|ta|to|te|ti|la|li|lo|o|se|su)|usvoj\w*|izglasa\w*)$/, /\b(donet|done[lo]|usvoj|izglasa)/],
    [/^(istrag\w*|istraz\w*)$/, /\b(istra|postup|tuzil)/],
    [/^(kontrol\w*|drzi)$/, /\b(kontrol|vlasni|udel|udeo)/],
    [/^(vodi|vode|vodio|vodila|sprovodi\w*)$/, /\b(vodi|postupa|nadlez|sprovod|predsedav|na celu)/],
    [/^(pad\w*|pal[aeio]|pao)$/, /\b(ponist|obustav|propa|pad|pal[aeio]\b|pao\b|srus|urus|obrus)/],
    [/^(srus\w*|obrus\w*|urus\w*|rusen\w*)$/, /\b(pad\b|pada\b|pal[aeio]\b|pao\b|srus|urus|obrus|rusen)/],
    [/^(gotov\w*|zavrs\w*|otvor\w*|stig\w*|radi)$/, /\b(zavrs|otvor|gotov|pusten|okonc|u toku|rad[eiu]?\b)/],
    [/^(sankc\w*|crn[aeu]|list[aeu]|listi)$/, /\b(sankc|ofac|specijaln\w* oznac)/],
    [/^(srus\w*|rusi\w*|rusenj\w*)$/, /\b(srus|rusen|rusi)/],
    [/^(lazn\w*|plagij\w*|prepis\w*)$/, /\b(plagij|ponist|disert|prepis|lazn)/],
    [/^(mit\w*|korup\w*|podmi\w*)$/, /\b(mit|korup|podmi|trgovin)/],
    [/^(naredi\w*|nalozi\w*|organizova\w*|stoji|smisli\w*)$/, /\b(naredi|naloz|nalog|organiz)/],
  ];
  const VERB1 = /(ao|io|eo|uo|ilo|elo|alo|ulo|ila|ili|eno|ano|ju)$|^(put\w{0,2}|ljud\w*|dobi\w*|je|traj\w*)$/;
  const NUM = new Map(Object.entries({један: 1, једна: 1, једно: 1, два: 2, две: 2, двоје: 2, три: 3, троје: 3, четири: 4, четворо: 4, пет: 5, петоро: 5, шест: 6, шесторо: 6, седам: 7, осам: 8, девет: 9, десет: 10}));

  return (x, near) => {
    const {words, sameWord, showDate, lo, hi, quoted} = x;
    const trim = (v) => String(v || '').replace(/[.\s]+$/, ''), day = (d) => showDate(d).replace(/\.$/, '');
    const told = (l) => l.sum ? `${trim(l.text)}. (Из описа предмета, проверен ${day(l.date)}.)` : `${l.date ? `${day(l.date)}: ` : ''}${trim(l.text)}.`;
    const today = () => +x.plainDay(x.D().edition);
    const past = (l) => l.ev && !l.ev[3] && lo(l.date) <= today();
    const caseOf = (id) => x.caseList().find((c) => c.id === id);
    const nameOf = (id) => x.entities().find((e) => e.id === id);
    const newest = (list) => list.slice().sort((a, b) => hi(b.date) - hi(a.date) || lo(b.date) - lo(a.date));
    const has = (a, l) => `${a.lead || a.sentence}`.includes(trim(l.text).slice(0, 70));
    const front = (a) => a.lead || a.sentence || '';
    /* the state of a case and the date of its check are no answer to „кад" or „колико" */
    const bare = (text) => text.replace(/\(стање на дан[^)]*\)/g, ' ').replace(/Стање (у предмету|предмета|на дан)[\s\S]*$/, ' ').replace(/„[^"“”]{12,}["“”]/g, ' ');

    /* „zatvorena banka" is not „pritvorena": the general table of meanings puts them together, so this word counts only as itself */
    const hold = (u, set) => (/^zatvoren/.test(u.w) ? ([...set].some((w) => w.length > 5 && sameWord(u.w, w)) ? 1 : 0)
      // a place is only itself: „Костолац" is not covered by another loan of the same kind
      : u.w.length > 2 && x.isPlace(u.w) && !x.isName(u.w) ? ([...set].some((w) => sameWord(u.w, w) || w.length > 4 && w.startsWith(u.w.slice(0, Math.max(5, u.w.length - 2)))) ? 1 : 0)
      : near.hold(u.m, set));
    /* ---------- what was asked ---------- */
    function asked(I, question) {
      const R = near.read(I, question), text = R.text, kinds = [], fold = R.raw;
      const add = (k, ok) => { if (ok) kinds.push(k); };
      const money = R.want.sum || /\bkol\w*k\w* (je |su )(\w+ ){1,3}(da[ol]\w?|plati\w*|ulozi\w*|potrosi\w*|pozajmi\w*)\b/.test(text) || /\b(kol\w*k\w*|koja|kolika)\b/.test(text) && /\b(par[aeu]|novca|novac|evra|dinara|milion\w*|kost\w*|kosta|plati\w*|plac\w*|cen[aeu]|iznos\w*|vred\w*|stet[aeu]|kredit\w*|zajam|zajm\w*|duguj\w*|dug|ponudi\w*|ulozi\w*|potros\w*)\b/.test(text);
      add('колико новца', money || fold.includes('posto'));
      const people = /\b(kol\w*k\w*|broj)\b/.test(text) && PEOPLE.find((p) => fold.some((w) => p.ask.test(w)));
      add('колико', !money && !/\bkol\w*k\w* (je |su |godina |meseci |zatvora )*(dobi\w*|osudjen[aio]?|kaznjen[aio]?|robij\w*)\b|\bkol\w* (je |mu |joj )*kazn\w*/.test(text) && /\b(koliko|kolko|kolika|koliki|kolike|broj)\b/.test(text));
      add('кад', /\b(kad|kada|otkad|od kad|kog datuma|koje godine|kog dana)\b/.test(text) && !/\b(ko je (bio|bila)) .*\bkad\b/.test(text));
      add('ко је власник', /\b(ciji|cija|cije) (je|su)\b|\bvlasni\w*\b|\bgazd\w*\b|\b(ko|koga) drzi\b/.test(text) && /\b(ko|ciji|cija|cije|koga|kome|cijem)\b/.test(text) && !/\b(uhaps|osudj|optuz|pritv|sumnj)/.test(text));
      add('ко је добио спор', /\bko je (\w+ )?(dobi\w*|izgubi\w*|pobedi\w*) (spor\w*|parnic\w*|na sudu|sudjenj\w*|tuzb\w*)/.test(text));
      add('за шта', /\bza sta (je|su|ga|ih|se|sumnj\w*|teret\w*|optuz\w*|osudj\w*)\b|\b(sta|sto) (mu|joj|im) (se )?stavlja\w* na teret/.test(text));
      add('колика казна', !money && /\bkol\w*k\w* (je |su |godina |meseci |zatvora )*(dobi\w*|osudjen[aio]?|kaznjen[aio]?|robij\w*)\b|\bkol\w* (je |mu |joj )*kazn\w*/.test(text) && !/\b(par[aeu]|glas\w*|puta|ljudi|tender\w*)\b/.test(text));
      add('зашто', /\b(zasto|zbog cega|cega radi|koji je razlog|zbog koga)\b/.test(text));
      add('ко', /(^|\b(i|a) )(ko|koga|kog|kome|kom|kim|s kim|sa kim|od koga|ciji|cija|cije) (je|su|se|bi|to|sve|ga|ih|drzi|vodi|ima|gradi|pravi|placa|finansira|brani|zastupa|sudi|stoji|jos)\b/.test(text) || /^(a )?(ciji|cija|cije|kome|koga|ko)\b/.test(text));
      add('где', /(^|\b(i|a) )(gde|dje|gdje)\b/.test(text));
      const price = (/\b(kosta\w*|kostal\w*|kosto|cen[aeu]|vredi|vredn\w*)\b/.test(text) || fold.includes('posto')) && !/\b(kredit\w*|zaj\w*|kazn\w*|stet\w*|zakup\w*)\b/.test(text);
      const actor = /\bkol\w*k\w* (je |su )\w+ (dobi\w*|uze\w*|trazi\w*|ima\w*)\b/.test(text), after = fold.slice(fold.findIndex((w) => /^(kol\w*k\w*|broj)$/.test(w)) + 1).filter((w) => !/^(je|su|smo|ste|nam|vam|ima|imaju|bilo|sad|sada|ukupno|jos|vec)$/.test(w))[0], noun = kinds.includes('колико') && !actor && after && !VERB1.test(after) && !SAID.some(([re]) => re.test(after)) && R.t.find((u) => u.w === after && u.known && !u.name) || null;
      // „кад је смењена влада": the line must be about that body, not about one of its members who resigned
      const post = ((/\b(smen\w*|ostavk\w*|razres\w*|pala|pao|palo|pada) (\w+ )?(vlad[aeu]|skupstin[aeu]|direktor|upravnik)\b/.exec(text) || [])[3] || '').slice(0, 4), out = 'ostavk|smen|razres|pal|pad';
      const fell = (t) => new RegExp(`\\b(${out})\\w* (\\w+ ){0,3}${post}|\\b${post}\\w* (\\w+ ){0,3}(${out})`).test(words(t).join(' '));
      return {R, text, kinds, noun, price, post, fell, people, posto: fold.includes('posto'), now: NOW.test(text) || /^(a )?(gde|dje|gdje) (je|se)\b/.test(text) || /\bu (pritvoru|zatvoru)\b/.test(text), money: money || fold.includes('posto')};
    }

    /* ---------- time ---------- */
    /* Lines about one person: the surname stands in the line and no other first name stands before it. */
    function linesOf(I, e) {
      const own = x.casesOf(e), last = e.n[e.n.length - 1], first = e.n[0], fits = (w) => w === last || w.startsWith(last.slice(0, Math.max(4, last.length - 1))) && Math.abs(w.length - last.length) < 5;
      const alone = own.filter((c) => c.people.filter(([n]) => x.entities()[n].kind === 'p').length === 1 && words(c.title).some(fits));      // a case about one person: every line of it is about that person
      return I.lines.filter((l) => own.includes(l.f.c) && past(l) && (alone.includes(l.f.c) || l.w.some((w, i) => fits(w) && !(i && x.isName(l.w[i - 1]) && !sameWord(l.w[i - 1], first) && !fits(l.w[i - 1]) && I.V.has(l.w[i - 1]) && x.entities().some((v) => v !== e && v.n[v.n.length - 1] === last && sameWord(l.w[i - 1], v.n[0]))))));
    }
    function sought(I, e) {
      const own = linesOf(I, e), list = newest(own.filter((l) => WARRANT.test(l.text))), out = list[0]; if (!out || today() - lo(out.date) > 20000) return null;
      if (own.some((l) => lo(l.date) >= lo(list[list.length - 1].date) && !WARRANT.test(l.text) && (TAKEN.test(l.text) || DECIDED.test(l.w.join(' '))))) return null;
      return {out, why: list.find((l) => l.full !== out.full && /расписа|јави/.test(l.text)) || null};
    }
    function liberty(I, q, a) {
      const e = a.key && a.key.person && nameOf(a.key.person); if (!e || e.kind !== 'p' || !/^(krivica|najblize|funkcije-osobe|ko-je|predmet|predmeti-aktera)$/.test(a.type)) return a;
      const where = /^(a )?(gde|dje|gdje) (je|li je|su|se nalazi|se krije|boravi)\b/.test(q.text) && !/\b(optuz\w*|osudj\w*|osudi\w*|sud[ei]|rodjen\w*|radi\w*|zaposlen\w*|studira\w*|ziv[ie]\w*)\b/.test(q.text), jail = /\b(pritvor\w*|zatvor\w*|uhaps\w*|uhvacen\w*|robij\w*|slobod\w*)\b/.test(q.text), free = /\b(pust(en|il|is)\w*|puste|izas\w*|izis\w*|izlazi\w*|napolju)\b/.test(q.text), found = sought(I, e);
      if (found) {
        const {out, why} = found, line = `${e.name} се, по запису, тражи; запис не каже да је лишен слободе. ${told(out)}${why ? ` Пре тога: ${told(why)}` : ''} Одлука о притвору не значи да је неко у притвору.`, recs = [near.recordOf(out), ...(why ? [near.recordOf(why)] : [])];
        if (where || jail) return Object.assign(a, {type: 'krivica', status: 'odgovor', lead: line, sentence: `Сајт не утврђује кривицу; то чини само правноснажна пресуда. ${line}`, context: '', records: [...recs, ...a.records.filter((r) => !recs.some((v) => v.text === r.text))], timed: true, najblize: false});
        return a.type === 'krivica' && !/тражи;/.test(front(a)) ? Object.assign(a, {lead: `${front(a)} ${e.name} се, по запису, тражи; запис не каже да је лишен слободе.`}) : a;
      }
      if (!where && !free && !(jail && q.now)) return a;
      const l = newest(linesOf(I, e).filter((v) => LIBERTY.test(v.w.join(' '))))[0];
      if (!l) {
        if (!where || a.type === 'krivica' && a.status === 'odgovor') return a;
        const list = x.casesOf(e).filter((c) => !x.isVote(c)).slice(0, 3), lead = `Где је ${e.name} данас, нисам нашао у запису.${list.length ? ` Појављује се у: ${list.map(titled).join('; ')}.` : ''}`;
        return Object.assign(a, {lead, sentence: lead, safe: true});
      }
      const old1 = today() - lo(l.date) > 100;
      // an old line about custody must not read as the state of today
      if (has(a, l) && old1 && !/запис не каже|нисам нашао/.test(front(a))) return Object.assign(a, {lead: `Где је ${e.name} данас, запис не каже. Последње што о томе пише: ${front(a)}`, timed: true});
      if (has(a, l) || !free && /правноснажна осуда|осуда/.test(front(a)) && !/нисам нашао/.test(front(a))) return a;
      const rest = front(a).replace(/^[^.]*нисам нашао запис о притвору\. ?/, `${e.name}. `).replace(/^[^.]*нема ниједног уписаног мандата[^.]*\. ?/, ''), lead = `Најновије што запис каже: ${told(l)}${old1 ? ' Да ли је и данас тако, нисам нашао у запису.' : ''} ${rest}`;
      return Object.assign(a, {type: 'krivica', lead, sentence: lead, status: 'odgovor', records: [near.recordOf(l), ...a.records], timed: true});
    }
    /* A register says who the owner was on its day. A later report of a change goes first, with both dates. */
    function owners(I, q, a) {
      if (a.type !== 'vlasnistvo' || /^(izbor|odbijeno)$/.test(a.status)) return a;
      const what = q.R.t.filter((u) => u.known && !LIGHT.test(u.w) && !/^(vlasni\w*|gazd\w*|drz\w*|posed\w*|kupi\w*|proda\w*|televizij\w*|tv|novin\w*|portal\w*|firm\w*|kompanij\w*|banka|banke)$/.test(u.w)); if (!what.length) return a;
      const known = Math.max(0, ...[...front(a).matchAll(/(\d{1,2})\. (\d{1,2})\. (\d{4})/g)].map((m) => +m[3] * 10000 + +m[2] * 100 + +m[1]), ...[...front(a).matchAll(/\b(20\d\d)\b/g)].map((m) => +m[1] * 10000));
      const l = newest(I.lines.filter((v) => past(v) && lo(v.date) > known && OWNED.test(v.text) && CHANGED.test(v.text) && !(PLANNED.test(v.text) && !/прешао|прешла|преузе|стек/.test(v.text)) && what.every((u) => hold(u, v.set) >= 0.9 && hold(u, v.f.title) >= 0.75)))[0];
      if (!l || has(a, l)) return a;
      const lead = `${told(l)}${a.status === 'odgovor' ? ` Раније стање, по регистру: ${front(a)}` : ''}`;
      return Object.assign(a, {lead, sentence: lead, status: 'odgovor', records: [near.recordOf(l), ...a.records], total: (a.total || 0) + 1, timed: true});
    }
    const amount = (text, re) => { const t = text.replace(/(\d)\.(\d{3})/g, '$1$2').split(/\s+/); let top = 0; t.forEach((w, i) => { if (!re.test(w)) return; for (let k = Math.max(0, i - 5); k <= Math.min(t.length - 1, i + 3); k += 1) { const v = t[k].replace(/[.,;)]+$/, ''), n = /^\d{1,5}$/.test(v) && !(+v > 1900 && +v < 2100) && !/^(јануар|фебруар|март|април|мај|јун|јул|август|септембар|октобар|новембар|децембар)/.test(t[k + 1] || '') && !/^\d{1,2}\.$/.test(t[k]) ? +v : NUM.get(v.toLowerCase()) || 0; top = Math.max(top, n); } }); return top; };
    function counts(I, q, a) {
      if (!q.people || !/^(odgovor|pregled)$/.test(a.status) || !/^(krivica|predmet|dogadjaji|najblize|pregled|novac)$/.test(a.type)) return a;
      const c = caseOf(a.key && a.key.case); if (!c) return a;
      const year = (/\b(19|20)\d\d\b/.exec(q.text) || [])[0];
      let list = I.lines.filter((l) => l.f.c === c && past(l) && (!year || l.date.startsWith(year)) && q.people.told.test(l.text)).map((l) => ({l, n: amount(l.text, q.people.told)})).filter((v) => v.n).sort((v, u) => lo(v.l.date) - lo(u.l.date)); if (!list.length) return a;
      const end = +String(list[list.length - 1].l.date).slice(0, 4); list = list.filter((v) => end - +String(v.l.date).slice(0, 4) < 3);
      // the newest report of the whole; a later line about one of them is not the whole
      let top = list[0]; for (const v of list) if (v.n >= top.n) top = v;
      const l = top.l, old = front(a); if (old.startsWith(told(l).slice(0, 60))) return a;
      const rest = old.replace(new RegExp(`(Број погинулих, последњи запис: )?${told(l).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`), '').replace(/ {2,}/g, ' ').trim(), first = list.find((v) => rest.includes(trim(v.l.text)) && v.n < top.n);
      const lead = `${q.people.name}, последњи запис: ${told(l)} ${first ? `Ранији записи имају мањи број. ` : ''}${/кад/.test(q.kinds.join()) || a.type === 'krivica' ? rest : ''}`.trim();
      return Object.assign(a, {lead, sentence: a.type === 'krivica' ? a.sentence.replace(old, lead) : lead, records: [near.recordOf(l), ...a.records.filter((r) => r.text !== l.text)], counted: true, najblize: false, status: 'odgovor', type: a.type === 'najblize' ? 'dogadjaji' : a.type, note: a.type === 'najblize' ? '' : a.note});
    }

    /* ---------- how much of the question the shown text covers ---------- */
    const titled = (c) => `„${c.title}"${c.asOf ? ` (стање на дан ${showDate(c.asOf)})` : ''}`;
    const DATES = /\d{1,2}\. (\d{1,2}\. ?|(јануар|фебруар|март|април|мај|јун|јул|август|септембр|октобр|новембр|децембр)\S* ?)(\d{4}\.?)?|\b(19|20)\d\d\b/gi;
    const KIND = {
      'ко је власник': (t) => OWNED.test(t) || /купи[ол]|продат|оснивач|преузе|стек[ао]/i.test(t), 'ко је добио спор': (t) => /у корист|утврди[ол]\S* (је )?повред|усвоји|одбије?н|одби[ол]|пресуди[ол]|добио спор|изгуби/i.test(t), 'за шта': (t) => /(^|\s)о?сумњ\S* (се |је |су )?(да|на|за|због) (?!\d)|оптуж\S* [^.]{0,220}(због|за (злоупотреб|фалсифик|давањ|трговин|непријав|тешк|изазив))|због сумње|терет(и|е|ио|или|ила|ило)(\s|$)|према оптуж|оптужен\S* (је |су )?(да|за|због)|осуђен\S* (је |су )?(да|за|због)|сумња која/i.test(t),
      'колика казна': (t) => /(годин|месец)\S* (\S+ ){0,2}(затвор|казн|кућн|робиј)|казн\S* (од|затвора|на)|(на|од) \S+ (годин|месец)|\d[\d.]* (динар|евр)|новчано каз|нема уписан|\d+ (годин|месец)/i.test(t),
      'колико новца': (t) => MONEY.test(t), 'колико': (t) => COUNT.test(t.replace(DATES, ' ')) || MONEY.test(t), 'кад': (t) => /(19|20)\d\d|\d{1,2}\. \d{1,2}\./.test(t), 'зашто': (t) => WHY.test(t),
      'ко': (t, R) => near.fresh(R, t) || /(^|[\s(])(Влада|Министарство|министарство|Комисија|комисија|Агенција|полиција|градск\S+ управа|компаниј[аеу]|фирм[аеу]|суд је|Сенат|тужилаштво је|тужилаштво за)(?=\s)|именован|непознат|није утврђен|нису утврђен|нису откривен|извршиоц|нисам нашао|није уписан|осумњичени|државни службениц/i.test(t), 'где': (t) => /притвор|затвор|слобод|тражи|запис не каже|нисам нашао|(^|\s)(у|на|код|из)\s\p{Lu}/u.test(t),
    };
    const ADMIT = /нисам нашао|нису именован|(узрок|извршилац|налогодав|идентитет)[^.;]{0,60}(није|нису) утврђен|нису откривен|није наведен|нису издвојен|запис не каже|не потврђује/i, HOLLOW = /^(Одговор на то питање|То место|Име које тражите|Тај број|Тај датум|Разлог) нисам нашао|У запису о предмету [^.]* нисам нашао износ/;
    const VERB = /(ao|io|eo|uo|ila|ela|ala|ula|ili|eli|ali|uli|ilo|elo|alo|ulo|en|ena|eni|eno|an|ana|ani|ano|ti|ju)$/;
    const YESNO = /(^|\b(i|a) )(jel|jeli|je li|je l|da li|dal|dali|jesu li|jesul|ima li|zar|sme li|moze li)\b/;
    /* „колико министара": the number must stand beside the word that is counted, and a date is no number of anything */
    const counted = (whole, noun) => whole.replace(DATES, ' ').split(/[.;!?]?[“"”]?[.;!?]\s+(?=[„\p{Lu}])/u).some((text) => { const w = words(text.replace(/(\d)\.(\d{3})/g, '$1$2')), num = w.map((v, i) => (/^\d+$/.test(v) || /^(jedin\w*|jed[na]\w*|dv[ae]\w*|tri|troj\w*|cetir\w*|cetvor\w*|pet|petor\w*|sest\w*|sedam\w*|osam\w*|devet\w*|deset\w*|dvadeset\w*|stotin\w*|hiljad\w*|milion\w*|nijed\w*|nik\w{0,2})$/.test(v) ? i : -1)).filter((i) => i >= 0); return w.some((v, i) => (sameWord(noun.w, v) || (noun.m.get(v) || 0) >= 0.7) && num.some((k) => i - k < 5 && k - i < 4)); });
    function measure(I, q, a) {
      const lead = front(a), set = new Set(words(`${lead} ${a.context || ''}`)), flat = [...words(`${lead} ${a.context || ''}`)].join(' '), c = caseOf(a.key && a.key.case), f = c && I.files.find((v) => v.c === c), e = a.key && a.key.person && nameOf(a.key.person);
      const named = [...(e ? [e] : []), ...(c ? c.people.map(([n]) => x.entities()[n]).filter((v) => v !== e && v.n.length && [...set].some((w) => w.length > 2 && sameWord(v.n[v.n.length - 1], w))) : [])];
      const about = new Set([...(f ? f.title : []), ...(c ? words(c.subtitle) : []), ...named.flatMap((v) => [...v.n, ...v.aliases.flat()])]), stem = named.map((v) => v.n[v.n.length - 1]).filter((w) => w.length > 4);
      const how = `${(a.how || []).join(' ')} ${a.note || ''} ${(a.gaps || []).join(' ')} ${lead}`, readAs = /прочитан/i.test(how) ? new Set(words(how)) : null;
      const town = (w) => x.isPlace(w) && !x.isName(w) || w === 'nis' || w === 'nisa' || w === 'nisu' && /\b(u|iz|kod) nisu\b/.test(q.text);
      const list = q.R.t.filter((u) => (!LIGHT.test(u.w) || town(u.w)) && !/^\d+$/.test(u.w) && u.w.length > 2 && !NOW.test(u.w) && !(q.money && u.w === 'posto')).map((u) => {
        const said = SAID.filter(([re]) => re.test(u.w)), act0 = said.length > 0 || VERB.test(u.w) && !u.name, exact = about.has(u.w) || [...about].some((w) => w.length > 3 && sameWord(u.w, w)), at = q.R.raw.indexOf(u.w);
        let v = set.has(u.w) || [...set].some((w) => w.length > 3 && sameWord(u.w, w)) ? 1 : hold(u, set);
        // „управља" is not „управно": a verb that only looks alike must share most of its letters
        if (act0 && v > 0.7 && v < 0.9 && ![...set].some((w) => { let i = 0; while (i < w.length && w[i] === u.w[i]) i += 1; return i > 5 || i >= 0.7 * u.w.length; })) v = 0;
        if (v < 0.95 && (exact || hold(u, about) >= 0.75)) v = 0.95;
        if (v < 0.65 && said.some(([, re]) => re.test(flat)) || v < 0.65 && readAs && readAs.has(u.w) || v < 0.65 && stem.some((w) => u.w.startsWith(w.slice(0, Math.max(5, w.length - 2))))) v = 0.8;
        // „Јеличић Јутка": an unknown word beside the name of the person found is a nickname
        if (v < 0.65 && !u.known && !said.length && !VERB.test(u.w) && [q.R.raw[at - 1], q.R.raw[at + 1]].some((w) => w && w.length > 3 && named.some((e1) => e1.n.some((n) => sameWord(w, n))))) v = 0.8;
        // a word that is nowhere in the site's record is slang or a slip: it weighs less, but it stays open
        if (town(u.w) && u.w.length < 5 && !flat.includes(' nis')) v = 0;
        return {u, v, town: town(u.w), inCase: f ? Math.max(hold(u, f.all), hold(u, f.who)) >= 0.75 : false, weight: u.known ? u.idf : u.name ? 2.4 : 1, act: !exact && act0};
      });
      const total = list.reduce((n, r) => n + r.weight, 0), sum = list.reduce((n, r) => n + (r.v >= 0.65 ? 1 : r.inCase ? 0.8 : 0) * r.weight, 0), open = list.filter((r) => r.v < 0.65);
      const plainLead = c ? lead.split(c.title).join(' ') : lead, body = bare(plainLead), whole = (/зашто|колико|за шта/.test(q.kinds.join()) ? lead : plainLead).replace(/\(стање на дан[^)]*\)/g, ' '), kinds = q.kinds.filter((k) => !KIND[k](k === 'кад' ? body : k === 'ко' ? plainLead : whole, q.R));
      if (q.kinds.includes('колико') && !kinds.includes('колико') && q.noun && !counted(whole, q.noun)) kinds.push('колико');
      if (q.price && q.kinds.length === 1 && a.status === 'odgovor' && !kinds.includes('колико новца') && !priced(whole)) kinds.push('колико новца');
      return {list, cover: total ? sum / total : 1, open, kinds, c, e, f};
    }
    /* A dated sentence of the record that covers all that the shown one leaves open, and the nearest one when there is none. */
    function better(I, q, m) {
      const only = m.c ? [m.c] : m.e ? x.casesOf(m.e).filter((c) => !x.isVote(c)) : null, rows = near.rank(I, q.R, only && only.length ? only : null).filter((r) => past(r.l) || r.l.sum && r.l.date && !q.kinds.includes('кад')).slice(0, 60), content = m.list;
      const mine = new Set(m.e ? linesOf(I, m.e) : []);      // a reason about a person must stand in a sentence that names that person
      const near1 = (l) => { const acts = content.filter((v) => v.act), at = l.w.map((w, i) => (CAUSE.test(w) ? i : -1)).filter((i) => i >= 0); return at.length > 0 && !/(^|\s)(не|није|нису)\s(\S+\s){0,4}(због|јер)(\s|$)/.test(l.text) && (!acts.length || acts.some((v) => l.w.some((w, i) => (!/^zatvoren/.test(v.u.w) && (v.u.m.get(w) || 0) >= 0.7 || sameWord(v.u.w, w)) && at.some((k) => k - i < 16 && i - k < 9)))); };
      const fit = (r) => {
        const own = (v) => hold(v.u, r.l.set) >= (v.act ? 0.65 : 0.75) || SAID.some(([re, to]) => re.test(v.u.w) && to.test(r.l.w.join(' '))), around = (v) => hold(v.u, r.l.whole) >= 0.75 || hold(v.u, r.l.f.title) >= 0.75 || hold(v.u, r.l.f.who) >= 0.9 || v.v === 0.95;
        const who = !q.kinds.includes('ко') || content.some((v) => v.act && own(v)) && !/(^|\s)(није|нису|негира\S*|одбаци\S*)(\s|$)/.test(r.l.text);
        return {l: r.l, left: (q.post && !q.fell(r.l.text) ? 1 : 0) + (m.e && q.kinds.some((k) => /^(за шта|зашто)$/.test(k)) && !mine.has(r.l) ? 1 : 0) + content.filter((v) => !own(v) && !(around(v) && !v.act)).length + (who ? 0 : 1), kinds: q.kinds.filter((k) => !(k === 'кад' ? r.l.date.length > 5 : k === 'зашто' ? near1(r.l) : KIND[k](r.l.text, q.R) && !(k === 'колико новца' && q.price && q.kinds.length === 1 && !priced(r.l.text)) && !(k === 'колико' && q.noun && !counted(r.l.text, q.noun)) && !(k === 'ко' && q.R.raw.some((w) => ROLE.test(w)) && !ROLE_NAMED.test(r.l.text))))};
      };
      const all = rows.map(fit);
      return {full: all.find((v) => !v.left && !v.kinds.length && v.l.date), near: (all.filter((v) => past(v.l)).sort((v, w) => v.left + v.kinds.length - w.left - w.kinds.length)[0] || {}).l};
    }

    /* readings that already refuse a question with a word they did not use */
    const STRICT = /^(funkcija|funkcije-osobe|mediji|izbori|broj|veza|ko-je|predmeti-aktera|mesto|vlasnistvo)$/;
    const COMMON = /^(vlasni\w*|direktor\w*|predsedni\w*|minist\w*|put\w{0,2}|sud\w{0,2}|sudij\w*|opstin\w*|grad\w{0,2}|firm\w*|kompanij\w*|fabrik\w*|ugovor\w*|zakon\w*|clan\w*|radnik\w*)$/;
    const subject = (m) => (m.c ? `предмету „${m.c.title}"` : m.e ? `особи ${m.e.name}` : '');
    const rawOf = (question, asks) => String(question).split(/[\s,.?!;:„“”"()]+/).filter((w, i, l) => w && words(w).some((v) => asks.includes(v)) && l.indexOf(w) === i);
    const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} и ${list[list.length - 1]}` : list[0] || '');
    /* „Најближе што запис каже" is only near: to stand without a doubt the one sentence itself must hold every word that was asked,
       and for „ко" a name that is not the source of the news. */
    const ROLE = /^(sudij\w*|direktor\w*|predsedni\w*|minist\w*|upravni\w*|nacelni\w*|gradonacelni\w*|tuzila\w*|tuzioc\w*|advokat\w*|branilac|dekan\w*|rektor\w*|sef\w*|premijer\w*|vlasni\w*)$/, ROLE_NAMED = /(судиј|директор|председни|минист|управни|начелни|градоначелни|тужил|адвокат|бранилац|бранила|декан|ректор|шеф|премијер|власни)\S* (\S+ ){0,5}?\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+|\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+ (\S+ ){0,3}?(судиј|директор|председни|минист|управни|начелни|градоначелни|тужил|адвокат|бранилац|декан|ректор|шеф|премијер|власни)/u;
    function loose(q, m, a) {
      const text = front(a).replace(/^\d[^:]{3,24}: /, '').replace(/^(Према|По) [^,]{2,40}, /, '').replace(/(^|\s)\S+( \S+)? (је|су) (објавио|објавила|известио|известила|пренео|навео|навела)\S*/g, ' '), set = new Set(words(text)), flat = [...set].join(' '), out = [];
      const missing = m.list.filter((r) => !r.u.name && !(/^колико/.test(q.kinds[0] || '') && r.v === 0.95) && !(m.f && q.kinds[0] === 'ко' && !r.act && hold(r.u, m.f.title) >= 0.95) && !SAID.some(([re, to]) => re.test(r.u.w) && to.test(flat)) && ![...set].some((w) => w.length > 3 && sameWord(r.u.w, w)) && hold(r.u, set) < 0.65);
      if (missing.length && q.kinds.some((k) => /^(ко|кад|колико|колико новца)$/.test(k))) out.push(...q.kinds);
      if (!out.length && q.kinds.includes('ко')) { const role = q.R.raw.some((w) => ROLE.test(w)); if (role ? !ROLE_NAMED.test(text) : !near.fresh(q.R, text)) out.push('ко'); }
      return out;
    }
    async function gate(question, a) {
      if (!/^(odgovor|pregled|nema)$/.test(a.status) || a.uputstvo || /^(tisina|privatno|predugo|prazno|procena)$/.test(a.type) || a.key && (a.key.sides || a.key.case && x.isVote(caseOf(a.key.case) || {title: ''})) || /^Запис то не потврђује/.test(a.lead || a.sentence) || (a.links || []).some((l) => l.href === x.VOTING_PAGE.href)) return a;
      const I = await near.index(), q = asked(I, question); if (!q.R.t.length) return a;
      a = counts(I, q, owners(I, q, liberty(I, q, a)));
      const mark = (nivo, m) => Object.assign(a, {sigurnost: Object.assign({nivo}, m ? {pokriveno: Math.round(m.cover * 100) / 100, bez: m.open.map((r) => r.u.w), delovi: m.kinds} : {})});
      if (a.safe || a.timed || a.type === 'dogadjaji' && !(a.key && a.key.case) || STRICT.test(a.type) && !(a.type === 'mediji' && a.key && a.key.outlet) && !(/^(predmeti-aktera|ko-je)$/.test(a.type) && q.kinds.some((k) => k !== 'ко' && k !== 'где')) || a.status === 'nema' && a.type !== 'novac') return mark('puno');
      // money of a medium: its name must stand in the question
      if (a.type === 'mediji' && a.key && a.key.outlet && !words(String(a.key.outlet)).some((w) => w.length > 1 && q.R.raw.some((v) => v === w || w.length > 3 && sameWord(v, w) || w.length > 4 && v.startsWith(w.slice(0, 4))))) { const lead = 'Нисам нашао одговор на ово питање.'; return Object.assign(a, {type: 'nerazumljivo', status: 'odbijeno', lead, sentence: lead, context: '', note: '', records: [], total: 0, key: {}, sigurnost: {nivo: 'slabo'}}); }
      const m = measure(I, q, a), topic = !q.kinds.length && !YESNO.test(q.text) && !/^(a )?(sta|kako|koj\w*) (je|su|se|ce) (?!(bilo |novo |to |sad |se )*(sa|s|oko|u|na|desil\w*|dogodil\w*|desava\w*|zbiva\w*)\b)/.test(q.text);
      if (a.type === 'mediji') return mark('puno', m);
      if (a.najblize && !m.kinds.length) m.kinds = loose(q, m, a);
      if (q.post && a.type !== 'funkcija' && !q.fell(front(a))) return Object.assign(a, {status: 'pregled', lead: `Запис о томе за ${q.post === 'vlad' ? 'Владу' : 'ту функцију'} нисам нашао. Најближе што је забележено: ${front(a).replace(/^Одговор на то питање нисам нашао у запису\. ?/, '')}`, nisamSiguran: true}), mark('delimicno', m);
      const hollow = HOLLOW.test(front(a)), strictly = !topic && q.kinds.some((k) => /^(ко|зашто|кад|за шта)$/.test(k)), open = m.open.filter((r) => !(r.inCase && (topic || !r.act && !strictly)));
      const fits = (f) => m.list.reduce((n, v) => n + v.weight * Math.max(hold(v.u, f.title), 0.6 * hold(v.u, f.who), 0.5 * hold(v.u, f.all)), 0);
      // the words point to another case than the one shown
      const other = m.c && open.some((r) => r.u.known && r.u.df < 8 && !r.inCase && !r.act && !COMMON.test(r.u.w) && I.files.some((f) => f !== m.f && hold(r.u, f.title) >= 0.95 && fits(f) > fits(m.f)));
      // a name the record knows, but not in this case, is another matter
      const stranger = m.c && open.filter((r) => r.u.name && r.u.known && !r.inCase && !x.isPlace(r.u.w) && r.u.df < 8 && I.files.some((f) => f !== m.f && Math.max(hold(r.u, f.who), hold(r.u, f.title), hold(r.u, f.all)) >= 0.9)).map((r) => r.u) || [];
      // the day a paper reported something is not the day it happened
      if (q.kinds.includes('кад') && /^\d[^:]{3,24}: /.test(front(a)) && !/Датум је дан објаве/.test(front(a))) { const s1 = front(a).replace(/^[^:]*: /, '').split(/\. (?=\p{Lu})/u)[0]; if (/(известио|известила|објавио|објавила|пренео|пренела|навео|навела|писао|писала)\S* (\S+ ){0,2}да /.test(s1) && !new RegExp(DATES.source, 'i').test(s1)) a.lead = `${front(a)} Датум је дан објаве; дан самог догађаја нисам нашао у запису.`; }
      // the nearest sentence comes from a case that the question never points to: only everyday words („новац", „плате", „струја") met there by chance
      // but a sentence that itself holds every word that was asked, the year too, is no chance meeting, however common each word is alone
      const said = new Set(words(front(a))), said1 = [...said].join(' '), numbers = q.R.raw.filter((w) => /^\d{2,}$/.test(w)), together = m.list.length + numbers.length > 1 && numbers.every((w) => said.has(w)) && m.list.every((r) => [...said].some((w) => w.length > 3 && sameWord(r.u.w, w)) || hold(r.u, said) >= 0.8 || r.act && SAID.some(([re, to]) => re.test(r.u.w) && to.test(said1)));
      const adrift = a.type === 'najblize' && !together && m.list.length > 0 && (m.list.some((r) => r.v < 0.65 && r.town) || m.f && !topic && !m.list.some((r) => (r.u.known || r.v === 0.95) && (hold(r.u, m.f.title) >= 0.75 || hold(r.u, m.f.who) >= 0.9 || r.v === 0.95 || r.u.df < 8 && hold(r.u, said) >= 0.9)));
      if (!open.length && !m.kinds.length && !hollow && !adrift) return mark('puno', m);
      const found = better(I, q, m);
      if (!adrift && found.full && !has(a, found.full.l) && !(topic && !hollow)) {
        const l = found.full.l, old = front(a).replace(/^(Одговор на то питање|То место|Име које тражите|Тај број|Тај датум|Разлог) нисам нашао[^.]*\. ?/, '');
        const pair = YESNO.test(q.text) && old;      // „да ли" keeps the state of the case beside the sentence about the asked act
        Object.assign(a, {lead: pair ? `${told(l)} ${old}` : told(l), context: pair ? a.context : old, sentence: `${told(l)} ${old}`, records: [near.recordOf(l), ...a.records.filter((r) => r.text !== l.text)], total: Math.max(a.total || 0, 1), status: a.status === 'nema' ? 'odgovor' : a.status, note: 'Реченица из записа, пренета без измене; у њој стоји оно што се пита. Сајт не доноси закључак.', key: Object.assign({}, a.key, {case: l.f.c.id})});
        if (q.kinds.join() === 'зашто') { a.lead = `Разлог који запис наводи: ${a.lead}`; a.sentence = `Разлог који запис наводи: ${a.sentence}`; a.status = 'odgovor'; if (a.type === 'pregled') a.type = 'krivica'; }
        a.najblize = a.status === 'pregled'; return mark('puno', m);
      }
      // beside a bare name, a word that the case does not hold is another matter
      const alien = topic && m.f && m.list.length < 4 && m.list.filter((r) => r.v >= 0.65).every((r) => r.u.name && hold(r.u, m.f.who) >= 0.9) ? open.filter((r) => !r.act && !r.inCase && r.u.w.length > 3 && !x.everyday(r.u.w).some((w) => m.c && m.c.vocab.some((v) => sameWord(w, v)))) : [];
      if (topic && !other && m.cover >= 0.5 && !alien.length) return mark('puno', m);
      if (!open.length && ADMIT.test(front(a))) return mark('puno', m);
      const asks = open.map((r) => r.u.w), part = join([...m.kinds.map((k) => `„${k}"`), ...(asks.length ? [join(rawOf(question, asks).map((w) => `„${w}"`))] : [])]);
      const facts = m.list.filter((r) => !r.u.name), bare1 = !topic && facts.length > 0 && !facts.some((r) => r.v >= 0.65) && open.some((r) => !r.u.name) && !(m.c && m.f && facts.some((r) => r.inCase));
      const unowned = m.kinds.includes('ко је власник') && a.type === 'najblize';
      if (adrift || unowned || stranger.length || other || bare1 || m.cover < 0.5) {
        const by = (toks) => I.files.map((f) => ({f, n: toks.reduce((n, u) => n + (hold(u, f.title) >= 0.75 ? u.idf : 0), 0)})).filter((v) => v.n > 0).sort((v, w) => w.n - v.n).filter((v, k, l) => v.n >= l[0].n * 0.9).slice(0, 3).map((v) => v.f.c);
        const holders = stranger.length ? I.files.filter((f) => stranger.every((u) => Math.max(hold(u, f.who), hold(u, f.title), hold(u, f.all)) >= 0.9)).slice(0, 3).map((f) => f.c) : [], list = adrift ? [] : holders.length ? holders : unowned && !m.list.some((r) => r.u.name && hold(r.u, m.f.title) >= 0.9) ? [] : other ? by(open.filter((r) => r.u.known && !r.inCase && !r.act && !COMMON.test(r.u.w)).map((r) => r.u)) : m.c ? [m.c] : m.e ? x.casesOf(m.e).filter((c) => !x.isVote(c)).slice(0, 3) : by(m.list.filter((r) => !COMMON.test(r.u.w)).map((r) => r.u));
        const lead = `Нисам нашао одговор на ово питање.${list.length ? ` Сајт о томе има: ${join(list.map(titled))}.` : ''}`;
        Object.assign(a, {type: 'nerazumljivo', status: 'odbijeno', lead, sentence: lead, context: '', records: [], total: 0, facts: undefined, tables: undefined, blocks: undefined, najblize: false, note: '', how: [...a.how, `Речи које нисам повезао са записом: ${part}`], links: [...list.map((c) => ({text: `Предмет: ${c.title}`, href: x.caseHref(c.id)})), {text: 'Претрага целог сајта', href: a.links && a.links.length && /pretraga/.test(a.links[a.links.length - 1].href) ? a.links[a.links.length - 1].href : 'index.html#/pretraga'}], key: list.length === 1 ? {case: list[0].id} : {}, actions: list.length === 1 ? x.caseActions(list[0]) : []});
        return mark('slabo', m);
      }
      const old = front(a).replace(/ ?На део питања „[^.]*нисам нашао одговор у запису\./, '').replace(/^(Одговор на то питање|То место|Име које тражите|Тај број|Тај датум|Разлог) нисам нашао[^.]*\. ?/, ''), l = found.near && !has(a, found.near) ? found.near : null;
      const about = subject(m), head = `${OPEN} ${about ? `Питање сам прочитао као питање о ${about}. ` : ''}${part ? `Одговор на део ${part} нисам нашао у запису. ` : ''}`;
      Object.assign(a, {lead: `${head}Најближе што је забележено: ${l && (hollow || a.type === 'predmet') ? told(l) : old}`, context: l && (hollow || a.type === 'predmet') ? old : a.context, status: 'pregled', sentence: `${head}${a.sentence}`, records: l && (hollow || a.type === 'predmet') ? [near.recordOf(l), ...a.records] : a.records, nisamSiguran: true});
      return mark('delimicno', m);
    }
    return {gate, asked, OPEN, LIGHT, SAID, KIND};
  };
});
