# Neveřejný testovací portál staWEBsity

`node private-portal/build.mjs` (Node.js 24) sestaví rozcestník a modul Geometrie a kubatury do `private-portal/site/`. Výstup obsahuje pouze soubory portálu a kalkulaček. Tlačítko Academy vede přímo na stávající chráněný testovací Worker. Doposud uložený pokrok, cookies, účet a data Academy používají původní adresu. Odkaz na Legislativní centrum je v tomto náhledu neaktivní, protože původní GitHub Pages mají být uzavřeny. Aplikační verze odpovídá zdrojovému testovacímu portálu.

`node --test private-portal/*.test.mjs kalkulacky/*.test.mjs` ověří autorizační bránu a kalkulačky. Pro místní prohlížení s Wranglerem lze v dočasné lokální kopii konfigurace použít `access.dev` s testovací identitou a odpovídajícími testovacími proměnnými. Konfigurace k předání žádný takový režim neobsahuje.

## Předání Infrastructure

1. Po schválení vlastníkem připrav samostatný Worker `stawebsity-test-portal` bez D1, Supabase, produkčních vazeb a bez automatického Git buildu. Výchozí konfigurace neotvírá žádnou trasu a vypíná `workers.dev` i preview URL.
2. Nastav Cloudflare Access pro celý Worker (All traffic), pravidlo Allow jen pro e-mail vlastníka, bez Bypass. Nastav shodné `PORTAL_ACCESS_AUD` a `PORTAL_OWNER_EMAIL` jako neveřejné runtime hodnoty. Worker před každým souborem požaduje ověřený kontext Access, správné publikum a totožnost vlastníka. Nepovoluj přímý přístup k assetům mimo Worker. Viz [Cloudflare Access pro Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/).
3. Po ověření Access připoj schválenou samostatnou testovací HTTPS adresu. Z anonymní relace ověř kořen, kalkulačku, JS/CSS a obrázky. Žádná cesta, náhled ani alternativní hostname nesmí vracet obsah bez autorizace. Ověř zamítnutí jiného účtu a funkčnost vlastníka na skutečném PC a mobilu, včetně výpočtu a tisku.
4. Z obou zařízení otevři Academy odkaz, ověř původní přihlášení nebo očekávanou výzvu po vypršení relace, zachování existujícího pokroku a synchronizaci. Před uzavřením Pages zaznamenej výsledky do #41 a DNLNVK/stawebsity#29. Při problému odpoj pouze novou trasu portálu a ponech stávající chráněnou Academy. Neobnovuj veřejnou kopii jako náhradu.

Varianty loga jsou kopie schváleného masteru z hlavního repozitáře, revize manuálu 02. Zachované technické identifikátory zahrnují stávající Academy hostname, testovací klíč motivu a cestu ke skice kvůli kompatibilitě podle NAME-01.
