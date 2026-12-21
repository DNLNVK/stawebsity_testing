## Centrální koncepce (povinné načtení)
Před každým vývojovým úkolem načti aktuální `docs/development/MASTER_PLAN.md` z `DNLNVK/stawebsity`, větev main: https://github.com/DNLNVK/stawebsity/blob/main/docs/development/MASTER_PLAN.md . Dodržuj jeho postup, koordinaci Issues v obou repozitářích a integrační protokol. Pokud dokument nelze načíst, nezapisuj změny. Detailní lokální pravidla zůstávají platná; při rozporu zastav a vyžádej rozhodnutí.

## Centrální kompetenční brána (povinná pro každý projektový požadavek)
Načti aktuální [CHAT_RESPONSIBILITIES.md](https://github.com/DNLNVK/stawebsity/blob/main/docs/development/CHAT_RESPONSIBILITIES.md) z hlavního repozitáře spolu s MASTER_PLAN, i při „OK“, „pokračuj“, konzultaci a návrhu. Urči vlastní roli a kompetenci. Úkol mimo ni neprováděj; uveď přesný název odpovědného chatu, důvod, stručné zadání k předání a ověřené Issue, pokud existuje. Při nejasnosti koordinuj s Overview (projektový manažer). Při nedostupnosti dokumentace nezapisuj změny. Pravomoci a výjimky pouze podle centrálního řádu; stávající lokální pravidla a schválení zůstávají závazná.

# BuildIQ – společný vývoj
Platí pro všechny vývojové chaty a agenty, kteří zapisují do tohoto repozitáře.

1. Před zahájením načti aktuální `main`, verzi v HTML a [otevřené Issues](https://github.com/DNLNVK/stawebsity_testing/issues?q=is%3Aissue+is%3Aopen). Prověř dostupný kontext ostatních chatů.
2. Pokud existuje překrývající se úkol IN PROGRESS, nezasahuj do jeho souborů bez koordinace. Nezavírej cizí rozpracované úkoly. Otevři vlastní Issue s názvem `[IN PROGRESS]`, vlastníkem (chat/modul), výchozím SHA, seznamem dotčených souborů a cílem. Znovu zkontroluj otevřené úkoly.
3. Vždy pracuj z nejnovějšího commitu, nikoliv ze starého prototypu. Zachovej změny dalších chatů, data, výpočty a vizuály. Nepřepisuj neznámé části.
4. Před vydáním proveď regresní kontrolu. U nových funkcí přidej testy. Zaznamenej skutečně provedené kontroly a neověřené části.
5. Bezprostředně před zápisem načti aktuální SHA a otevřené Issues. Pokud se head změnil, stáhni rozdíl, spoj změny a znovu otestuj. Aktualizuj ref pouze s expected_sha, bez force push. Při konfliktu se zastav a koordinuj.
6. Verzi odvoď z nejnovější verze (`0.0.010tst` atd.), zvyš ji jednou, sjednoť viditelnou verzi v aplikaci a archivuj v testing/versions.md. Úkol uzavři až po ověření zápisu; uveď SHA, verzi a výsledky testů. Při blokaci ponech Issue otevřené a popiš důvod.
7. Produkční repozitář `DNLNVK/stawebsity` neupravuj bez výslovného souhlasu.

Registr je kooperativní, nikoliv automatický zámek živých chatů. Bez registrace práce nelze zjistit neuložené změny. Nikdy nezveřejňuj citlivá data v Issues (repozitář je veřejný).

## UI-GEO-01 – jednotný standard geometrických kalkulaček
Každý tvar má ihned po výběru živý model. Nezadané rozměry jsou pouze pomocné (základ 10 jednotek, odlišné poměry pro názornost), kóty zobrazují pouze symbol. Platné skutečné vstupy ihned mění proporce; kóty se doplní o číslo. Výpočet, uložení a export používají výhradně skutečné vstupy, nikdy výchozí geometrii. U neplatných vztahů zobraz jasné upozornění; neúplné odečty nezapočítávej do náhledu. Rezerva geometrii nemění. Společná vrstva: kalkulacky/geometry-preview.mjs.

## UI-GEO-02 – technické kótování
Kóty musí být ukotveny ve skutečných referenčních bodech měřeného rozměru, vyneseny vně promítnutého obrysu, s čitelným popiskem rovnoběžným s kótovací čarou. Skryté části vynášecích čar jsou jemně přerušované. Výchozí kóty bez čísla zůstávají. Používej společný modul kalkulacky/dimension-layout.mjs; kontroluj dlouhé, nízké, vysoké a úzké tvary a kolize popisků. Geometrie ani výpočet se kótováním nemění.

## Přístup ke GitHubu – pravidlo dvou pokusů
Před tvrzením, že GitHub není dostupný, vždy skutečně prověř dostupné konektorové nástroje a přístup ke konkrétnímu repozitáři. Pokud první pokus selže, ponech krátkou prodlevu (pokud prostředí dovoluje), znovu vyhledej nástroje a proveď druhou nezávislou kontrolu (např. načtení repozitáře a HEAD). Teprve pokud ani druhý pokus neumožní požadovaný přístup, oznam konkrétní překážku. Nezaměňuj nemožnost veřejného webového přístupu za nedostupnost GitHub konektoru. Neopakuj neověřený zápis; po chybě zápisu nejprve ověř jeho skutečný stav a aktuální HEAD.

## UI-GEO-03 – způsob vizuálních odečtů
Pouze kruh, mezikruží, válec, kužel a výkopy (rýhy, stavební jáma) používají poměrové zobrazení podle součtu odečtů / hrubé hodnoty. U kruhových tvarů jde o kruhovou výseč, u výkopů o úsek délky. Všechny ostatní tvary, včetně násypu, používají součet jednotlivých odpovídajících rozměrů (u násypu a = l). Vizuální reprezentace nikdy nemění matematický výpočet. Procentuální odečet se nevykresluje z pomocných výchozích rozměrů.

## UI-PDF-01 – BuildIQ Signature
Výpočtové listy mají bílý podklad A4, značku BuildIQ, střídmé IQ akcenty, souhrn výsledku nahoře a jednotlivé položky s vlastním proporcionálním modelem, číselnými kótami a postupem. Náhledy exportu vytvářej výhradně z reálných rozměrů jednotlivých položek (včetně nulových rozměrů odečtů), ne ze schematicky zmenšeného hlavního modelu ani výchozích rozměrů. Každý náhled má vlastní měřítko; tisková paleta nezávisí na motivu obrazovky. Zachovej původní jednotky a počet kusů. Při tisku více výpočtů odděl výpočty stránkou; položky nepřerušuj, pokud se vejdou na stránku. Tiskové stránkování podle možností prohlížeče.

## CALC-NUM-01 – přesnost zobrazení
Výsledky kalkulaček a mezivýsledky zobrazuj na dvě desetinná místa (včetně koncových nul), stejně v kopírování a PDF. Výjimka: nenulová hodnota s absolutní velikostí pod 0,005 se zobrazí až na tři platné číslice, pod 0,000001 ve vědeckém zápisu, aby nebyla zaměněna za nulu. Vnitřní aritmetiku nezaokrouhluj. Rozměry, jednotkové převody a kóty zachovej v potřebné přesnosti; zaokrouhlené výsledky v postupu označ přibližnou rovností a vysvětli plnou přesnost výpočtu.

## UI-INT-01 – jednotná interakce
Všechny aktivní tlačítkové prvky, navigační záložky a klikatelné karty používají jemný IQ zelený hover a viditelný focus; neaktivní prvky hover nemají. Rozbalovací prvky používají jednotnou šipku doprava při sbalení a dolů při rozbalení (nativní details/summary nebo aria-expanded). Obyčejná akční tlačítka nemají falešnou rozbalovací šipku. Kliknutí na kartu složeného tvaru přepíná hlavní náhled a editor téže položky, nikoliv výpočet. Výběr je pouze stav UI; celkový výsledek a export zůstávají nezávislé. Společný styl v design.css.

## UI-INT-02 – jeden editor a výměnný náhled
U složených výpočtů má každý tvar jeden editor: aktivní položka se zobrazuje v hlavním viewportu, ostatní pouze v malých klikacích kartách bez duplicitních rozbalovacích formulářů. Hlavní tvar je trvale označen IQ zeleným rámečkem ve velkém i malém náhledu. Přidání položky ji rovnou vybere. Výběr nemění pořadí ani výpočet. Karty obsahují název, model a hodnotu, nikoli opakované dlouhé vysvětlivky.

## UI-INT-03 – přehled položek a ovládací prvky
Přehled tvarů pod tlačítky přidání je kompaktní klikací seznam všech položek (včetně hlavního tvaru); obsahuje název, typ a celkovou hodnotu položky včetně její případné dílčí rezervy, bez celkové rezervy výpočtu. Je synchronizovaný s jediným editorem a hlavním náhledem. Aktivní položka je zeleně zvýrazněná, hlavní tvar označen zeleným okrajem. Grafické karty ostatních položek zůstávají. Výchozí názvy: Přípočet N, Odečet N, uživatel může název změnit. Nativní select má neutrální text i položky, pouze rámeček focus/hover zelený; výběr položky se řídí nativním systémovým zvýrazněním. Posuvníky mají bílý kruhový jezdec 22 px se zeleným obrysem a klávesnicový focus; funkční rozsah a krok se nemění.

## UI-NAV-01 – mobilní navigace
V horní navigaci portálu musí být všechny názvy modulů čitelné bez vodorovného posouvání nebo oříznutí. Používej pružné mezery a velikost písma, zachovej 44px výšku ovládacích prvků a umožni zalomení na extrémně úzkém displeji. Platí pro všechny stránky se společnou hlavičkou; kontroluj šířky 320–430 px.

## Academy / UI-ACA-01
Testovací modul v academy/ vychází z produkční Academy v0.97.0 (1cf857168ad0cd7f05b3e910cec0c001df082de0); databáze academy.json je totožná, bez změn odpovědí a výukových pravidel. Používá společný design.css a lokální editorial.css. Všechny klíče profilu a rozepsané zkoušky jsou odděleny prefixem buildiq-testing-academy:. Motiv sdílí pouze buildiq-testing-theme. Neregistrovat service worker v testu. Zachovat skutečná data, uzamčení kapitol a skórování; žádné vymyšlené statistiky. Pro mobil zachovat aktivní studijní záložku a čitelnost obsahu.

## UI-ACA-02 – studijní panel
Vpravo na desktopu, pod obsahem na mobilu; skutečné zvládnuté kapitoly (podle mastery revision), ověřené bloky (správná kontrola nebo zvládnutá kapitola), série dnů z denní adaptivní aktivity, poslední zaznamenaný test a denní cíl 1 kapitola + 10 sledovaných odpovědí. Žádné fiktivní statistiky, žádný nový zásah do skórování; během zkoušky panel skrýt. Oblíbené otázky až po zavedení skutečného ukládání; prozatím odkaz Kartičky.

## UI-INT-04 – skupiny přehledu tvarů (14. 12. 2026)
Hlavní tvar samostatně přes celou šířku, nezapočítávat do počtu přípočtů. Na desktopu dva sloupce, na mobilu (do 779 px) dvě tlačítka Přípočty (N) / Odečty (N), vždy jen jedna skupina, výchozí Přípočty. Výběr či přidání vedlejšího tvaru zobrazí jeho skupinu; přepnutí skupiny samo nemění editor ani výpočet. Řádek: znaménko vlevo, název a typ uprostřed, množství vpravo včetně případné dílčí rezervy. Aktualizuje UI-INT-03 pouze v rozložení. Schváleno uživatelem v chatu 14. 12. 2026, #27.
