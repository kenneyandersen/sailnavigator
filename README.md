# Sail Navigator

Et simpelt 3D-sejlspil til undervisning i sejladsteori og navigation. Spillet er en statisk webside uden backend, så mappen kan lægges på et hvilket som helst simpelt webhotel, som den er.

## Kør lokalt

- **VS Code:** tryk F5. Der startes en lille server på http://localhost:8080, og browseren åbnes.
- **Terminal:** `npm start` eller `node tools/serve.mjs`.
- **Med diagnose:** vælg "Sail Navigator (diagnose)" i VS Code og tryk F5, eller `npm run debug`.

Siden skal hentes via en webserver (ikke åbnes som fil), fordi den bruger JavaScript-moduler.

## Læg online

Spillet hostes på GitHub Pages: https://kenneyandersen.github.io/sailnavigator/. Siden opdateres automatisk ved hvert push til `main`.

Til et andet webhotel: kopiér disse filer og mapper til webhotellet: `index.html`, `manifest.webmanifest`, `sw.js`, `css/`, `js/` og `icons/`.

Spillet er en installerbar webapp (PWA): det kan lægges på hjemmeskærmen, åbner i fuld skærm og virker uden net, når det har været åbnet én gang. Når der er net, hentes altid den nyeste version. Der skal ikke bygges eller installeres noget. Three.js hentes fra en CDN (jsDelivr).

## Adresseparametre

- `?lang=en`: engelsk (standard er dansk).
- `?seed=123`: et andet kort (uden de håndplacerede ting). Uden parameter bruges det faste seed fra `js/config.js`.
- `?start=x,z,kurs`: startposition, fx `?start=-60,260,180`.
- `?place=broen`: sejl frit fra et af stederne i `viewpoints` i `js/world-data.js`.
- `?view=chart`: åbner søkortet med det samme. `?view=main`: åbner hovedmenuen.
- `?debug=1`: diagnose til udvikling (`window.sn` og kommentarer på kortet; i en lektion også "Til slut", der går til delens sidste kort). Springer ikke hovedmenuen over.
- Uden parametre (eller kun med `?lang=`) starter spillet i hovedmenuen. Alle andre parametre springer den over.
- `?mv=3W` / `?mv=4E`: misvisning.
- `?time=22`: start kl. 22.
- `?bestik=1`: bestiksejlads (ingen GPS).
- `?fog=light` / `?fog=thick`: tåge.
- `?boat=sail`: sejlbåd.
- `?wind=260/9`: vind fra 260° med 9 m/s. `?current=80/1.2`: strøm mod 080° med 1,2 knob.
- `?task=nordlobet`: åbner en opgave fra `js/tasks.js`.
- `?lesson=roed-groen`: åbner en lektion fra `js/lessons.js`.

## Struktur

| Fil | Indhold |
| --- | --- |
| `js/config.js` | Kortets seed og størrelse, bådenes data (dybgang, fart, drejeevne) |
| `js/world-data.js` | Håndplacerede ting til det faste seed: sejlrende, grund, kendetegn, start |
| `js/lessons.js` | Lektionerne: trin, tekster og spørgsmål på dansk og engelsk |
| `js/lesson-world.js` | Lektionskortet: et lille kort med åbent vand (ingen grafik) |
| `js/lesson-coast.js` | Kystkortet: lektionskort nummer to med bugt, snævre sunde og hav (ingen grafik) |
| `js/maps.js` | De kort, man kan vælge under "Sejl frit" |
| `js/lesson-number.js` | Regnestykker på et kort i en lektion |
| `js/lesson-horizon.js` | Kiming: kortet, hvor man trækker, til fyret dukker op |
| `js/lesson-ships.js` | Skibene i lektionerne om lanterner og dagsignaler, vigeregler, lydsignaler og nødsignaler (ingen grafik) |
| `js/lesson-schema.js` | Kursretteskemaet på lektionskortene, som eleven selv udfylder |
| `js/lesson-tools.js` | Regnehjælp i lektionerne: deviationstabel, fortegn, formler og lommeregner |
| `js/distress.js` | Nødsignaler ude på vandet: raket, håndblus, røg, flag, arme, SOS og horn |
| `js/distress-picture.js` | Levende tegninger af nødsignaler til lektionskortene |
| `js/lesson-call.js` | DISTRESS-knappen og MAYDAY-meldingen på lektionskortene |
| `js/lesson-fire.js` | Brandtrekanten og de brande, eleven selv slukker på lektionskortene |
| `js/signals.js` | Lydsignaler på lektionskortene: billeder, der kan afspilles, og hornet, eleven selv holder nede |
| `js/meetings.js` | Møder med andre skibe i lektionen om vigeregler: hvordan skibet sejler, og om eleven gjorde det rigtige (ingen grafik) |
| `js/lesson-icons.js` | Små billeder til lektionerne i hovedmenuen |
| `js/binoculars.js` | Kikkerten på lektionskortene |
| `js/lesson.js` | Viser lektionens kort, spørgsmål og mål |
| `js/light-picture.js` | Blinkende tegninger af fyr med tidslinje til lektionerne |
| `js/mark-picture.js` | Små billeder af mærkerne til lektionerne, taget af 3D-modellerne |
| `js/marks.js` | Regler for placering af mærker, bemærkning ved usikker side |
| `js/chart.js` | Søkortet: farver, dybdekurver, dybdetal, symboler |
| `js/chart-ui.js` | Fuldt søkort og minikort (zoom, flyt, nord op / kurs op) |
| `js/mainmenu.js` | Hovedmenuen: lektioner, quiz, opgaver og sejl frit |
| `js/quiz-questions.js` | Quizzens spørgsmål og svar. Ret dem her |
| `js/quiz.js`, `js/quiz-picture.js` | Quizzen og dens billeder. Hentes først, når den åbnes |
| `js/debug.js` | Diagnose til udvikling, kun med `?debug=1`: `window.sn` og kommentarer på kortet |
| `js/info.js` | Mærkeinfo |
| `js/nav.js` | Misvisning, deviationstabel og kursretteskema (ingen grafik) |
| `js/schema-ui.js` | Kursretteskemaet på skærmen |
| `js/lights.js` | Fyrkarakterer: fortolkning, blink og vinkelfyr (ingen grafik) |
| `js/night.js` | Dag og nat, himmel og lys, blinkende lys og lanterner |
| `js/bridge.js` | Klapbro: åbning, signaler og om en båd kan passere (ingen grafik) |
| `js/traffic.js` | Andre skibe på faste ruter, kollision (ingen grafik) |
| `js/colregs.js` | Vigeregler: nærmeste passage og hvem der har vigepligt (ingen grafik) |
| `js/scenery.js` | Skov og byer bygget af simple former (InstancedMesh) |
| `js/sound.js` | Lyd lavet i browseren: motor og tågesignaler |
| `js/tasks.js` | Opgaver (tekst på dansk og engelsk, start, indstillinger, mål) |
| `js/plotting.js` | Spor, waypoints, observeret og gisset sted, bestiksejlads |
| `js/pejling.js` | Pejling med håndkompas, liste med pejlinger, pejlelinjer og facit |
| `js/noise.js` | Tilfældige tal og støj ud fra seed |
| `js/terrain.js` | Generering af skærgården og opslag af dybde |
| `js/boat.js` | Bådens bevægelse og grundstødning (ingen grafik) |
| `js/scene.js` | Terræn, vand og båd bygget af simple former |
| `js/hud.js` | Styrekompas, log og ekkolod |
| `js/input.js` | Tastatur, mus og touch |
| `js/i18n.js` | Al tekst på dansk og engelsk |
| `tools/serve.mjs` | Lille lokal server, kun til udvikling |
| `tools/probe.mjs` | Diagnose fra kommandolinjen: status, kommentarer, skærmbilleder, spol frem |
| `sw.js`, `manifest.webmanifest` | Webapp: virker uden net, installation og ikoner |
| `tools/icons.mjs` | Laver app-ikonerne i `icons/` |
| `tools/mapimage.mjs` | Tegner kortet oppefra som PNG med koordinatnet, til at placere ting i world-data.js |

## Styring

- ↑ / W og ↓ / S: gas frem og bak
- ← → / A D: ror
- Mellemrum: gas i neutral
- H: hjælp
- M: søkort, I: mærkeinfo til/fra, K: kursretteskema, N: dag/nat, B: kald broen, Esc: luk
- P: pejl med håndkompas (træk eller ← → for at sigte, hjul for kikkert, Enter tager pejlingen)
- Klik eller tryk på et mærke, en båke eller et kendetegn for info
- "Gå til …": hop til et udsigtspunkt, fx Nordløbet med sejladsbåker
- Sejlbåd: ↑/W sætter mere sejl, ↓/S tager sejl ned (Oppe, 1. reb, 2. reb, Nede), E starter og stopper motoren
- Mobil og tablet: skyderne for gas og ror

## Licens

Privat brug og brug til sejladsundervisning i sejlklubber er tilladt. Kommerciel brug, for eksempel i kommercielle sejlskoler, kræver en aftale: skriv til [sailnavigator@outlook.com](mailto:sailnavigator@outlook.com). Se [LICENSE.md](LICENSE.md).
