# Beslutninger og plan

Denne fil er projektets hukommelse. Den samler alt, hvad der er besluttet om spillet, så man ikke skal lede i chats eller noter. Opdatér den, når noget nyt besluttes.

Sidst opdateret: 2027-01-01 (lektionen om nødsignaler).

## Formål

Et simpelt 3D-spil i browseren, hvor elever i sejladsteori og navigation frit kan sejle en båd rundt og øve afmærkning, kompas, kursretning, pejling og bestiksejlads. Det er et undervisningsværktøj, ikke et stort spil.

## Faste rammer

- **Statisk webside uden backend.** Skal kunne ligge på et helt almindeligt webhotel. Ingen server, database eller konti.
- **Lille størrelse.** Ingen store modeller, teksturer eller lydfiler. Alt geometri bygges af simple former i kode. Så meget som muligt udregnes i browseren.
- **Almindelig JavaScript og HTML**, ES-moduler, uden byggetrin og uden WebAssembly. Three.js hentes fra jsDelivr via importmap i `index.html`.
- **Dansk som standard, engelsk som valgmulighed.** Al synlig tekst ligger i `js/i18n.js`.
- **Computer, mobil og tablet.** Touch-styring og et layout, der tilpasser sig skærmen.
- **Hosting:** GitHub Pages fra grenen `main`, roden af repoet (https://kenneyandersen.github.io/sailnavigator/). Ingen workflow eller byggetrin. `.nojekyll` sørger for, at filerne serveres, som de er.
- **Lokal test:** F5 i VS Code (`.vscode/launch.json`) eller `npm start` starter `tools/serve.mjs` på localhost:8080.

## Licens

- Besluttet 2026-12-30: privat brug og brug til sejladsundervisning i sejlklubber er tilladt. Kommerciel brug, for eksempel i kommercielle sejlskoler, kræver en aftale (sailnavigator@outlook.com; kontaktadressen er ændret 2026-12-31). Teksten ligger i `LICENSE.md` og kort i README og under "Om spillet" i hovedmenuen.

## Verden

- Fantasiområde i skærgårdsstil: mange små øer, sund, bugter, sejlrender, snævre passager og områder med lavt vand. Noget nyt at se for hvert 30.–60. sekunds sejlads.
- **Kortets størrelse** (udvidet i trin 11): et rektangel af gitterceller på 9,375 m fra x −1350 til 1350 og z −1350 til 2100 (`bounds` i `js/config.js`). Skærgården i midten (2400 × 2400 m) er præcis den samme som før (testet: 0,0000 m forskel); uden om er der åbent hav, og mod syd (fra z ≈ 1700) en ny kyst med bugter, genereret med samme seed, med **Sydkyst Fyr** (Oc(2)W.8s) og **Havnby Kirke**. Mellem skærgården og sydkysten er der ca. 550 m åbent vand med trafiksepareringen i midten.
- **Genereres proceduralt ud fra et fast seed** (`js/config.js`), så alle elever får samme kort. `?seed=` i adressen giver et andet kort.
- **Halvautomatisk:** terrænet genereres. Vigtige steder (kendetegn på land som fyr, kirketårn, mølle og skorsten, havn, sejlrender, vigtige grunde) placeres manuelt i en lille datafil, og terrænet tilpasses omkring dem. Mærker foreslås ud fra regler (dybden) og kan rettes manuelt.
- Datafilen er `js/world-data.js` og gælder kun det faste seed. Sejlrender graves ud til en fast dybde, grunde hæves, og kendetegn flyttes til nærmeste land. Mærkerne placeres af reglerne i `js/marks.js`: kardinalmærker der, hvor der er sikkert vand (mindst 3,5 m) i den angivne retning fra grundet, og lateralmærker i par langs renden med fast afstand. Kortet kan ses oppefra med `node tools/mapimage.mjs map.png`.
- Startbassinet ligger i midten. Sydrenden går fra havet i syd og ind (afmærkningsretning mod nord), og Kalvegrund har fire kardinalmærker.
- **Bunden skal kunne anes gennem vandet**, så eleverne kan se lavt vand. Vandet er derfor halvgennemsigtigt.
- Koordinater: meter, x = øst, z = syd (nord = −z), højde 0 = havniveau. Kurs i grader retvisende, med uret fra nord.

## Både

- Første båd: motorbåd, dybgang 1 m, gas og ror. Topfart 20 knob (sat op fra 16 den 2026-12-30), 4 knob bak.
- Både beskrives som data (dybgang, fart, drejeevne), så en ny båd kun kræver nye tal og en simpel form.
- Senere: flere motorbåde med anden dybgang.
- **Sejlbåd** (bygget i version 8):
    - **Valg af båd** under Indstillinger (Motorbåd eller Sejlbåd), i opgaver (`boat: 'sail'`) og med `?boat=sail`. Skifter man båd, starter man forfra. Uden vind får sejlbåden 6 m/s for besøget.
    - `sailboat` i `js/config.js`: 10 m, dybgang 1,6 m. Farten kommer fra en polartabel ved 6 m/s og skaleres med vinden: 0 kn i vindøjet (under 40°), ca. 4 kn ved 40°, 6,5 kn ved halvvind og 4,3 kn ved lænsning. En vending gennem vinden koster fart.
    - **Sejlføring i trin** i stedet for en skyder: **Oppe, 1. reb, 2. reb og Nede** (knapper, eller ↑/W og ↓/S). Rebning koster lidt fart, men giver meget mindre krængning og afdrift (fx 12 m/s halvvind: oppe 8,8 kn og 26° krængning, 2. reb 6,8 kn og 7°). Storsejlet bliver lavere, når det er rebet. **Motoren** (knap eller E) giver 6 kn og bakgear til stille vejr og til at bakke fri; under motor tages sejlene ned, og gasskyderen kommer frem.
    - **I vindøjet** blafrer sejlene og driver intet. Med fart glider båden igennem på sin fart (sådan vender man); en vending ved fuld fart tager ca. 4 s og koster lidt fart. Først når båden er gået i stå (under ca. 1 kn), driver den langsomt agterud, og vinden presser stævnen af til den ene side, til sejlene fylder. Driver båden agterud, virker roret omvendt. Sejlbådens ror har fuld virkning fra 2,5 kn.
    - **Afdriften er større under sejl**, og båden **krænger** til læ. Sejlene står ud til læ efter vindvinklen og skifter side ved vending.
    - **Vinkel til vind** vises ved instrumenterne, fx "45° SB", og "i vindøjet" i gult.
    - **Lanterner:** under sejl sidelanterner og hækslanterne; under motor også toplanterne.
    - **Vigeregler for egen sejlbåd:** regel 12 mellem to sejlbåde (vinden om bagbord viger; samme side: luvart viger), og motorbåde skal vige for jer (regel 18), undtagen ved indhentning og i snævert løb (regel 9). Testet i `js/colregs.js`.
    - Ny opgave: **Kryds op gennem sundet** (`?task=kryds`).
- Realistisk fart (ikke skruet op), så log og distance passer til bestiksejlads.

## Afmærkning og grundstødning

- **IALA region A.** Kardinalmærker, lateralmærker og båker først.
- **Bygget i trin 11:** isoleret faremærke på **Stenen** ved indsejlingen (sort med rødt bælte, to sorte kugler, Fl(2)W.5s; advarsel, hvis man kommer inden for ca. 30 m), **anduvningsbøje** (midtfarvandsmærke; engelsk: safe water mark) i ansejlingen til Sydrenden (røde og hvide lodrette striber, rød kugle, LFl.W.10s) og **specialmærke** ved et kloakudløb i startbassinet (gult, gult kryds, Fl.Y.4s). Med søkortsymboler, mærkeinfo og to nye udsigtspunkter i "Gå til".
- **Afgreningsmærke** (bygget 2026-12-10; modificeret lateralmærke, engelsk: preferred channel mark): Sydrenden deler sig lige inden for ansejlingen. **Østløbet** går mod øst syd om øen og nordpå gennem sundet øst for den (40 m bred, 5 m dyb, lateralmærker hver 150 m, afmærkningsretning ind fra søen). Sydrenden er hovedløbet og fortsætter om bagbord for mærket, så det er **grønt med ét bredt rødt bånd**, med grøn kegle som topbetegnelse og **Fl(2+1)G.10s**. Følger man Sydrenden, holdes det om styrbord; skal man ind i Østløbet, holdes det om bagbord. Mærket træder i stedet for Sydrendens første styrbordsmærke. Den modsatte type (rød med grønt bånd, rød cylinder, Fl(2+1)R.10s: hovedløbet om styrbord) er også lavet og kan bruges i data (`type: 'preferredStarboard'`). Søkortet viser symbolet med båndet. Afgreningsmærket har ingen usikker side, så det giver ingen bemærkning. "Gå til" har fået "Afgreningen Sydrenden/Østløbet".
    - Fyrkarakterer kan nu også være sammensatte grupper som Fl(2+1): to blink, en længere pause og ét blink.
- **Vragmærke** (bygget 2026-12-10; nødafmærkning af nyt vrag, engelsk: emergency wreck marking buoy): **Vraget** ligger mellem øens sydspids og Østløbet, kun 0,8 m under overfladen. Skroget ses gennem vandet, og masten stikker op. Bøjen står på vragets sydvestside ud mod Østløbet: **blå og gule lodrette striber**, et **gult opretstående kryds** som topbetegnelse og lyset **Al.Bu.Y.3s** (skiftevis blåt og gult, 1 s hver med 0,5 s mørke imellem). Søkortet viser bøjen og vraget med symbolet for farligt vrag (skrog med tre master i en stiplet ring). Kommer man inden for ca. 30 m af vraget, kommer "Du er for tæt på Vraget. Hold god afstand", som ved det isolerede faremærke. Man kan gå på grund på vraget. "Gå til" har fået "Vraget (vragmærke)".
    - Fyrkarakterer kan nu også skifte farve (Al.), og der er kommet blåt lys.
- **Store og små mærker, med og uden lys** (bygget 2026-12-10): hver rende og hvert grund kan i data have `markSize: 'small'` (små bøjer til mindre løb og lavt vand) og `lit: false` (uden lys). Store mærker har lys, små har ikke lys, medmindre der står `lit: true` (så med lysvidde 2 sm). Med `litEvery: 5` har kun hvert 5. par lys, som i nogle render (til det endelige kort). Nu har **Østløbet små, uoplyste bøjer**, mens Sydrenden, trafiksepareringen og kardinalmærkerne har store, oplyste. Små bøjer er lidt over halvt så store som de store i 3D. Uoplyste mærker har ingen lysblus på søkortet og ingen fyrkarakter, og mærkeinfo skriver "Lille mærke" og "Uoplyst: mærket har intet lys og kan ikke ses om natten".
- Info om et mærke: når man sejler tæt på eller klikker på det i 3D, og når man vælger det på søkortet. Kan slås til og fra.
- Forkert side af et mærke giver kun en bemærkning ("Du sejlede på den usikre side af mærket"). Et kardinalmærke advarer kun, når båden er i mærkets farlige kvadrant (±45° om den usikre retning, inden for 60 m). Et lateralmærke advarer uden for renden ved siden af mærket (±60°). Man kan derfor sejle rundt om et grund uden for kardinalmærkerne uden advarsler.
- **Grundstødning afgøres kun af dybden** sammenlignet med bådens dybgang. Båden stopper og skal bakke fri.

## Søkort og minikort

- Tegnes i 2D ud fra samme højdekort som 3D-verdenen, med land, dybdekurver, dybdetal, mærker med søkortsymboler, fyrkarakterer, kendetegn og båd.
- **Fuldt søkort: altid nord opad.** Skiftes til med tast eller knap.
- **Minikort:** fungerer som en plotter. Nord opad som standard, kan skiftes til kurs opad.
- **3D-kameraet** følger båden og drejer med den.
- **Bygget i trin 10:** højdekurver på land ved 5, 10, 20 og 30 m (land over 10 m lidt mørkere); bredde- og længdegrader med etiketter i kanten, tæthed efter zoom (kortets midte ligger i 56°10,0′N 011°30,0′Ø i Kattegat, `geo` i `js/world-data.js`); nederst på søkortet bådens position (skjult i bestiksejlads) og markørens position i grader og minutter; strøm som blå pile over kortet og et felt med vind og strøm (minikortet: to små pile). Kan slås fra med "Vis strøm og vind på søkortet".
- Søkortets farver: land gulligt, vand blåt efter dybde (0–2, 2–5, 5–10, 10–20 m, dybere er hvidt). Dybdekurver ved 2, 5, 10 og 20 m. Dybdetal i meter med decimal under 10 m. Kompasrose (retvisende) og målestok i sømil.
- Fuldt søkort: træk for at flytte, hjul eller to fingre for at zoome, klik på et mærke for info. Minikortet viser ca. 380 m rundt om båden. Tryk på minikortet for at åbne det fulde søkort.
- Taster: M søkort, I mærkeinfo til/fra, Esc lukker.

## Instrumenter

- **Styrekompas** (klassisk kompaskort, der drejer, med fast styrestreg), tegnet i 2D. Kompasbånd er reserve. Viser st.K.dv, når misvisning og deviation er med (version 3). Indtil da retvisende.
- **Log:** sejlet fart (gennem vandet), beholden fart (over grund) og distance. Uden strøm og vind er farterne ens.
- **Ekkolod:** dybde under båden.
- **Misvisning** kan indstilles under Indstillinger (standard 4° Ø, gemmes i browseren) eller med `?mv=3W` / `?mv=4E` i adressen.
- **Styrekompasset viser st.K.dv** (bygget i version 3). Kortet drejer jævnt, og tallet under kompasset er det samme som nederst i kursretteskemaet.
- **Deviation** følger deviationstabellen nedenfor, med interpolation mellem linjerne.

### Speedometer, tekststørrelse og telefon (ønsket og bygget 2026-12-30)

- **Speedometer** over gashåndtaget: farten gennem vandet i knob med en bue, gul ved bak. Det ses altid, også i lektionerne.
- **Tekststørrelse**: Normal, Stor (120 %) og Meget stor (140 %), i hovedmenuen og i menuen (☰). Gælder al tekst og navnene på søkortet, ikke dybdetallene. På telefon er normal tekst desuden 12 % større end før. I CSS ganges alle skriftstørrelser med `--ts`.
- **Et kort i en lektion må ikke dække det, det handler om.** På en telefon på højkant står kompasset øverst til venstre, minikortet øverst til højre og målet nederst ved roret, så kompasset altid kan ses, mens man læser. På tværs og på tablet står kortet mellem kompas og gas. Kort om gas og ror (`cardAbove` i lektionen) står over roret. Knapperne bliver stående, når et langt kort ruller.
- **Luk kortet**: en stor blå knap øverst til højre i søkortet.
- På lave skærme (bærbar) er minikort og gashåndtag mindre, så de ikke rammer hinanden.

### Kursretteskema

Altid synligt. Læses fra søkort (øverst) til kompas (nederst). Forkortelser og fortegn som i undervisningen:

| Kurs / korrektion | Forkortelse | Fortegn |
| --- | --- | --- |
| Beholden kurs, retvisende (søkort) | beh.K.rv | |
| Strøm | strøm | ind fra BB −, ind fra SB + |
| Sejlet kurs, retvisende | sejl.K.rv | |
| Afdrift | afdrift | ind fra BB −, ind fra SB + |
| Styret kurs, retvisende | st.K.rv | |
| Misvisning | mv | v +, ø − |
| Styret kurs, misvisende | st.K.mv | |
| Deviation | dv | v +, ø − |
| Styret kurs, deviation (kompas) | st.K.dv | |

Hele skemaet vises fra start. Strøm og afdrift står på 0, indtil strøm og vind kommer med.

Skemaet kan slås til og fra under Indstillinger ("Vis kursretteskema", standard til). Det kan vises i to retninger: **søkort → kompas** (som ovenfor) eller **kompas → søkort**, hvor rækkefølgen vendes, og fortegnene bliver (v−, ø+) og (BB+, SB−). Retningen vælges under Indstillinger eller med ⇅-knappen i skemaet. Tallene er de samme i begge retninger.

Bygget i version 3: skemaet står altid fremme (øverst til venstre, kan foldes sammen med K eller et klik). Tallene er hele grader, og hver linje regnes ud fra linjen over, så skemaet altid går op. Deviationen slås op i Kurs mv-kolonnen med interpolation mellem tabellens linjer. Beregningerne ligger i `js/nav.js` og er testet mod alle 37 linjer i tabellen.

### Deviationstabel

Fra undervisningen. Alle linjer er kontrolleret: kurs mv = kurs dv + E / − W. Fra kompas til søkort slås op under Kurs dv, fra søkort til kompas under Kurs mv.

| Kurs dv | Dv | Kurs mv |
| --- | --- | --- |
| 0° | W2° | 358° |
| 10° | W3° | 7° |
| 20° | W3° | 17° |
| 30° | W4° | 26° |
| 40° | W4° | 36° |
| 50° | W4° | 46° |
| 60° | W4° | 56° |
| 70° | W4° | 66° |
| 80° | W4° | 76° |
| 90° | W3° | 87° |
| 100° | W3° | 97° |
| 110° | W2° | 108° |
| 120° | W1° | 119° |
| 130° | 0° | 130° |
| 140° | E1° | 141° |
| 150° | E2° | 152° |
| 160° | E3° | 163° |
| 170° | E3° | 173° |
| 180° | E4° | 184° |
| 190° | E4° | 194° |
| 200° | E5° | 205° |
| 210° | E5° | 215° |
| 220° | E5° | 225° |
| 230° | E5° | 235° |
| 240° | E4° | 244° |
| 250° | E4° | 254° |
| 260° | E4° | 264° |
| 270° | E3° | 273° |
| 280° | E3° | 283° |
| 290° | E2° | 292° |
| 300° | E2° | 302° |
| 310° | E1° | 311° |
| 320° | E1° | 321° |
| 330° | 0° | 330° |
| 340° | W1° | 339° |
| 350° | W2° | 348° |
| 360° | W2° | 358° |

## Båker

Båker er faste sømærker på land (eller på grunde), enkeltvis eller parvis. Et par består af en forbåke og en højere bagbåke. Når de står over et (den ene lige bag den anden), er man på båkelinjen. Engelsk: leading marks / leading beacons.

Bygget: **sejladsbåker i Nordløbet**, et smalt gravet løb (24 m bredt, 3 m dybt, stejle sider) med et knæk gennem Nordflak (0,6 m). Hvert ben har et par båker på land lige forude. Bagbåken står højere end forbåken. Med mærkeinfo slået til viser spillet, om båkerne står over et, eller om bagbåken ses til venstre/højre for forbåken, og hvor mange meter man er fra linjen. Søkortet viser båkelinjen som en optrukket linje med pejling (fx 020,6°).

Bygget: **kabelbåker ved Sundkablet**, et kabel tværs over sundet syd for startbassinet (z ≈ 245, krydser Sydrenden). Der står et par på hver kyst i linje med kablet. Søkortet viser kablet som en magenta bølgelinje. Mærkeinfo nævner ankringsforbuddet inden for 200 m.

Bygget: **Skydeområde Vest** ud for vestkysten af øen mod sydvest. Hver grænse har et par båker med sorte og gule vandrette striber: venstre grænse (nord) og højre grænse (syd) set fra søen. Søkortet viser området stiplet i magenta. Sejler man ind i området, vises: "Du sejler ind i Skydeområde Vest. Området kan i perioder være lukket på grund af skydning fra Forsvaret."

Der står ingen træer eller huse langs en båkelinje, så begge båker kan ses fra vandet (2026-12-30). Båkerne placeres efter regler i `js/marks.js` (`placeBeacons`): på land lige forude af hvert ben (sejladsbåker), i forlængelse af kablet (kabelbåker) eller langs grænselinjen (skydeområde). Bagbåken står altid højere end forbåken, og dagmærkerne er større end i virkeligheden og vokser med afstanden, så de kan ses.

Interessante typer:

- **Sejladsbåker:** markerer en sejllinje gennem et snævert løb eller ind i en havn. Man sejler med båkerne over et. Når løbet drejer, står der et nyt par, som man følger videre (knækket linje).
- **Skyde- og forbudsområder:** markerer den ydre grænse for et skydeområde. Sejler man ind i området, skal der komme en advarsel om, at området i perioder er lukket på grund af skydning fra Forsvaret.
- **Kabelbåker:** viser et kabel på bunden. Man må ikke ankre inden for 200 m af kablet (oplyst af underviseren).
- Desuden rørledninger, havnegrænser/fredningsområder og gravebåker.

Udseende ifølge sejlguide.dk (uofficiel kilde), gennemset og godkendt af underviseren:

| Type | Forbåke | Bagbåke | Lys |
| --- | --- | --- | --- |
| Sejladsbåker | Trekant, spidsen opad | Trekant, spidsen nedad | Evt. fluorescerende eller belyst |
| Skyde-/forbudsområde | Trekant op, sort/gule vandrette striber | Trekant ned, sort/gule vandrette striber | Grøn (F.G / Iso.G.2s) ved højre grænse, rød (F.R / Iso.R.2s) ved venstre, set fra søen |
| Kabelbåker | Cirkel med rødt centrum | Cirkel med rødt centrum og diamant med hvidt centrum | For: F.R. Bag: F.R lodret over F.W |
| Rørledninger, kloakudløb | Gul diamant | Gul diamant | For: Fl.Y. Bag: F.Y |
| Havnegrænser, fredningsområder | Gult kryds på gul pæl | Gult kryds på gul pæl | Fast gult |
| Gravebåker (kant af gravet løb) | Hvidt kryds på hvid pæl | Hvidt kryds på hvid pæl | Fast hvidt |

Sejladsbåker må have frie farver (oftest sort, hvid, rød, gul eller stribet), men aldrig gul og sort vandret stribet, som er forbeholdt militære områder.

## Pejling med håndkompas

- Pejlevisning: sigt på et kendetegn på land eller et mærke i vandet.
- Håndkompasset har ingen deviation, kun misvisning.
- Eleven regner selv om og tegner pejlelinjen på søkortet. Facit kan vises bagefter.
- Lille usikkerhed (ca. ±1–2°), så der opstår realistiske fejltrekanter.

Bygget i version 3:

- **Pejlevisning** (P eller knappen "Pejl" under styrekompasset): kameraet står ombord med et sigtekorn. Man drejer blikket ved at trække eller med ← →, og zoomer med hjulet eller + − som med en kikkert. A og D styrer stadig båden.
- **Håndkompasset** vises som et kompasbånd med aflæsning i hele grader, misvisende (mv). Rystelsen er to langsomme bølger, i alt ca. ±1,5°.
- **Tag pejling** (Enter) gemmer pejlingen med klokkeslæt og logværdi i listen "Pejlinger".
- **På søkortet:** "Tegn pejlelinje", vælg det pejlede kendetegn eller mærke. Dialogen er et lille **pejleretteskema**: vælg en af de tagne pejlinger (aflæsningen udfyldes) eller indtast selv, og vælg om tallet er misvisende (mv) eller retvisende (rv). Ved mv vises omregningen KOMPAS Pejl.mv → mv (v−, ø+) → SØKORT Pejl.rv, og linjen tegnes med rv. Linjen tegnes i blåt fra objektet.
- **Facit:** den rigtige linje stiplet i grønt fra det objekt, der var i sigtekornet, og bådens faktiske position som en grøn ring med pejlingens nummer.
- `?view=sight` åbner pejlevisningen med det samme.

## Nat

- Skift direkte mellem dag og nat. Tiden kan også gå (solnedgang, skumring, nat), og det kan slås fra.
- Mærker og fyr blinker efter deres fyrkarakter (fx Q, VQ, Fl(2), Iso), skrevet som tekst i data og udregnet i koden. Vinkelfyr med hvid, rød og grøn sektor.
- Søkortet viser fyrkarakteren. Bådens lanterner tændes. Senere viser andre skibe lanterner.

Bygget i version 4:

- **Ur** ved instrumenterne og knappen **Dag/Nat** (eller N), som skifter direkte til kl. 12 eller kl. 22. **Tiden går** kan slås fra under Indstillinger. Tiden går som standard **1:1 med virkeligheden** (underviserens ønske: hurtig tid stresser). Under Indstillinger kan man vælge 10 eller 60 gange hurtigere. `?time=22` starter kl. 22.
- **Stopur** ved instrumenterne (start/stop og nulstil) til bestiksejlads. Det tæller spillets tid.
- **Himmel og lys** følger solens højde: dag, varm skumring omkring kl. 6 og 18, og nat.
- **Lys om natten** (ønsket 2026-12-30, erstatter de tre faste niveauer under Indstillinger): en skyder, fordi skærme er meget forskellige. Den findes som "Lys om natten" i menuen (☰) og som en sol i topbjælken i natlektionerne, og man ser vandet og kysten, mens man trækker. Helt nede er en nat uden måne, hvor næsten kun lysene ses. Valget huskes og gælder også i lektionerne. Fyrenes og bøjernes lys ændres ikke.
- **Fyrkarakterer** skrives som på søkortet og regnes ud i `js/lights.js` (testet): Q, VQ, Fl, LFl, Iso, Oc, F, grupper som Q(3) og sammensatte som Q(6)+LFl.
- **Lys efter IALA A:** kardinalmærker N Q, Ø Q(3)10s, S Q(6)+LFl.15s, V Q(9)15s (hvide). Bagbordsmærker Fl.R.4s, styrbordsmærker Fl.G.4s, afgreningsmærker Fl(2+1)R.10s eller Fl(2+1)G.10s. Sydhoved Fyr Fl(3)W.15s.
- **Båker har ingen lanterner.** En båke er enten **oplyst**, hvor dagmærket kan ses om natten, eller **uoplyst**, hvor den kun anes som en svag silhuet i mørke. Det står pr. sted i `js/world-data.js`: `beaconsLit` på sejlrender og områder, `lit` på kabler. Nu er sejladsbåkerne i Nordløbet oplyst, mens kabelbåkerne og skydeområdets båker er uoplyste. Mærkeinfo viser, om en båke er oplyst.
- **Vinkelfyr** (Sydrenden Vinkelfyr, Iso.WRG.4s) på land i forlængelse af Sydrendens første ben. Hvid sektor ±2,5° over renden, rød til bagbord og grøn til styrbord set fra søen, ud til ±15°. Søkortet viser sektorerne.
- **Bådens lanterner:** hvid i masten og agter, rød om bagbord, grøn om styrbord.
- **Lysvidde og lysstyrke efter afstand** (2026-12-10): hvert lys har en lysvidde i sømil efter sin type: fyr 10–14 sm (Sydhoved Fyr 10, Sydkyst Fyr 14), vinkelfyr 7, anduvningsbøje 5, kardinal-, isolerede fare- og vragmærker 4, lateral-, afgrenings- og specialmærker 3, molefyr 4. Skibenes lanterner har lysvidde efter regel 22: skibe på 50 m eller mere toplanterne 6 sm og de andre 3 sm, 12–50 m toplanterne 5 sm (3 sm under 20 m) og de andre 2 sm, under 12 m toplanterne 2 sm, sidelanterner 1 sm og de andre 2 sm. Et lys bliver svagere med afstanden og slukkes ved lysvidden (ændret 2026-12-30, fordi mange bøjer lignede et cirkustelt; før var styrken fuld ud til 1/7 af lysvidden): styrken følger lampens lysstyrke delt med afstanden i anden, omsat til, hvordan øjet opfatter det. En bøje på 3 sm er klar til ca. 100 m, halvt så stærk ved ca. 450 m og en svag prik ved 1 km, mens et fyr på 12 sm stadig er klart ved 1,5 km. Små bøjer (2 sm) er svagere endnu. Lys tæt på ses større (blænding), lys langt væk som små punkter, og stærke fyr lidt større end bøjer. Tåge og regn gør lysvidden kortere: i let tåge (ca. 700 m sigt) ses en bøje ca. 1 km væk og Sydhoved Fyr ca. 1,4 km, i tæt tåge (ca. 200 m) kun et par hundrede meter. Før lyste alle lys lige kraftigt uanset afstand og også gennem tåge. Egen båds lanterner ses altid tæt på og er uændrede. Mærkeinfo og søkortet viser lysvidden efter fyrkarakteren, fx "Fl(3)W.15s 10M".
- Søkortet viser lysblus ved alle lys og fyrkarakteren, når man zoomer ind. Mærkeinfo viser fyrkarakteren.

## Bestiksejlads

- Kan slås til og fra. Ingen GPS: bådens position vises ikke på søkort eller minikort, men kortene kan stadig vises.
- Beholden fart skjules (den kommer fra GPS). Kun sejlet fart og distance fra loggen, kompas og ur.
- Eleven markerer selv på søkortet:

| Symbol | Betyder | Noteres |
| --- | --- | --- |
| Firkant | Waypoint | |
| Cirkel | Observeret sted | Klokkeslæt og logværdi |
| Trekant | Gisset sted | Klokkeslæt og logværdi |

- Facit bagefter: bådens rigtige spor sammen med elevens markeringer.

Bygget i version 5 (del 1):

- **Bestiksejlads** slås til under Indstillinger eller med `?bestik=1`. Båden og sporet vises ikke på søkort og minikort, og beholden fart vises som "–". Minikortet følger elevens seneste markering i stedet for båden.
- **Værktøjer på søkortet:** Waypoint (firkant, nummereret WP1, WP2 … og forbundet med en stiplet rute), Observeret sted (cirkel) og Gisset sted (trekant). Ved cirkel og trekant noteres spillets klokkeslæt og logværdien automatisk. Fortryd og Ryd alt.
- **Spor:** bådens spor gemmes hver 15 m og vises på søkortet (uden for bestiksejlads altid, i bestiksejlads med facit). "Gå til" starter et nyt spor.
- **Facit** (knappen i listen med pejlinger) viser pejlingernes facit, sporet og i bestiksejlads båden.

## Vand og bølger

- Vandet består af et fint gitter (2,5 m mellem punkterne) inden for 240 m af kameraet og en flad flade ud til horisonten. Gitteret flytter sig med kameraet i hele gittertrin, så punkterne står de samme steder i verden og bølgerne ikke flimrer. Bølgerne er seks Gerstner-bølger (skarpe toppe, brede dale), 4,5–40 m lange, der løber med vinden og kun er spredt lidt om vindretningen, så de ruller i rækker. De fire længste løfter gitteret op og ned. Lys og farve beregnes i hver pixel ud fra alle seks bølger, så det er det samme, uanset hvor groft gitteret er, og korte bølger fades ud med afstanden, så de ikke glimter. Toppene er lysere og dalene mørkere, og der er hvide skumtoppe fra ca. 7 m/s. Bølgehøjden følger vinden: ca. 0,08 m i stille vejr, ca. 0,55 m ved 12 m/s. Båden gynger med bølgehøjden.
- **Bedre vandshader** (2026-12-10):
    - **Himlen spejler sig i vandet** (Fresnel): ser man lige ned, ser man ned i vandet (og bunden på lavt vand); jo lavere vinklen er, jo mere spejler vandet himlen, og så kan man ikke se ned i det. Langt ude er havet derfor lyst som himlen ved horisonten og glider over i den, og i vind giver bølgernes skrå sider lyse glimt af himlen. Spejlingen følger himlen: blå i sol, grå når det er overskyet, mørk om natten.
    - **Brænding langs kysten**: et dybdekort over hele kortet (4 m pr. punkt) beregnes i browseren ved start ud fra kortets dybder. Hvor vandet bliver lavt ind mod land, ruller hvide skumbånd ind mod kysten. De er bredere og hvidere, jo mere det blæser, og langt væk bliver de til en jævn lys linje, så de ikke flimrer. Ved kajer og moler ses en smal stribe.
    - Over lavt vand (under ca. 5 m) bliver vandet lysere og mere grønligt.
- **"Red mig"** (2026-12-08): har båden stået på grund i 8 sekunder, kommer der en knap "Red mig (bugsering)" under grundstødningsbeskeden. Den bugserer båden ud til det nærmeste sted, hvor hele båden ligger i vand mindst 1,5 m dybere end dens dybgang, med stævnen væk fra grunden og farten 0. Sporet og loggen bevares, så man på søkortet kan se, hvor det gik galt.
- **Havne** (2026-12-10): to havne med kajer og moler. **Ørby Havn** ligger ved startbassinets vestkyst med indsejling mod øst. **Havnby Havn** ligger på kysten syd for trafiksepareringen med indsejling mod nord. Havnen tegnes som en omrids-ring, hvor hver side er kaj, mole eller indsejling (`harbours` i `js/world-data.js`, logikken i `js/harbour.js`).
    - Bassinet er gravet jævnt ud til havnens dybde (3 og 3,5 m). Kajer og moler er 13 m brede, faste vægge. Rammer man en af dem, får man beskeden "Du har ramt kajen eller molen", og Red mig virker som ved grundstødning.
    - Molehovederne har molefyr efter IALA A: rødt (Fl.R.3s) om bagbord og grønt (Fl.G.3s) om styrbord, når man sejler ind. Fyrene lyser om natten, kan klikkes på for mærkeinfo og er tegnet på søkortet med farvet lysblink.
    - Begge havne har fartbegrænsning på 3 knob. Den står på et rundt skilt på molefyrene og med rødt på søkortet. Når man sejler ind, får man en besked om grænsen. Sejler man mere end 3,4 knob over grunden i mere end 3 sekunder, kommer en påmindelse (højst hver 20. sekund).
    - "Gå til" har fået Ørby Havn (ved kajen) og Havnby Havn (anduvning).
    - Senere kan der komme fortøjede både og havneopgaver.
- **Tværkanalen** (2026-12-10): en kanal på ca. 275 m, gravet nord–syd gennem øen nordøst for startbassinet (x 295–325). Den er en genvej fra startområdet ud mod nord. Den er bygget med samme system som havnene (`kind: 'canal'`): 30 m bred, 4 m dyb, med kaj langs begge bredder og moler ud i vandet i begge ender. Der er molefyr i begge ender, rødt om bagbord, når man sejler ind fra den ende. Fartbegrænsningen er 5 knob og står på skilte ved fyrene og på søkortet. Når man sejler ind, får man en besked om fartgrænsen og om at holde til styrbord (regel 9). "Gå til" har fået "Tværkanalen (sydindløbet)". Senere kan der komme en bro over kanalen.
- **Brugerflade** (omlagt 2026-12-08, fordi Indstillinger var blevet for lang):
    - **Topbjælke**: menuknap (☰), titel og en række **ikonknapper** til det, man slår til og fra ofte: søkort, vejrkort (kun ved skiftende vejr), mærkeinfo, nat, se bunden, strøm- og vindpile, kursretteskema, lyd og fuld skærm. En knap, der er slået til, lyser blåt. På telefon vises kun ☰, søkort, vejrkort, mærkeinfo og nat; resten er i menuen.
    - **Knapper bliver, hvor de er** (besluttet 2026-12-30): en knap, der kommer og går, står sidst i rækken, så de andre ikke hopper. I lektionerne er rækkefølgen lyd, dag/nat og lys om natten. På det store kort står lys om natten og vejrkort sidst.
    - **Menu (☰)** (lavet om 2026-12-30): en rigtig menu midt på skærmen i samme stil som hovedmenuen. Spillet står stille, mens den er åben. Øverst "Sejl videre" og "Hovedmenu", i en lektion også "Start delen forfra" og "Vælg en anden del". Derunder "Gå til", til/fra-knapperne, tekststørrelse, Indstillinger, Hjælp, sprog og kopiering af link. Esc lukker.
    - **Indstillinger i faner**: Navigation (misvisning, retteskemaets retning, eleven regner selv, bestiksejlads), Vejr og strøm (fast/skiftende vejr, vind, strøm, tåge, regn; ved skiftende vejr skjules vind, tåge og regn), Båd og Tid og nat. Til/fra-tingene fra topbjælken er taget ud af Indstillinger.
    - Et tryk på **vind-linjen** i instrumentpanelet åbner Indstillinger på fanen Vejr og strøm. Nat- og vejrkortknapperne er flyttet fra instrumentpanelet til topbjælken.
    - Ikonerne er tegnet som små SVG-stier i koden (`js/toolbar.js`), ingen billedfiler. `?view=menu` og `?view=settings&tab=weather` åbner menu og indstillinger ved start (til test).
- **Skibenes manøvrering** (2026-12-08): store skibe ændrer fart og drejer langsomt (en coaster er over et minut om at stoppe, et containerskib endnu længere), og drejehastigheden bygges op og ned gradvist. Skibe sænker farten før skarpe sving, holder afstand til et skib foran i samme retning og bremser i tide før en lukket bro.
    - **Undvigelse mellem skibene**: hvis et andet skib vil passere for tæt inden for 2½ minut (CPA), handler det vigepligtige skib. Det er det, der har det andet om styrbord (regel 15), det, der indhenter (regel 13), en lille båd over for et stort skib (regel 9), og et skib, der krydser trafiksepareringen, over for et, der følger en bane (regel 10). Store skibe sænker farten eller stopper; små både og skibe, der mødes stævn mod stævn (regel 14), drejer til styrbord. Et skib, der allerede er i det andet skibs kurslinje, sejler fri i stedet for at stoppe der.
    - **Over for spilleren** viger store skibe (fra 40 m) ikke: de kan hverken stoppe eller dreje hurtigt, så man bliver sejlet ned, hvis man lægger sig foran dem. I stedet giver de **fem korte tone-stød** (regel 34 d), med lyd hvis lyd er slået til, og der kommer en besked. Små både sænker stadig farten.
    - **Krydsning af trafiksepareringen** (2026-12-10): et skib, der krydser, har et venteområde på sin rute før systemet (`crossings` i `js/world-data.js`). Før det sejler over, tjekker det, at hele overfarten er fri af skibe i begge baner i den tid, det tager at komme over, med god margen til skibenes længde. Er den ikke fri, stopper det ved venteområdet og venter. Når det først er sat i gang, sejler det over i ét stræk med fuld fart (regel 10). Skibe i hver sin bane viger ikke for hinanden, fordi separationszonen holder dem adskilt.
    - **Tankskibe og store coastere** (2026-12-10): Freja og Thyra er tankskibe på 180 m med 10,5 m dybgang. De drejer højst 1,5°/s og skal bruge flere kilometer for at stoppe. Vega er nu en stor coaster på 88 m (en rute kan give sin egen størrelse med `size`). Skibe på 150 m eller mere og skibe, der krydser en bane, kigger længere frem (op til 5 minutter og 2 km). Tankskibene og et par af de andre skibe har større vendesløjfer uden for kortet, så skibene ikke mødes, når de fletter ind i banerne. I en simulering over 4 timer holder alle skibe i trafiksepareringen mindst 30 m afstand.
    - **Rigtig store skibe** (ønsket og bygget 2027-01-01): i trafiksepareringen på Øhavet og Kysten sejler nu containerskibet Kronborg (300 m) og et krydstogtskib på 290 m (Aurora og Boreas), og på Kysten supertankskibet Saga (250 m). Trafikruterne på Kysten er gravet ud til 17 m. Skibe over 200 m har en dybere fløjte.
    - **Fiskefartøjer** (2026-12-10): trawleren *Karen Marie* (22 m) trawler med 3 knob frem og tilbage syd for skærgården, nord for trafiksepareringen. Garnbåden *Lise* (12 m) arbejder med 2 knob ved sine garn mellem øerne vest for Kalvegrund.
        - Begge viser dagsignalet for fiskeri, to sorte kegler med spidserne mod hinanden. Trawleren har galge og trawlwirer agter, og garnbåden har flagbøjer efter sig.
        - Om natten fører de grøn over hvid (trawler) eller rød over hvid (andet fiskeri) rundtlysende lanterne, og med fart gennem vandet også sidelanterner og hækslanterne (regel 26).
        - I vigereglerne viger motorbåde og sejlbåde for et fiskefartøj (regel 18), og mærkeinfo forklarer det med en advarsel om trawl og garn. Overhaling følger stadig regel 13. De andre skibe viger også for fiskefartøjerne, og fiskefartøjerne holder deres kurs.
    - Kendt rest: i startbassinet kan Mågen eller Svanen komme meget tæt på Nordstjernen.
- **Vejr** (bygget 2026-12-08): i Indstillinger kan man vælge **fast** eller **skiftende** vejr.
    - *Fast*: vind, tåge og regn (ingen, let, kraftig) som angivet.
    - *Skiftende*: en række lavtryk med varm- og koldfront passerer hen over området fra vest, de fleste nord om (modellen ligger i `js/weather.js`).
        - Lufttrykket er en baggrund plus en fordybning for hvert lavtryk, 8–22 hPa dybe og 380–640 km i radius.
        - Vinden beregnes som den geostrofiske vind ud fra trykgradienten: langs isobarerne med lavtrykket på venstre hånd, altså mod uret om lavtrykket (Buys Ballot). Over havet er den ca. 70 % af den geostrofiske vind og drejet ca. 20° ind mod lavtrykket, højst 16 m/s. Der er små vindstød og drejninger på få grader.
        - Vejret følger fronterne. Foran varmfronten tætner skyerne, og det ender i vedvarende regn. Den varme sektor har lave skyer, støvregn og nogle gange tåge. Ved koldfronten er der et bælte med kraftig regn. Bag koldfronten er der klar luft med byger.
        - Når et lavtryk passerer nord om, krymper vinden (drejer mod uret) til syd foran varmfronten, drejer (med uret) til sydvest i den varme sektor og til vest–nordvest efter koldfronten.
        - Vejret går **12 gange hurtigere end uret**, så et lavtryk passerer på ca. 2 timer i stedet for 1–2 døgn. Ved start ligger området lige før en varmfront.
        - Instrumentpanelet viser lufttrykket (hPa) og en kort beskrivelse af vejret, fx "Varm sektor: lave skyer, støvregn".
    - Regn ses som faldende streger, der driver med vinden. Den gør sigten kortere og himlen grå; overskyet vejr gør også himlen grå.
    - Adressen kan sætte `?weather=dynamic` og `?rain=light`/`heavy`; opgaver kan have `weather` og `rain`.
    - **Vejrvælger** (2026-12-10): knappen **Vejr** i topbjælken (også på telefon) åbner et lille vindue med fem knapper: **Sol**, **Let skyet** (standard), **Overskyet**, **Uvejr med byger** og **Skiftende** (lavtryk og fronter). Med de fire første er vejret fast:
        - Hvert valg sætter himlen og slår tåge og regn fra.
        - Uvejr giver let regn, bygeskyer med kraftig regn under dem og mindst 14 m/s vind.
        - Sol, Let skyet og Overskyet sætter vinden ned til 6 m/s, hvis den var 13 m/s eller mere (så man kommer ud af uvejret igen). Ellers beholder vinden sin retning og styrke.
        - "Flere indstillinger" åbner fanen Vejr, hvor himlen også kan vælges, og hvor vind, strøm, tåge og regn kan sættes præcist.
        - Adressen: `?sky=sun`, `cloudy`, `overcast` eller `storm` (uvejr giver også regn og vind, hvis adressen ikke selv sætter dem). Opgaver kan have `sky`. "Kopiér link" tager himlen med.
        - Det er en enkel løsning for nu. Hvordan vejr, opgaver og indstillinger skal hænge sammen, afgøres, når featurekataloget er på plads.
    - **Vejrkort** (ikonet i topbjælken, kun ved skiftende vejr). Det viser et område på 2400 × 2400 km med sejlområdet (rød ring, "Her") i midten i det sydlige Kattegat, en grov kystlinje (Danmark, Skandinavien, Storbritannien, kontinentet) og en blå vindpil, der blæser ind i sejlområdet fra vindens retning. Desuden:
        - isobarer for hver 4 hPa
        - lavtryk som L med trykket i midten og en stiplet linje for, hvor de går hen
        - varmfronter (rød med halvcirkler) og koldfronter (blå med trekanter), med symbolerne på den side, fronten bevæger sig mod
        - sejlområdet ("Her") med en vindpil

      Kortet tegnes om hvert sekund, mens det er åbent. `?view=weather` åbner det ved start.
    - **Skyer og himmel** (bygget 2026-12-10, `js/clouds.js`):
        - Himlen er en kuppel med en farveovergang: ved horisonten har den tågens farve (så tågen stadig skjuler, hvor kortet slutter), og den er blå oven over. Når det er overskyet, regner eller er tåget, bliver den grå helt op; om natten mørk.
        - Skyerne er bygget af kantede klumper (som land og træer) i et felt på 9 × 9 km, der følger kameraet og driver med vinden (hurtigere end vinden ved havet). De falmer med deres egen afstand, ikke med havets tåge, og forsvinder i tåge og tæt regn.
        - Fire slags, som vejret blander:
            - **Cumulus** (godtvejrsskyer): hvide bunker med flad, grålig bund i ca. 320 m.
            - **Cumulonimbus** (byger): høje tårne med en ambolt, der strækker sig med vinden, og en grå regnsøjle ned til havet. Man kan se bygen komme, og under den regner det på båden.
            - **Stratus**: et lavt, gråt lag, der skjuler skyerne oven over.
            - **Cirrus**: tynde, hvide striber højt oppe (lagt lavere end i virkeligheden, så de kan ses inden for tegneafstanden).
        - Fast vejr: himlen fra vejrvælgeren (sol: næsten skyfri; let skyet: cumulus og lidt cirrus; overskyet: stratus; uvejr: cumulonimbus under en grålig himmel); regn giver mindst et tyndt gråt lag. Skiftende vejr: cirrus og tættere stratus foran varmfronten, stratus i varmfronten og den varme sektor, cumulonimbus ved koldfronten og byger med cumulus og cumulonimbus bag den.
        - Skyerne vokser og svinder langsomt, når vejret skifter. Om natten er de kun svage, mørke former.
        - `?clouds=cu`, `cb`, `st` eller `ci` viser kun den ene slags (til test).
- **Strøm, der følger farvandet** (2026-12-08): strømmen i Indstillinger er strømmen i åbent vand. Med "Strømmen: Følger farvandet" (standard) beregnes den lokale strøm som potentialstrømning over kortets vand (gitter på 45 m, vægtet med dybden op til 12 m, beregnes én gang ved start på ca. 0,1 s; `js/current.js`). Strømmen løber uden om øer og mest i de dybe render, bliver stærkere i snævre sunde (op til 3 gange) og er næsten stille i lukkede bugter. Båden mærker strømmen, hvor den er. Med "Ens overalt" er den ens på hele kortet. Opgaver med strøm bruger altid "Ens overalt", så opgaven kan regnes.
- **Pile på søkortet**: strøm og vind har hver sin slags pile og hver sin knap (søkortets værktøjer, ikonbjælken og menuen). Strøm: blå pile på et gitter (ca. 150 px), længere jo stærkere, med farten i knob ved siden af; ingen pil hvor vandet står stille, og kun hvor hele pilen ligger i vand (aldrig på land eller hen over en kyst). På land er strømmen altid 0. Vind: grå pile med to fjer på et dobbelt så groft gitter, forskudt fra strømpilene. Pilene står fast på kortet, når man panorerer. Minikortet viser vinden og strømmen, hvor båden er.
- "Se bunden gennem vandet" (Indstillinger, standard til): slået fra er vandet næsten uigennemsigtigt.

- **Både og bøjer følger bølgerne** (2026-12-10): bølgerne er beskrevet ét sted (`js/waves.js`), og både vandets shader og alt, der flyder, bruger de samme tal. Båden måler vandhøjden ved stævn, hæk, begge sider og midt på og ligger derefter: den løftes og sænkes (hiv), duver (stamper) og ruller med en lille forsinkelse, fordi skroget har masse. Dertil kommer, at stævnen løfter sig med farten, krængning (sejlbåd) og at båden lægger sig ind i et sving. Tidligere gyngede båden i sin egen rytme, så bølgerne kunne gå hen over den. Nu ligger vandet højst ca. 0,15 m over vandlinjen langs kølen, selv i hård vind. Kameraet følger halvt med op og ned. Store skibe ligger næsten stille, fordi deres lange skrog udjævner bølgerne. Bøjer nær kameraet hælder med vandets hældning.

## Lyd og lydsignaler

- **Lyd** (2026-12-10): al lyd laves i browseren (`js/sound.js`) og er slået fra, indtil man tænder den.
    - **Motoren** er nu en blød, lav brummen, der pulserer med cylindrene. Før var det to skarpe savtakkede toner, der svævede mod hinanden og var anstrengende at høre på.
    - **Vind og vand**: en svag susen i vinden, der vokser med vindstyrken og kommer i stød, og en bovbølge, der vokser med farten.
    - **Fejlrettelse**: når lyden var slået fra, vækkede et klik et vilkårligt sted den igen. Nu forbliver den slukket.
- **Skibenes lydsignaler** (2026-12-10): skibene giver rigtige signaler med kort tone-stød (ca. 1 s) og langt tone-stød (ca. 4,5 s). Tonen følger skibets længde (bilag III): skibe på 75 m eller mere har en dyb tone, skibe fra 20 m en mellemtone og små både en høj tone. Lyden når frem med lydens hastighed (343 m/s), og på afstand bliver den svagere og mørkere.
    - Fem korte (regel 34 d), når et stort skib har dig tæt foran sig.
    - Ét kort (regel 34 a), når et skib i sigte drejer til styrbord for at vige, inden for 1000 m og ikke i tæt tåge.
    - I tåge hvert 2. minut: ét langt fra maskindrevne skibe (regel 35 a), og ét langt og to korte fra sejlbåde (regel 35 c).
    - Første gang man hører en bestemt slags signal, forklarer en besked, hvad det betyder, med regelnummer. Derefter kommer forklaringen højst hvert 1½ minut. Beskederne vises også, når lyden er slået fra.
    - Senere kan båden få sit eget horn, så eleven selv kan give signaler.

## Hovedmenu

Spillet starter i en hovedmenu i stedet for direkte i fri sejlads (ønsket 2026-12-22, første udgave på grenen `hovedmenu`). Koden er i `js/mainmenu.js`.

- **Lektioner:** lektionerne fra `js/lessons.js`, én linje pr. lektion, som åbner lektionens dele (se "Lektioner"). Den gamle Tutorial: afmærkning ligger nederst som repetition på det store kort (`kind: 'lesson'` i `js/tasks.js`).
- **Opgaver:** alle andre opgaver fra `js/tasks.js`. Løste er mærket med ✓.
- **Sejl frit:** vælg kort, motorbåd eller sejlbåd og et startsted, på et lille søkort eller i en liste. Stederne er de samme som i "Gå til" (`viewpoints` i kortets fil).
- **Tre kort at vælge imellem** (ønsket 2026-12-31, bygget 2027-01-01, `js/maps.js`): *Øhavet* (det store kort), *Kysten* (kystkortet fra lektionerne) og *Øvefarvandet* (lektionernes første kort). De to sidste har egne skibe til fri sejlads (`traffic` i kortets fil), som lektionerne ikke bruger. Opgaverne hører stadig til Øhavet.
- Nederst: Indstillinger, Hjælp og sprog.
- Menuen åbnes igen med ☰ → Hovedmenu. Spillet står på pause, mens den er åben, og **Fortsæt** (eller Esc) går tilbage.
- Links med adresseparametre (opgave, position, vejr osv.) springer menuen over, så links til eleverne virker som før.

## Quiz

Ønsket og bygget 2027-01-01: **Quiz** i hovedmenuen, i stil med onlineprøven til duelighedsbeviset, men med **vores egne spørgsmål**.

- **Spørgsmålene er vores egne** (krav fra underviseren 2027-01-01). Situationer og formuleringer er lavet til spillet. Bøgerne og lektionsmaterialet er kun brugt til at tjekke, at svarene er rigtige. Der må ikke kopieres spørgsmål fra dem eller fra den rigtige prøve.
- 182 spørgsmål på dansk og engelsk i `js/quiz-questions.js`: ét rigtigt svar, tre forkerte, en forklaring og en kilde til opslag. Svarene blandes, hver gang de vises. Det rigtige svar må ikke kunne kendes på længden.
- **Måder at spille på:** Blandet (15 spørgsmål fra alle emner), et emne (10 spørgsmål) eller **Som onlineprøven**: 43 spørgsmål på 30 minutter, 35 rigtige for at bestå og samme fordeling på emner som den rigtige prøve. I prøven kommer svarene til sidst, ellers med det samme.
- **Emner:** lanterner og tågesignaler (6 i prøven), signalfigurer (2), manøvresignaler (2), nød- og opmærksomhedssignaler (6), bøjer (6), båker (2), fare for sammenstød (5), vigeregler (6) og søsikkerhed (8). Desuden navigation, fyr og søkort, som ikke er med i onlineprøven og derfor heller ikke i "Som onlineprøven".
- Spørgsmål, man ikke har svaret rigtigt på, kommer først næste gang. Bagefter kan man se svarene på de forkerte og tage dem igen.
- **Billeder** laves af det, spillet har i forvejen (`js/quiz-picture.js`): bøjer, båker, fyr, der blinker, lydsignaler, man kan høre, og lektionernes skibe. Om natten ses først kun lanternerne. Når der er svaret, kommer skibet frem bag dem.
- **Tjek af svarene:** med `?debug=1` er der en side med alle spørgsmål, det rigtige svar, forklaring og kilde (også direkte med `?view=quizcheck`). Hvert spørgsmål kan godkendes eller få en kommentar. Det gemmes i browseren og kan læses med `node tools/probe.mjs eval "sn.quizNotes()"` (kræver `?debug=1`).
- Ikke med: et spørgsmål om afstanden for gråt spildevand, som prøvekravene nævner, for kilderne giver ikke noget tal.
- **Todo:** flere spørgsmål (ønsket 2027-01-01). Underviseren tester først med dem, der er.

## Lektioner

Besluttet og påbegyndt 2026-12-30. **Lektionerne er delt op og navngivet efter indhold, ikke efter lektionsnumrene i undervisningen** (ændret 2026-12-30; før fulgte de numrene i Vallensbæk Sejlklubs navigationsundervisning, VSK). Så kan de bruges i den rækkefølge, der passer til holdet, og holder, selv om slides ændres. Hvor stoffet hører til i VSK, står kun her i dokumentet. Eleven bliver guidet stille og roligt igennem, ét emne ad gangen.

- **Eget lektionskort** (`js/lesson-world.js`): et eget kort med stort set åbent vand og en kyst med havnen Solhavn mod nord. Her kan mærkerne ligge i den rækkefølge, de undervises, og det store kort kan ændres uden at ødelægge lektionerne. Samme format og samme motor som det store kort. Se det oppefra med `node tools/mapimage.mjs kort.png --lesson`.
- **Kun det nødvendige på skærmen:** båd, gas og ror, kompas og minikort. Hver lektion bestemmer selv, hvad der vises (`show`), så instrumenter, kursretteskema, pejling og mærkeinfo kan komme til, når de er gennemgået. Ingen andre skibe.
- **Søkortet i en lektion** er kun til at se på: zoom, flyt, "Båden i midten" og "Luk". Værktøjerne (pejlelinje, waypoint, observeret og gisset sted, strøm/vind, udskriv) kommer til med `chartTools` og bredde/længde med `position`, når en lektion har gennemgået dem. "Teleportér hertil" findes i en lektion kun med `?debug=1` (besluttet 2026-12-30).
- **Kort (dialoger):** når båden når den grønne søjle, stopper spillet, og et kort forklarer med få sætninger og et billede af mærket (taget af spillets egen 3D-model, så der ikke er billedfiler). Derefter evt. et spørgsmål: et forkert svar giver en forklaring og et nyt forsøg. Øverst står, hvad man skal, med pil og afstand.
- **Lyd til/fra** (2026-12-30): en højttalerknap ved siden af menuen, også på telefon. Valget huskes til næste lektion og gælder også uden for lektionerne; ellers gemmer en lektion ingen indstillinger.
- **Eget vejr:** en lektion starter altid i sol og stille vejr med motorbåd, i dagslys eller om natten (`night: true`, kl. 23). Elevens egne indstillinger røres ikke.
- **Regnehjælp** (ønsket og bygget 2027-01-01, `js/lesson-tools.js`): eleven skal kunne øve at regne uden at skulle huske tabeller og formler udenad.
  - **Stort regnekort:** når der skal regnes, fylder kortet det meste af skærmen og dækker sejladsen. Ved siden af (på telefon nedenunder, til at folde ud) ligger hele deviationstabellen, "Læg til eller træk fra?", formlerne for fart, tid og distance eller en lommeregner, alt efter opgaven (`work` i `js/lessons.js`; kort med `ask` får det af sig selv).
  - **Knappen med lommeregneren** ved opgaven og på søkortet (`help` på delen) viser det sidste kursretteskema, de tal, eleven har regnet ud, det sidste kort og de samme hjælpemidler. Spillet står stille imens.
  - **Skemaet viser regnestykket:** når tallet og Ø/V eller BB/SB er valgt, står der fx "281° − 4° =" ud for næste kurs. Eleven regner stadig selv resultatet ud.
  - Et tryk på en linje i deviationstabellen markerer den, og et tryk på D, F eller T i trekanten markerer formlen.
- **Kystkortet** (`js/lesson-coast.js`, 2026-12-31): lektionskort nummer to, så det første ikke bliver for trangt og langsommere at indlæse. En bugt med kendetegn hele vejen rundt (til pejling), to snævre sunde og hav mod syd. En lektion vælger det med `map: 'coast'` i `LESSON_TITLES`. Se det med `node tools/mapimage.mjs ud.png --coast`.
- **Pejling og stedbestemmelse** (bygget 2026-12-31, 5 dele): stedlinjer og mærke (overét), tag en pejling, krydspejling, kiming og "Find dig selv" efter tåge. Eleven pejler med håndpejlekompasset, regner selv Pejl.rv ud og tegner linjen i søkortet. En forkert linje tages væk igen med en forklaring (glemt misvisning, forkert fortegn eller regnefejl). Fra del 3 er båden ikke vist i søkortet, og det observerede sted skal ligge højst 45 m (del 5: 60 m) fra båden. Kiming øves på et kort, hvor man trækker, til fyret lige dukker op. Rækkefølgen er mærke, pejling, afstand, som i undervisningen.
- **Snævre løb, trafikruter og broer** (bygget 2026-12-31, 4 dele på kystkortet):
  1. *Snævre løb*: ud gennem Vestersund i styrbord side, én lang tone før svinget, møde med Thea bagbord mod bagbord, det indgående skib venter (dansk regel), overhalingssignaler.
  2. *Kryds en trafikseparering*: læs pilene i søkortet, vent på et hul, og kryds vinkelret på styret kurs. Containerskibet Kronborg på 300 m kommer fra bagbord, netop når man skal over, så man er nødt til at vente (2027-01-01, `late` i `js/lesson-ships.js`).
  3. *Sejl i en trafikrute*: ind under en lille vinkel, med trafikken og ud igen, kysttrafikzone og dybvandsrute (DW).
  4. *Passage af broer*: frihøjde, én lang og én kort tone, broens røde lys, og først igennem ved tre faste røde lys fra syd.
  - Bemærkninger undervejs: i den forkerte side af løbet, skråt gennem en trafikrute, mod trafikken, og hvis man er i vejen for et skib (højst 16 sekunders sejlads foran det).
  - Østersundsbroen har frihøjde 3 m, så motorbåden på 3,5 m skal have den åbnet. Den holder åbent i 2 minutter. Lukker den, før man er igennem, bliver man bedt om at kalde igen.
  - Kilder: søvejsreglernes regel 9, 10 og 34 og afmærkningsbogen. Signalet til broen og afstandene 0,5 sm og 250 m er fra BEK 961/1992. Det er **ikke bekræftet**, at den stadig gælder (BEK 1457/2013 er nyere).
- **Bestiksejlads: fart, tid og distance** (bygget 2026-12-31, 4 dele på kystkortet):
  1. *Fart, tid og distance*: trekanten D, F og T, minutter til timer, ankomsttid, og eleven måler sin egen fart over 0,20 sm.
  2. *Gisset sted*: beh.K.rv 090° i 1½ minut med 12 knob. Eleven regner distancen ud og afsætter den i søkortet. Bagefter vises båden og afstanden til det gissede sted.
  3. *Bestik med strøm*: 2 knob strøm imod. Loggen viser 0,30 sm, men den beholdne distance er 0,25 sm.
  4. *Bestik i tåge*: to kurser efter ur og kompas, hvor eleven selv drejer, når tiden er gået.
  - Uret starter først, når båden er på kurs med fuld fart, og båden stopper af sig selv til sidst, så regnestykket passer.
  - Eleven skriver tallet selv. De typiske fejl (glemt at dele med 60, byttet om, brugt loggens distance) får hver sin forklaring. Efter tre forsøg kan man se svaret.
  - Strømtrekanten er ikke med, da den ikke er pensum. Strøm fra siden henviser til kursretteskemaet.
- **Værktøjet "Afsæt bestik"** på søkortet (2026-12-31): beh.K.rv og beholden distance fra det sidste observerede eller gissede sted tegner linjen og sætter trekanten. Det kan også bruges i det frie spil.
- **Uret i lektioner** (2026-12-31): klokkeslættet ved elevens mærker i søkortet tæller fra 12.00, mens himlen står stille.
- **At krydse skillezonen vinkelret** giver ikke længere en bemærkning, og man får ikke længere "åbnet for trafik fra den anden side", når man er midt under en bro, man gerne må passere (rettet 2026-12-31, også på hovedkortet).
- **Skemaet bliver stående, mens man sejler** (2026-12-31): når eleven har udfyldt et kursretteskema og skal sejle efter det, står den udregnede st.K.dv i opgavelinjen (`{dv}` i `goal`). På computer og stor tablet ses hele det udfyldte skema også øverst til venstre. På små skærme er der kun plads til tallet.
- **Teksterne** står i `js/lessons.js` på dansk og engelsk, så underviseren kan rette dem ét sted. `js/lesson.js` viser dem.
- **Sammenhængende forløb** (ønsket og bygget 2026-12-30): delene i en lektion hænger sammen. Når en del er færdig, står en **gul søjle** ved starten af den næste; sejler eleven derhen, begynder den uden genindlæsning og uden om menuen. Hver del skal derfor slutte tæt på, hvor den næste starter (`start` i `js/lessons.js`). Grøn søjle = næste punkt i delen, gul søjle = næste del.
- **Menuen:** Lektioner viser én linje pr. lektion ("Afmærkning: bøjer og båker", "Fyr og fyrkarakterer"). Den åbner en side, hvor man starter eller fortsætter ved den første del, man mangler, eller vælger en bestemt del.
- **Link til eleverne:** `?lesson=roed-groen`. Gennemførte lektioner får ✓ i menuen.

**Kom godt i gang** (ønsket og bygget 2026-12-30): en frivillig introduktion, der ligger først i menuen. Kan man styre båden i forvejen, springer man den over.

| Del | Indhold | Eleven gør | Status |
| --- | --- | --- | --- |
| 1 | Gas og ror (`?lesson=gas-ror`) | Sejler over 5 knob, stopper, bakker og drejer til styrbord og bagbord | bygget 2026-12-30 |
| 2 | Kompas og retninger (`?lesson=kompas`) | Styrer 90°, 180° og 225° og holder kursen | bygget 2026-12-30 |
| 3 | Søkortet (`?lesson=kort`) | Åbner kortet, finder Holmen Fyr og sejler til et mærke, der kun ses på kortet | bygget 2026-12-30 |

- **Ét instrument ad gangen:** i del 1 er der kun gas og ror på skærmen, i del 2 kommer kompasset, og i del 3 minikortet.
- **Opgaver uden sted:** et trin kan have `until` i stedet for `at`: en fart, en kurs på kompasset, der skal holdes nogle sekunder, eller at søkortet har været åbnet. Øverst vises fart eller kurs og de sekunder, der mangler. `chartOnly` viser målet på kortet, men ikke på vandet; mærket er der allerede, mens kortet (dialogen) fortæller om det.
- Området er det dybe, tomme vand syd for Solrenden. Lektionen slutter, hvor Afmærkning begynder.
- **Næste lektion:** når sidste del af en lektion er færdig, fører en knap direkte til den næste lektion.

**Afmærkning: bøjer og båker** (VSK lektion 1, rækkefølgen følger slides):

| Del | Indhold | Eleven gør | Status |
| --- | --- | --- | --- |
| 1 | Rød og grøn, og hvad indgående er | Sejler ind gennem Solrenden, vender og sejler ud igen | bygget 2026-12-30 |
| 2 | Skillemærker rød/grøn | Følger hovedløbet forbi to skillemærker og tager sideløbet ud mod vest ved det tredje | bygget 2026-12-30 |
| 3 | Kardinalmærker, ét ad gangen | Sejler forbi fire grunde og vælger den sikre side hver gang | bygget 2026-12-30 |
| 4 | Midtfarvand, isoleret fare, special, vrag | Følger en rute mod syd og møder dem enkeltvis mod øst | bygget 2026-12-30 |
| 5 | Båker | Sejler gennem et løb uden bøjer med for- og bagbåke overet og møder skydeområde og kabel | bygget 2026-12-30 |

**Fyr og fyrkarakterer** (også VSK lektion 1, s. 33–40; samme kort, men om natten):

| Del | Indhold | Eleven gør | Status |
| --- | --- | --- | --- |
| 1 | Læs en fyrkarakter: farve, rytme, periode, Fl, gruppeblink, Iso, Oc og F | Tæller sekunder på tre fyr og finder selv det fjerde ud fra karakteren | bygget 2026-12-30 |
| 2 | Bøjer om natten: rød, grøn og skillemærker (Fl(2+1)) | Sejler ind og ud af Solrenden og følger lysene i Vestløbet forbi to skillemærker | bygget 2026-12-30 |
| 3 | Kardinalmærker om natten: urskiven | Tæller blinkene på fire kardinalmærker og vælger den sikre side | bygget 2026-12-30 |
| 4 | Midtfarvand, isoleret fare, special og vrag om natten | Følger ruten mod syd og videre mod øst forbi dem | bygget 2026-12-30 |
| 5 | Vinkelfyr | Finder den hvide vinkel og holder fyret hvidt | bygget 2026-12-30 |
| 6 | Ledefyr overet | Sejler gennem Båkeløbet på to par ledefyr | bygget 2026-12-30 |

- **Del 1, læs en fyrkarakter** (`?lesson=fyrkarakterer`): begynder syd for Solhavn, hvor Afmærkning slutter. Fire fyr på lektionskortet: Solhavn Fyr Fl.5s 12M, Østkyst Fyr Iso.4s 10M, Båkeflak Fyr Oc.8s 10M og Holmen Fyr Fl(2)10s 8M på en ny lille ø syd for Solrenden. Karaktererne skrives som i søkortet, uden W ved hvidt lys. Fyrene bliver ved med at blinke, mens et kort er åbent, så eleven kan tælle i ro. Til sidst er der ingen grøn søjle: eleven skal selv finde fyret med Fl(2)10s, og en bemærkning hjælper, hvis man sejler mod et forkert.
- **Del 2, bøjer om natten** (`?lesson=boejer-nat`): farven fortæller, hvilken side bøjen hører til, og siderne er de samme som om dagen. Rytmen Fl(2+1) har kun skillemærker, og lyset har grundfarven, så reglen fra dagen kan bruges uden at se bæltet. Eleven følger hovedløbet ved det første skillemærke og tager sideløbet mod vest ved det andet. Ind i Vestløbet er der ingen grøn søjle. Det nævnes, at ikke alle bøjer har lys.
- **Del 3 og 4, kardinalmærker og de andre mærker** (`?lesson=kardinaler-nat`, `?lesson=andre-lys`): samme farvand som om dagen, delt i to, så ingen af dem bliver for lang. Huskeregler: urskiven (3 øst, 6 og ét langt syd, 9 vest, uden pause nord), én kugle ét blink, to kugler to blink, og bøjer i én farve har lys i samme farve. Alle fire kardinalmærkers blink vises med navn, før eleven bliver spurgt, og urskiven står ved det første spørgsmål (ønsket 2026-12-30).
- **Del 5, vinkelfyr** (`?lesson=vinkelfyr`): nyt Sydøst Vinkelfyr, Iso.WRG.4s, på østkysten. Det er hvidt mellem Båkeflak (rødt) og den nye Sydøstgrund (grønt). Eleven begynder i den røde vinkel. Trinnet kan vente på fyrets farve (`until: { sector, colour }`), og `sector` giver en bemærkning om, hvilken vej man skal dreje, når fyret skifter til rødt eller grønt.
- **Del 6, ledefyr** (`?lesson=ledefyr`): båkerne ved Båkeløbet har fået lys (`beaconLights`): forfyr Iso.2s og bagfyr Iso.4s. De blinker synkront, så begge er tændt samtidig hvert 4. sekund, og de ses kun inden for 15° af linjen. Lygten sidder over dagmærket, og bagbåken er højere end før, så de to lys kan skelnes. Reglen er den samme som ved båker: drej hen mod det laveste.
- **Tegninger** (`drawings` på et kort): urskiven, vinkelfyr set ovenfra og ledefyr set fra båden.
- **Levende tegninger af lys** (`js/light-picture.js`): et kort kan have `lights: ['Fl(2)10s']`, som viser et blinkende fyr og en tidslinje med to perioder. I spørgsmål skjules tidslinjen med `strip: false`. Handler kortet om et fyr, man har foran sig, blinker tegningen i takt med det (`inStepWith`), så eleven ikke ser to forskellige rytmer. Undtagelsen er det første eksempel, Fl.3s: det er mærket "Eksempel" og har med vilje en anden periode end Solhavn Fyr, som eleven selv skal tælle (besluttet 2026-12-30).

- **Del 2, skillemærker** (`?lesson=skillemaerker`): Vestløbet mod Vesthavn i vestsiden af lektionskortet deler sig tre gange. Reglen læres i to trin: grundfarven gælder i hovedløbet som på en almindelig bøje, og bæltets farve viser, hvor hovedløbet ligger (og gælder, når man skal ad sideløbet). Lysene (Fl(2+1)) gemmes til Fyr og fyrkarakterer. Lektionerne siger "skillemærke" som i undervisningen; det store kort siger stadig "afgreningsmærke".
- **Del 3, kardinalmærker** (`?lesson=kardinalmaerker`): først kompasset (hvilken side er nord på?), så de fire mærker ét ad gangen. De står ikke i en cirkel om én grund, men på fire grunde langs en bugtet rute (ønsket 2026-12-30): eleven har hvert mærke lige forude og skal selv vælge den rigtige side. Rækkefølgen er syd, øst, vest og nord efter underviserens rute på kortet, og grundene er store og uregelmæssige, så det er tydeligt, hvad mærket advarer om. Til sidst sejler eleven ud mellem to grunde, forbi endnu en vestkardinal og en østkardinal, uden ny forklaring. Regler, der læres: mærket har navn efter den sikre side, og keglernes spidser peger mod det sorte. Lyskaraktererne og urskiven gemmes til Fyr og fyrkarakterer.
- **Del 4, fire andre mærker** (`?lesson=andre-maerker`): to midtfarvandsmærker midt i en rute (holdes om bagbord), en sten med isoleret faremærke (mindst 50 m afstand), et forbudt område med fire gule bøjer og et nyt vrag med vragmærke.
- **Del 5, båker** (`?lesson=baaker`): Båkeløbet ved østkysten har to ben og ingen bøjer. Reglen, der læres (VSK L1 s. 30–31): drej hen mod forbåken; står den til højre, drejes til styrbord. I løbet er der ingen grøn søjle, så eleven må styre efter båkerne, og kommer båden mere end 16 m fra linjen, fortæller en bemærkning, hvilken vej man skal dreje (`line` og `hidden` i et trin). Derefter skydeområde (sort-gule) og kabelbåker (200 m ankringsforbud). Rørledning, fredningsområde og gravelinje vises kun som billeder. Delen slutter syd for Solhavn, hvor Fyr og fyrkarakterer begynder.
- **IALA A** (ønsket 2026-12-30): del 1 har et kort om, at Danmark hører til IALA region A, og at kun rød og grøn er byttet om i region B.
- **God plads mellem områderne** (ønsket 2026-12-30): hver del har sit eget område, og man sejler fra det ene til det næste, så eleven kun har få bøjer at overskue ad gangen. Del 1 ligger midt på kortet, del 2 vest for, del 3 i åbent hav længst mod vest, og del 4 går mod syd og øst. Vestløbets indsejling blev samtidig trukket tættere på slutningen af del 1. Del 5 begynder i sydøst, hvor del 4 slutter.
- **Drej, når de står overet** (ønsket og bygget 2026-12-30, både båker og ledefyr): dialogen "Drej nu" kommer først, når båden er på linjen (`inLine` på et trin). Lidt før knækket fortæller et andet kort, hvor det nye par står, med en tegning, der passer til det, man ser. Derefter viser en stor pil "Drej til bagbord" eller "Drej til styrbord", indtil stævnen peger langs linjen. Spørgsmål om at være kommet ved siden af linjen siger tydeligt, at man sejler mod båkerne.
- **Hold øje** (ønsket og bygget 2026-12-30): når et kort handler om et bestemt mærke eller fyr, og det er uden for billedet, drejer kameraet hen mod det. Mens man sejler, er der en øjeknap ved målet (tast V), som holder øvelsens mærke, fyr eller søjle midt i billedet, også når båden drejer. Man kan stadig trække i billedet; det glider tilbage bagefter. Kort, der spørger om bagbord og styrbord, drejer normalt ikke billedet, så venstre på skærmen stadig er bagbord. Skal eleven selv finde noget, er knappen væk (`look: false`). Sættes med `look` på et kort eller et trin i `js/lessons.js`.
- **Stor pil, når søjlen er ude af syne** (ønsket 2026-12-30): er den grønne eller gule søjle uden for billedet, står en stor rund pil i den side, man skal dreje til, med afstand og "Bag dig", når man er sejlet forbi. På båkelinjerne, hvor der ingen søjle er, kommer pilen kun, når man er sejlet forbi.
- **Små bøjer i sideløbene** (2026-12-30): de tre sideløb ved Vestløbet på lektionskortet har små bøjer. Kun Vestre Sideløb, som man sejler om natten, har lys (2 sm); de andre er uoplyste.
- **Forkert vej:** et trin kan have et `wrong`-sted. Sejler eleven derhen, fortæller en bemærkning, hvad der gik galt, og hvordan man kommer tilbage; lektionen fortsætter.
- **Skibe: lanterner og dagsignaler** (ønsket og bygget 2026-12-30; VSK lektion 2, s. 6–32). Fem dele i det åbne vand i den sydlige del af lektionskortet, som blev udvidet til z = 2400. Skibene står i `js/lesson-ships.js`:
    1. Lanterner: man sejler rundt om et skib om natten og ser toplys, sidelys og agterlys skifte. Hvilken vej sejler skibet?
    2. Motor eller sejl: ét eller to toplys, sejlskib, sejlskib for motor (kegle med spidsen nedad) og motorbåd under 12 m.
    3. Fiskeskibe og ankerliggere: trawler, andet fiskeri, to ankerlys (det forreste højest) og ét.
    4. Skibe, der ikke kan vige: ikke under kommando, begrænset manøvreevne, hæmmet af dybgang og på grund.
    5. Slæb over 200 m, lodsskib, uddybning (man skal selv sejle forbi på den frie side) og minerydder på 1000 m afstand.
  - **Dag og nat med samme skib:** et kort kan lade det blive nat eller dag (`night`), og det sker på et par sekunder. Dagsignalerne tages ned om natten.
  - **Kikkert:** kortene viser skibet i en kikkert. Det er spillets eget billede set fra båden, ikke en tegning, så det passer altid med det, man ser. Om natten er skroget mørkere i kikkerten, så det er lysene, man skal kende.
  - **Skibene sejler først, når der er svaret:** så afslører bevægelsen ikke svaret, men bekræfter det.
  - **Sejl rundt om skibet** (ønsket og bygget 2026-12-30): på det sidste kort om et skib kan man vælge "Sejl rundt om …". Så sejler man frit, kameraet holder skibet i billedet, og man kan skifte mellem dag og nat. "Videre" fortsætter lektionen. Ved slæbet følger kameraet slæbebåden, så man selv kan finde det gule slæbelys agterfra. Minerydderen har ikke knappen, for den skal have 1000 m plads.
  - **Dag/nat-knap** (ønsket og bygget 2026-12-30): når lektionen har vist skibene både om dagen og om natten, kommer der en knap (månen) ved siden af lyden, også tast N. Så kan man sejle videre rundt mellem skibene og selv skifte. Næste kort sætter dag eller nat tilbage til det, kortet handler om.
  - **Svage lys på afstand** (rettet 2026-12-30): de tre grønne lys på minerydderen kunne ikke ses på 1000 m. I kikkerten er alle lanterner nu lige klare, lektionsskibenes lys svækkes mindre med afstanden, toplyset overstråler ikke de farvede lys, og minerydderen har fået højere mast og bredere rå.
  - Ikke med: luftpudefartøj og tågesignaler.
- **Ikoner i menuen** (ønsket og bygget 2026-12-30): hver lektion og hver del har et lille farvet billede på knappen (`js/lesson-icons.js`).
- **Om spillet** (ønsket og bygget 2026-12-30): hovedmenuen har "Om spillet" med licens og kort om spillet. Hjælpen om styring og knapper findes kun inde i spillet, i menuen ☰ og med tasten H.
- **Kompas: misvisning og deviation** (ønsket og bygget 2026-12-30; VSK lektion 2, s. 34–54, og lektion 4 om deviationskontrol). Tre dele i den sydøstlige del af lektionskortet:
    1. Misvisning (`?lesson=misvisning`): retvisende og misvisende nord, Ø + og V −, kompasrosen og misvisningen regnet frem til 2026. Eleven sejler 090° og 135° i søkortet ved selv at rette til 086° og 131°.
    2. Deviation (`?lesson=deviation`): båden forstyrrer kompasset. Eleven ser dv skifte, når båden drejer, læser et udsnit af deviationstabellen og retter hele vejen fra søkort (234°) til kompas (225°).
    3. Deviationskontrol (`?lesson=deviationskontrol`): to par båker overet, mod 000° og 220°. Eleven læser kompasset på linjen, regner deviationen ud og sammenligner med tabellen.
  - **Misvisningen er 4° Ø i alle lektioner**, uanset hvad der er valgt under Indstillinger, så tallene i teksterne passer.
  - **I del 1 er kompasset uden deviation** og viser st.K.mv (`compass: 'mv'`). Fra del 2 viser det st.K.dv som ellers i spillet.
  - **Styrer eleven en typisk forkert kurs**, fx uden rettelse eller med forkert fortegn, fortæller en bemærkning, hvad der er regnet forkert (`until.wrong`).
  - Lektionskortet fik en ny lille ø i sydøst til det ene par båker.
- **Vigeregler** (ønsket og bygget 2026-12-30; VSK lektion 3). Fire dele i det åbne vand mod syd:
  - **Del 1, er der fare?** (`?lesson=fare`): udkig, sikker fart, og at samme pejling med mindre afstand betyder fare. Mette går klar foran om, Karen skal man vige for.
  - **Del 2, to motorskibe** (`?lesson=motor-mod-motor`): modsatte kurser (Anton), fra styrbord (Bodil), fra bagbord (Clara, som selv viger), og hvad man gør, hvis den anden ikke viger.
  - **Del 3, overhaling og rangorden** (`?lesson=rangorden`): overhale (Dagmar), blive overhalet (Elin, en speedbåd på 30-38 knob, så hun er klart hurtigere end eleven; ændret 2026-12-31), sejlbåd (Freja) og fiskeskib (Gerda), rangordenen, snævert løb og trafikseparering.
  - **Del 4, to sejlbåde, og prøv selv** (`?lesson=hvem-viger`): halse, luv og læ, og otte spørgsmål med tegninger set ovenfra. Man sejler ikke i denne del.
  - **Møderne** (`js/meetings.js`): skibet sættes foran båden, hvor den end er, og tilpasser sin fart, så der er fare, indtil eleven gør noget. Går det galt (for tæt på, foran om, drejet til bagbord, ikke holdt kurs og fart), siger en bemærkning hvorfor, og skibet kommer igen. Skibet sejler hele tiden, også når eleven ligger stille eller lige har fejlet (rettet 2026-12-31; før ventede det stille, til båden sejlede 4 knob). Skibet flyttes aldrig, mens det sejler, så man kan vige lige fra starten (rettet 2026-12-31; før sprang det over foran den nye kurs). Går det galt, kommer det først igen, når båden er holdt op med at dreje. Er der for lidt plads til land eller kortets kant, flyttes båden tilbage til delens start, både før et møde og midt i det, hvis båden går på grund eller kommer nærmere kanten end 100 m (kanten tilføjet 2026-12-31).
  - Pejlingen til skibet vises løbende og er misvisende, som med et håndpejlekompas.
  - "Store skibe først" og "lyst viger for brød" er kun gode råd, ikke regler, og står derfor ikke i lektionen.
- **Lydsignaler** (ønsket og bygget 2026-12-30; VSK lektion 3, s. 53–71). Tre dele samme sted:
  - **Del 1, når I kan se hinanden** (`?lesson=manoevresignaler`): kort og lang tone, én, to og tre korte, fem korte, sving og overhaling i snævert løb. Poul og Rita giver selv én kort tone, når de drejer til styrbord.
  - **Del 2, i tåge** (`?lesson=taagesignaler`): tågen falder på. Sejl langsomt, lyt, stop, og vig for fiskeskibet Vera, når hun kommer til syne. Tågesignaler, klokke og gong.
  - **Del 3, hvad hører du?** (`?lesson=hvad-hoerer-du`): otte signaler. Man sejler ikke i denne del.
  - **Hør signalet:** billedet af et signal afspilles, når man trykker på det, også når spillets lyd er slået fra. Tegnene lyser op, mens de lyder.
  - **Hornet:** på nogle kort skal eleven selv give signalet ved at holde en knap nede (mus, finger, mellemrum eller Enter). Under 2 sekunder tæller som kort og over 3,5 som lang; midt imellem skal man prøve igen.
  - Et kort kan bestemme tågen (`fog`), ligesom det kan bestemme dag og nat.
  - I teksterne hedder det "kort tone" og "lang tone" som i søvejsreglerne, ikke "tone-stød".
  - Nødsignaler nævnes kun kort (tågehorn uden ophold) og har fået deres egen lektion.
- **Nødsignaler** (ønsket og bygget 2027-01-01; VSK lektion 7, s. 14–28). Fem dele samme sted. De 12 klassiske signaler står i undervisningens tre grupper: røde, ses og høres.
  - **Del 1, de røde signaler** (`?lesson=roede-signaler`): eleven finder selv den røde raket på himlen og drejer stævnen mod den (`until.towards`; efter 30 s hjælper den store pil). Derefter håndblus og orange røg fra båden Sille.
  - **Del 2, dem man ser og hører** (`?lesson=ses-og-hoeres`): N over C, firkantet flag og kugle, arme op og ned, SOS med lys (Rikke), og i tåge et horn uden ophold (Tove). Eleven giver SOS med hornet.
  - **Del 3, kald hjælp** (`?lesson=kald-hjaelp`): DISTRESS-knappen holdes nede i 5 sekunder, og en MAYDAY med bådens egen position sættes sammen i rigtig rækkefølge (`js/lesson-call.js`). 112, EPIRB og PLB, og hvad man gør ved en fejlalarm. Man sejler ikke i denne del.
  - **Del 4, nød eller ej?** (`?lesson=noed-eller-ej`): otte spørgsmål, også om det, der ikke er nød: grøn og hvid raket, flag V, tovende og fem korte toner.
  - **Del 5, en raket i natten** (`?lesson=raket-i-natten`): find Signe, meld det, sejl derhen, stop og bliv hos dem. Pligten til at hjælpe.
  - **Signalerne på vandet** (`js/distress.js`) er lavet i kode. Raketten i spillet går ca. 190 m op i stedet for 300 m, så den ikke kommer uden for skærmen.
  - **Valgt ved uenighed mellem kilder:** grøn raket om dagen og hvid om natten som i Duelighedsbogen. At et håndblus holdes ud i læ, og at man ikke skyder raketter op nær en helikopter, er almindelig praksis og står ikke i de kilder, der er brugt.
  - Ikke med: SART, AIS MOB og PAN-PAN.
- **Brand om bord** (ønsket og bygget 2027-01-01; VSK lektion 7, s. 30–46). Tre dele samme sted:
  - **Del 1, brandtrekanten** (`?lesson=brandtrekanten`): eleven fjerner varme, ilt og brændbart én ad gangen og ser ilden gå ud. Årsager, gaslugt og tankning.
  - **Del 2, hvilken slukker?** (`?lesson=hvilken-slukker`): brandklasser og fire brande (hynde, olie på panden, eltavle, benzin i motorrummet), som eleven selv slukker med vand, brandtæppe, pulver, skum eller CO2. Det forkerte får ilden til at vokse (`js/lesson-fire.js`).
  - **Del 3, brand om bord** (`?lesson=brand-om-bord`): røg fra eget motorrum, så stævnen drejes op mod vinden. Derefter hjælpes båden Liva, som brænder, fra luv.
  - På olie på panden godtages kun brandtæppe. Pulver kan slukke, men kan sprede olien. Det sidste er almindelig praksis, ikke fra bøgerne. Skum til el kræver, at det står på slukkeren.
  - Ikke med: litiumbatterier, klasse D, aerosolslukkere og tal for varighed af de store slukkere.
- **Kursretteskemaet** (ønsket 2026-12-30, bygget 2026-12-31; VSK lektion 2, s. 55–73). Fire dele i det åbne vand mod syd:
  - **Del 1, fra søkort til kompas** (`?lesson=soekort-kompas`): st.K.rv, st.K.mv og st.K.dv, uden strøm og vind. Eleven udfylder skemaet for 270°, 010° og 189° og styrer to af kurserne.
  - **Del 2, fra kompas til søkort** (`?lesson=kompas-soekort`): fortegnene byttes om, og deviationen slås op under Kurs dv.
  - **Del 3, strøm og afdrift** (`?lesson=stroem-afdrift`): styret, sejlet og beholden kurs. Eleven ser båden blive sat af strømmen, og finder selv den kurs, der holder beh.K.rv på 090°, først i strøm og så i vind.
  - **Del 4, hele skemaet** (`?lesson=hele-skemaet`): to ture på 600 og 550 m til søjler, der først ses, når man er 85 m fra dem. Passer kursen ikke, sejler man forbi, og en bemærkning siger det. Til sidst et skema fra kompas til søkort med strøm og vind.
  - **Eleven udfylder skemaet på kortet** (`js/lesson-schema.js`): tal i felterne og knapper til Ø/V og BB/SB. "Tjek" viser den første linje, der er forkert, og hvad fejlen er (fx byttet fortegn). Efter tre forsøg kan man se svaret.
  - I skemaerne bruges den nærmeste linje i deviationstabellen, som i undervisningen. Kompasset i spillet regner mellem linjerne, så de kan være op til ca. 1° forskellige.
  - I del 3 og 4 sejler båden højst 10 knob, og Turbo er slået fra, for graderne for strøm (1,05 knob, ca. 6°) og afdrift (13 m/s, ca. 5°) afhænger af farten.
- **Rettet 2026-12-31: siden for strøm og afdrift i spillets kursretteskema.** Skemaet skrev den side, båden blev sat til. Nu skriver det den side, strømmen eller vinden kommer **ind fra**, som i undervisningens skema, og der står "ind fra BB−, SB+". Graderne var rigtige.
- Søkortdelen af VSK lektion 1 (Mercator, sømil, positioner) kan blive en selvstændig lektion senere.
- **Oplæsning** (idé, venter): browserens indbyggede oplæsning kræver ingen lydfiler, men kvaliteten svinger, og ikke alle enheder har en dansk stemme. Evt. en højttalerknap på kortene, der kun vises, når der er en dansk stemme.

## Diagnose (kun til udvikling)

Bygget 2026-12-30, så Claude kan se og styre spillet under test, og læreren kan pege på ting, der skal ændres. Slås til med `?debug=1` og er ikke tænkt til eleverne: der er ingen knap til det, og koden (`js/debug.js`) hentes kun, når det er slået til. Spillet er stadig en ren statisk side.

- **`window.sn`** i spillet: status (båd, dybde, vejr, tid, de nærmeste skibe med afstand og nærmeste passage, fps, tegnekald, fejl), en log over bemærkninger og lydsignaler, og kommandoer (teleportér, gas og ror, vejr, tid, frys, kig til siden, skift båd, start opgave). `sn.skip(60)` spoler spillet 60 sekunder frem. `sn.help()` viser alle.
- **`tools/probe.mjs`** kalder `window.sn` udefra over Chromes fjernstyring, læser konsollen og tager skærmbilleder. Den bruger enten en usynlig Chrome eller lærerens vindue. Der skal ikke installeres noget.
- **Lærerens vindue:** F5 med "Sail Navigator (diagnose)" i VS Code, eller `npm run debug`. Chrome åbner med sin egen profil, fordi Chrome kun tillader fjernstyring af en separat profil. Fjernstyringen kan kun nås fra computeren selv.
- **Kommentarer på kortet:** højreklik (eller langt tryk) i søkortet og vælg "Kommentér her", "træk en cirkel" eller "træk en linje". Kommentarerne vises som nummererede nåle; tryk på en nål for at rette eller slette den. De gemmes i browseren og kan kopieres som tekst med koordinater. Claude læser dem med `node tools/probe.mjs notes`, også når vinduet er lukket (`--headless --profile`). De hører til adressen `localhost:8080` i diagnosevinduet; kommentarer lavet på GitHub Pages eller en telefon skal kopieres.
- **Til slut** (2026-12-30): i en lektion står knappen over Turbo. Den flytter båden til delens sidste punkt og viser det sidste kort, så man kan se overgangen til næste del uden at sejle øvelsen. Delen tæller som gennemført. Også `sn.toEnd()`.
- **Knappen til næste del** (2026-12-31): der står bare "Videre", ikke "Videre til del 2", så teksten er kort. Menuen viser stadig, hvilken del man fortsætter med.
- **Turbo** (2026-12-30): knappen over gassen, tasten **T** eller `sn.fast()` gør båden til en speedbåd på 80 knob, der også accelererer, bremser og drejer hurtigt, så man kan komme hurtigt rundt. Dybgang, grundstødning og bemærkninger er som normalt. En sejlbåd skifter til motor. Knappen er altid fremme, også for eleverne og i lektionerne (ønsket 2026-12-30; før kun med `?debug=1`). Turbo slår selv fra, når man når et waypoint eller målet i en øvelse, eller et punkt i en lektion (ønsket 2026-12-31), for den bruges mest til at komme hen til næste punkt. Mens man møder et andet skib i en lektion, er knappen grå og Turbo kan ikke bruges.
- I lærerens vindue læser Claude kun, medmindre læreren har bedt om andet, så spillet ikke ændrer sig under læreren.

## Opgaver og links

- Opgaverne står i `js/tasks.js` med tekst på dansk og engelsk. Det er en bevidst undtagelse fra reglen om, at al tekst står i `js/i18n.js`, så underviseren kan tilføje og rette opgaver ét sted.
- En opgave kan sætte startposition, misvisning, klokkeslæt, om tiden går, bestiksejlads og et mål. Når båden når målet, vises "Opgaven er løst!".
- Opgaverne findes i hovedmenuen og i "Gå til"-menuen under Opgaver og kan åbnes direkte med `?task=<id>`, fx `?task=nordlobet`.
- Første opgaver: kardinal (Kalvegrund), sydrenden (ind gennem renden), nordlobet (sejladsbåker), krydspejling, bestik og nat (ind gennem Sydrenden om natten med vinkelfyr).
- **Kopiér link til denne position** (under Indstillinger) laver et link med position, kurs, misvisning, klokkeslæt, bestiksejlads og sprog, som kan sendes til eleverne.
- Opgavepanelet står øverst i midten. På små skærme starter det foldet sammen.

## Ekstra features (alle valgt)

Spor på søkortet, dødregning/bestik, tåge, nat med fyrkarakterer, vinkelfyr, ensfyr/ledelinjer, opgaver (kort tekstfil), link med opgave (seed, misvisning og opgave i adressen), lyd lavet i browseren (motor, tågehorn), gem fremskridt i browseren. Udskrift af søkort har lavest prioritet.

Ønsket senere:

- **Bro med signaler** (bygget i trin 11): **Sundbroen**, en klapbro over Sydrenden i det smalle sund (z ≈ 440), frihøjde 4 m (`bridges` i `js/world-data.js`, logik i `js/bridge.js`).
    - Signaler efter den generelle broregel: 1 fast rødt = gennemsejling forbudt; 2 / 3 blinkende røde = åbner for trafik fra nord / syd; 2 / 3 faste røde = gennemsejling for trafik fra nord / syd. Lysene kan ses både dag og nat.
    - Gennemsejlingsfaget: rødt lys om bagbord (vest) og grønt om styrbord (øst), set ind fra søen.
    - Motorbåden (3,5 m over vandet) kan gå under den lukkede bro. Sejlbåden (14,5 m) og coasteren (16 m) skal have broen åbnet. Man kalder broen med knappen "Kald broen" eller B, når man er tæt på; den blinker 15 s, løfter klappen på 8 s og står åben, så længe der kaldes, og 45 s efter.
    - Coasteren kalder selv, når dens rute krydser broen inden for 650 m, og venter før broen, til den må passere (testet: den sejler aldrig under en lukket bro).
    - Sejler man ind i broen med for høj mast, eller rammer et brofag, stopper båden med en besked. Sejler man ind, når broen er åbnet for den anden retning, får man besked om at vente.
    - Kilder: generel broregel og broreglementer (fx Frederik IXs Bro, Limfjordsbroen) og "Afmærkning af danske farvande" (Farvandsvæsenet).
- **Bøjer med lys og fyrkarakter**, og **fyrkarakter på fyrtårne** (se Nat).
- **By og skov** (bygget i trin 12, `js/scenery.js`): skov af kegletræer i pletter (støj ud fra seed) på land mellem 2,5 og 36 m, ikke i stejle skrænter og ikke tæt på kendetegn, båker og broen; huse med sadeltage i byerne Ørby, Teglværket og Havnby (`towns` i `js/world-data.js`). Alt tegnes som InstancedMesh, så det koster næsten intet.
- **Tåge** (bygget i trin 12): Indstillinger "Tåge": ingen, let (ca. 700 m sigt) eller tæt (ca. 200 m). Også `?fog=thick` og i opgaver. Opgave: **Ind gennem Sydrenden i tåge** (`?task=taage`).
- **Lyd** (bygget i trin 12, `js/sound.js`, ingen lydfiler): motorlyd efter gas, og i tåge giver de store skibe tågesignal (én lang tone hvert andet minut, regel 35), svagere med afstanden. Slås til under Indstillinger (standard fra); starter først efter et klik, som browseren kræver.
- **Tutorials** (bygget i trin 13): **Tutorial: afmærkning** (`?task=tutorial`, øverst i Opgaver): 11 waypoints fra startbassinet ned gennem Sydrenden, rundt om Kalvegrund (alle fire kardinalmærker), under Sundbroen, forbi vinkelfyret, Stenen (isoleret faremærke) og til anduvningsbøjen. Ved hvert waypoint vises en forklaring. Ruten står som grøn stiplet linje med numre på søkort og minikort, og det næste waypoint er en grøn søjle i 3D. En tutorial er en opgave med `steps` i `js/tasks.js`.
- **Gem fremskridt** (bygget i trin 13): løste opgaver og tutorials gemmes i browseren og får ✓ i "Gå til"-menuen.
- **Udskrift af søkort** (bygget i trin 13): knappen "Udskriv" på søkortet laver hele kortet i høj opløsning med dybdetal, navne, gradnet, kompasrose og målestok og åbner udskrift.
- **Eleven regner selv i pejleretteskemaet** (bygget i trin 9 som indstilling: Pejl.rv står som "?", og eleven indtaster rv; facit viser de rigtige linjer): en mulighed, hvor eleven udfylder Pejl.rv selv, og skemaet først viser det rigtige tal bagefter som facit. Lige nu regner skemaet det ud med det samme, og det er fint indtil videre.
- **Kort over strøm og vind** (bygget i trin 10 som pile på søkort og minikort; et separat strømkort bliver først relevant, hvis strømmen skal variere over kortet).
- **Højdekurver på land** på søkortet.
- **Kig til siden** (bygget i trin 9): træk i 3D-billedet for at se rundt om båden; blikket glider tilbage til ligeud efter 2,5 s uden træk.
- **PWA** (bygget i trin 14): `manifest.webmanifest` (fuld skærm, ikoner i `icons/`, laves med `node tools/icons.mjs`) og `sw.js`, en service worker der henter nyt fra nettet først og kun bruger den gemte kopi uden net. Eleverne får derfor altid den nyeste version, når de er online. Listen over filer og versionen (`CACHE`) i `sw.js` skal opdateres, når der kommer nye filer.
- **Indlæsning** (2026-12-31): en enkel load-skærm (båd, navn og "Indlæser …") dækker alt, til spillet har tegnet sit første billede, så man ikke ser menuer og instrumenter ligge løst imens. Går indlæsningen galt, eller tager den over 20 sekunder, kommer der en besked og knappen "Prøv igen". Båden gynger først efter 3 sekunder, for bevægelsen tager regnekraft fra selve indlæsningen. Der indlæses kun det, der skal bruges: lektionernes filer hentes først i en lektion (og teksterne, når hovedmenuen er åben), søkort og dybdetal tegnes, første gang et kort vises, og skyerne bygges, når vejret viser dem. Målt på samme computer uden grafikkort: fra ca. 2,5 til ca. 1,7 sekunder.

## Gå til

En menu, "Gå til …", flytter båden til et udsigtspunkt, så man hurtigt kan se fx kardinalmærker, lateralmærker eller sejladsbåker uden at lede. Udsigtspunkterne står i `viewpoints` i `js/world-data.js` (position, kurs og tekstnøgle).

**Teleportér hertil** (2026-12-10): højreklik på søkortet (langt tryk på telefon og tablet) viser knappen "Teleportér hertil". Den flytter båden til stedet med samme kurs og farten 0, lukker søkortet og starter sporet forfra, ligesom "Gå til". Er vandet for lavt til båden (under dybgangen plus 0,5 m), kommer en besked i søkortet, og båden bliver, hvor den er. Mest til test og til underviseren.

## Senere versioner

- **Strøm og vind** (bygget i version 6): vind giver afdrift for alle både, strøm giver sæt og fart. Strøm og vind er indtil videre **ens over hele kortet**; strøm, der varierer (fx stærkere i de smalle sund), kan komme senere.
    - **Vind** angives som retningen, den kommer fra, og fart i m/s. **Strøm** som retningen, den sætter mod, og fart i knob. Under Indstillinger, i opgaver (`wind: '260/9'`, `current: '80/1.2'`) og i adressen (`?wind=260/9&current=80/1.2`). 0 slår dem fra (standard).
    - **Afdrift:** vinden skubber båden sidelæns gennem vandet med en fart, der er proportional med vinden på tværs af båden (`windage` i `js/config.js`, 0,035 for motorbåden). Afdriftsvinklen bliver derfor størst ved lav fart og vind tværs. Ca. 5° ved 10 m/s tværs og 8 kn.
    - **Kursretteskemaet** viser afdrift og strøm i hele grader med fortegn BB− / SB+, regnet ud fra bådens faktiske kurser. Når båden næsten ikke sejler gennem vandet, står de på 0.
    - **Loggen** tæller distance og fart gennem vandet. Beholden fart er farten over grund.
    - **Vind** vises ved instrumenterne ("9 m/s fra 260°"). Strømmen kan ikke ses; den står kun i Indstillinger og i opgaven.
    - **Vimpel** på båden viser den tilsyneladende vind (vinden minus bådens egen fart).
    - Ny opgave: **Strøm og vind i Sydrenden** (`?task=strom`).
- **Trafik og vigeregler** (bygget i version 7): andre både og store skibe på faste ruter (punkter i data), store skibe i sejlrenden, lanterner om natten.
    - **Trafiksepareringssystem** (bygget i trin 11, omlagt 2026-12-08 efter forbillede fra Helsingør): tværs over vandet mellem skærgården og sydkysten (x ±1150) med højresejlads. Det er ét samlet løb med begge retninger: en vestgående bane mod nord og en østgående mod syd, hver 50 m bred, med en separationszone imellem. Ved x −450 har løbet et **knæk** (ca. 15°). Ved x 250 **deler den østgående bane sig i to**: en gren fortsætter lige ud, og en gren går mod sydøst, med en trekantet separationszone imellem. Den vestgående bane er én bane hele vejen. Afmærkning:
        - **røde og grønne lateralmærker** står parvis ud for hinanden i "porte" på tværs af løbet (som i virkeligheden), ved x −1000, −450, −50, 400, 750 og 1100. Rød står på den nordlige yderkant og grøn på den sydlige; hvor banen er delt, får begge grene mærker i samme port (også langs trekantens sider). Afmærkningsretningen er østgående. Numrene går fra vest: grønne ulige, røde lige.
        - i knækket står et **midtfarvandsmærke** i separationszonen mellem den røde og den grønne
        - **sikkert vand-mærker** ved indsejlingerne mod vest og øst
        - et **vestkardinalmærke** ("TSS Splitten") ved spidsen af trekanten, hvor banen deler sig

      Søkortet viser banerne stiplet i magenta, separationszonerne tonet og retningspile, der følger banerne. I data er en bane en midterlinje i trafikretningen plus en bredde, og zonerne er polygoner, så andre forløb er lette at lave. Gennemgående trafik (9 kn) i systemet: coasterne **Atlas** og **Vega** og containerskibene **Nordkap** og **Skagen** (110 m); Skagen bruger sydøstgrenen. De vender uden for kortet, så de kommer og går; Nordstjernen krydser vinkelret på vej til og fra søen. Regel 10: der kommer en besked, hvis man sejler mod banens trafikretning eller i separationszonen (at krydse vinkelret er i orden). I vigereglerne må man ikke hindre et skib, der følger en bane.
    - **Tre skibe** på faste ruter i `traffic` i `js/world-data.js` (`js/traffic.js`): coasteren **Nordstjernen** (60 m, 7 kn) ind og ud gennem Sydrenden i styrbord side af renden; motorbåden **Mågen** (9 kn) i en sløjfe rundt om Kalvegrund på tværs af renden; sejlbåden **Svanen** (4 kn, for sejl) i startbassinet. Ruterne er testet, så skibene altid har vand nok under kølen.
    - Skibene viger ikke, men sætter farten ned, hvis jeres båd ligger tæt foran dem. Rører man et skib, vises "Kollision med …!", og båden stopper.
    - **Vigeregler** (`js/colregs.js`, testet): spillet beregner nærmeste passage (CPA) og tiden dertil. Er der risiko (under 80 m inden for 4 minutter), vises situationen i mærkeinfo: indhentning (13), stævn mod stævn (14), skærende kurser (15), sejl for motor (18) og snævert løb (9), med din rolle som vigepligtig (16) eller kursholder (17). Vigeregler går forud for mærkeinfo om nærmeste mærke.
    - **Lanterner med sektorer:** toplanterne 225° forud, sidelanterner 112,5° (rød bagbord, grøn styrbord), hækslanterne 135° agter. Coasteren har to toplanterner (den agterste højest), sejlbåden for sejl ingen toplanterne. Det gælder også jeres egen båd.
    - **AIS:** skibene vises som grå trekanter med navn på søkort og minikort. Klik på et skib for info om type, længde og lanterner.
    - Ny opgave: **Vigeregler i sundet** (`?task=vigeregler`).
- **Sejlbåde** (se Både, bygget i version 8).

## Plan

1. **Grundlaget** (bygget 2026-12-07): genereret skærgård, motorbåd, styrekompas, log, ekkolod, grundstødning, dansk/engelsk, touch.
2. **Afmærkning** (bygget 2026-12-08): mærker efter IALA A (kardinal- og lateralmærker), mærkeinfo, bemærkning ved usikker side, kendetegn på land (fyr, kirke, mølle, skorsten), søkort og minikort. Desuden sejladsbåker i Nordløbet, kabelbåker ved Sundkablet, Skydeområde Vest med advarsel og "Gå til".
3. **Navigation** (bygget 2026-12-08): kursretteskema, misvisning (indstillelig), deviation efter tabellen, styrekompas med st.K.dv og pejling med håndkompas med pejlelinjer og facit på søkortet.
4. **Nat** (bygget 2026-12-08): dag og nat, ur og tid der går, fyrkarakterer på mærker, båker og fyr, vinkelfyr og bådens lanterner.
5. **Øvelser** (bygget 2026-12-08): bestiksejlads, spor, waypoints og markeringer, opgaver og link med opgave.
6. **Strøm og vind** (bygget 2026-12-08): ens over hele kortet, afdrift og strøm i kursretteskemaet, vind ved instrumenterne og vimpel på båden.
7. **Trafik og vigeregler** (bygget 2026-12-08): tre skibe på ruter, vigeregler i mærkeinfo, lanterner med sektorer og AIS på søkortet.
8. **Sejlbåde** (bygget 2026-12-08): sejlbåd med polartabel, vindøje og krydsning, sejl og motor, krængning, regel 12 og opgaven Kryds op gennem sundet.

Plan efter version 8 (aftalt 2026-12-08). Hvert trin committes og pushes for sig, og noget kan rykkes frem, hvis det haster i undervisningen:

9. **Justeringer og samlet test** (automatiske dele bygget 2026-12-08: båkernes fod efter laveste terræn med højere sokkel; sejlbådens kamera højere og til bagbord; kig til siden ved at trække i 3D-billedet, glider tilbage efter 2,5 s; "Se bunden gennem vandet" og "Eleven regner selv pejlinger om til rv" under Indstillinger; sejlbåd med sejl nede lægger sig på tværs af vinden; vand med bølger efter vinden): kabelbåkernes placering og størrelse; kameraet på sejlbåden, så masten ikke står midt i billedet; kig til siden (frit blik med træk, som i pejlevisningen); se gennem vandet til og fra; pejleretteskema hvor eleven selv regner Pejl.rv og får facit bagefter; sejlbåd med sejl nede driver på tværs af vinden; vand der ligner vand, med bølger efter vinden; det, der findes ved en samlet test. Manuelle justeringer (fx placering, der kræver underviserens øje) tages senere.
10. **Mere på søkortet** (bygget 2026-12-08): strøm og vind som pile på søkort og minikort (til og fra); højdekurver på land; bredde- og længdegrader (opfundet sted med rigtige koordinater, ca. 56°10′N 011°30′Ø i Kattegat) og bådens position i grader og minutter.
11. **Mere afmærkning** (bygget 2026-12-08, inkl. kortudvidelse mod syd, tid 1:1 og stopur): isoleret faremærke, sikkert vand-mærke og specialmærke (med lys og søkortsymboler); bro med signaler efter "Afmærkning af danske farvande"; trafiksepareringssystem med Nordstjernen på ruten.
12. **Omgivelser** (bygget 2026-12-08): by og skov (mange ens simple former tegnet på én gang); tåge; lyd lavet i browseren (motor, tågehorn).
13. **Undervisningsforløb** (bygget 2026-12-08): tutorials med en waypoint-rute forbi mærketyperne; flere opgaver; gem fremskridt i browseren; udskrift af søkort.
14. **PWA og afslutning** (bygget 2026-12-08): installerbar webapp (fuld skærm, virker uden net, opdaterer sig selv); gennemgang af tekster og dokumentation. Rettet 2026-12-30: appen spørger altid serveren om nyeste udgave af hver fil, så en ny side ikke blandes med gamle filer (før kunne telefonen genbruge dem i 10 minutter).
15. **Vejr, trafik og brugerflade** (bygget 2026-12-08): skiftende vejr med lavtryk, fronter, regn og vejrkort; rullende bølger; strøm der følger farvandet med hver sin pil for strøm og vind; trafiksepareringen med knæk og deling; store skibe der manøvrerer langsomt og undviger hinanden, containerskibe; ny brugerflade med ikonbjælke, menu og indstillinger i faner.
16. **Havne, kanal, bølger og lyd** (bygget 2026-12-10): Ørby Havn og Havnby Havn med kajer, moler, molefyr og fartbegrænsning; Tværkanalen; "Red mig" efter grundstødning; båden følger bølgerne; båker forsvinder i tåge; blødere lyd og skibenes lydsignaler; tankskibe og en stor coaster; krydsning af trafiksepareringen med venteområde; fiskefartøjer (trawler og garnbåd) med lanterner, dagsignal og regel 18.
17. **Næste** (ikke bygget endnu, rækkefølge kan ændres):
    - **Flere spørgsmål til quizzen** (ønsket 2027-01-01), efter at underviseren har testet de første. Se "Quiz".
    - ~~**Quiz fra hovedmenuen**~~ bygget 2027-01-01. Se "Quiz".
    - ~~**Lektion om brand**~~ bygget 2027-01-01. Se "Lektioner".
    - ~~**Fyr og fyrkarakterer**~~ færdig 2026-12-30 med 6 dele, se "Lektioner".
    - ~~**Skibe: lanterner og dagsignaler**~~ færdig 2026-12-30 med 5 dele, se "Lektioner".
    - ~~**Motortrekantens udseende**~~ rettet 2026-12-30: keglen på sejlbåden for motor hænger i en line mellem fordækket og masten i stedet for på en pind. Det samme gør ankerkuglen på Terna.
    - **Knapper til bro og sejl på små skærme** (2026-12-30): på en telefon på tværs ligger "Kald broen", speedometeret og knapperne til sejl og reb oven i instrumenterne. Tages, når vi for alvor bygger de dele (broer og sejlbåd).
    - ~~**Misvisning og deviation**~~ bygget 2026-12-30. Se "Lektioner".
    - ~~**Vigeregler**~~ bygget 2026-12-30 med 4 dele. Se "Lektioner".
    - ~~**Lydsignaler**~~ bygget 2026-12-30 med 3 dele. Kursretteskemaet er bygget 2026-12-31 med 4 dele.
    - ~~**Pejling, stedbestemmelse og kiming**~~ bygget 2026-12-31 med 5 dele. Se "Lektioner".
    - ~~**Snævre løb, trafikseparering, trafikruter og broer**~~ bygget 2026-12-31 med 4 dele. Se "Lektioner".
    - ~~**Bestiksejlads**~~ bygget 2026-12-31 med 4 dele. Se "Lektioner".
    - ~~**Vælg kort under "Sejl frit"**~~ bygget 2027-01-01. Se "Hovedmenu".
    - ~~**Regnehjælp i lektionerne**~~ bygget 2027-01-01. Se "Lektioner".
    - ~~**Overlap på telefon**~~ rettet 2027-01-01: "Kald broen" står nu ved gashåndtaget, og i frit spil på tværs ligger panelerne fri af hinanden. Kursretteskemaet er foldet sammen fra start på telefon.
    - ~~**Load-skærm og hurtigere indlæsning**~~ bygget 2026-12-31, se "Indlæsning" under "Ekstra features".
    - **Reflekser og søgelygte** (idé fra læreren 2026-12-30, ikke bygget): bøjernes lysrefleksbånd skal kun kunne ses, når man lyser på dem. Det kræver en søgelygte på båden, som man kan pege rundt med, og refleksbånd på mærkerne med de rigtige farver og antal. Der skal også ligge nogle bøjer uden lys (`lit: false` findes allerede), som man skal finde med lygten. Kan blive en ekstra del i Fyr og fyrkarakterer.
    - ~~**Introlektion "Kom godt i gang"**: styring, gashåndtag, kompas og kort~~ bygget 2026-12-30, se "Lektioner".
    - ~~**Diagnoseforbindelse til test**, med kommentarer på kortet~~ bygget 2026-12-30, se "Diagnose (kun til udvikling)".
    - **Fejl: fem korte toner uden grund** (meldt 2026-12-10): store skibe giver nogle gange fem korte tone-stød, selvom man ikke er på kollisionskurs, men ligger ved siden af deres rute. Årsag (`js/traffic.js`): et skib på 40 m eller mere advarer, når båden er inden for ±30° af skibets kurs og nærmere end 2 × skibets længde + 250 m. Ved et tankskib er det op til ca. 610 m frem, og 30° til siden er der ca. 300 m ved siden af kurslinjen. Det ser heller ikke på, hvor båden sejler hen. Rettelse: advar kun, når båden ligger i (eller er på vej ind i) skibets kurslinje, fx når nærmeste passage (CPA) ud fra begge fartøjers kurs og fart er under ca. skibets bredde + 50 m inden for 2–3 minutter, eller båden ligger stille tæt på kurslinjen foran skibet.
    - **Fejl: spøjse artefakter i vejret** (meldt 2026-12-10): vejret har nogle gange mærkelige artefakter. Mangler et skærmbillede og en beskrivelse af, hvornår det sker (vejrtype, tid på døgnet, hvor man kigger hen). Mulige kilder: det store stratuslag og cirruslaget (flade planer med kanter, der kan skæres af kameraets tegneafstand), skyer, der dukker op eller forsvinder i kanten af skyfeltet, regnens streger, himmelkuplen og tågens farve, der ikke passer sammen, eller vandets spejling af himlen.
    - ~~**Fejl: store skibe ruller for meget**~~ rettet 2027-01-01: et skib, der er meget længere end bølgerne, mærker dem næsten ikke (`floatPose`) (meldt 2026-12-10): de store skibe ruller nogle gange meget i bølger, der ikke ser store ud. Sandsynlig årsag: rulningen regnes kun ud fra bølgehøjden ved de to sider (`floatPose` i `js/waves.js` måler over skibets bredde), så korte bølger giver en stor hældning, selvom bølgerne er små i forhold til skibet. Skibene har heller ikke den udglatning, som egen båd har. Forslag: mål over en større bredde eller gennemsnit over flere punkter langs skibet, dæmp rulningen efter skibets størrelse (et stort skib ruller langsomt og lidt), og udglat den over tid ligesom for egen båd.
    - **VR på Quest 3** (idé 2026-12-30, afventer): læreren prøver først spillet på sin Quest 3, før der bruges kræfter på det. Intet bygges før det.
        - Trin 0 (kræver ingen ændringer): åbn spillets adresse i Quest-browseren og spil på en flad skærm. Se, om det kører flydende, og om knapperne kan rammes.
        - Trin 1, lille prøve: en "VR"-knap (WebXR i Three.js, kun synlig hvor VR findes), hvor man står i båden, kan se sig omkring og styre gas og ror med controllerne. Derefter besluttes, om der skal arbejdes videre.
        - Senere, hvis prøven er god: instrumenterne bygges ind i båden (kompas på styrepulten, søkort på et bord), fordi HUD og menuer er almindelig webside og ikke vises i VR. Pejling med pejlkompas i hånden.
        - Kendte udfordringer: ydelse (billedet tegnes to gange, mindst 72 gange i sekundet, se Ydelse og den billigere vandshader) og søsyge (bølgegang skal kunne dæmpes).
        - Spillet er stadig en ren statisk side. WebXR kræver https, og det har GitHub Pages.
    - **Bølger i læ af land** (ønsket 2026-12-10): undersøg, om bølgerne kan blive mindre, hvor man ligger i læ af land, fx ud fra hvor langt vinden har blæst over åbent vand (stryg) i vindretningen. Bølgehøjden skal stadig være den samme i vandets shader og for båden, så båden ikke flyder forkert.
    - ~~**Lysenes styrke efter afstand**~~ bygget 2026-12-10, se "Lysvidde og lysstyrke efter afstand" under Nat.
    - **Ydelse** (ønsket 2026-12-10): tjek, om spillet kører godt nok på en svag telefon eller computer, og forbedr, hvor der er brug for det. Første måling (startpositionen, dag): ca. 330 tegnekald, ca. 350.000 trekanter og ca. 1.070 objekter pr. billede. Det er fint på en almindelig computer og en nyere telefon, men kan være for meget på en ældre telefon. Dertil er vandshaderen tung, fordi den regnes for hver pixel, og telefoner tegner med op til dobbelt opløsning.
        - Først: en billeder-pr.-sekund-måler (fx `?fps=1`) og en test på en rigtig, svag telefon.
        - Mulige forbedringer: samle ens ting (bøjer, huse, skibsdele) i færre tegnekald, lavere opløsning på telefoner (højst 1,5 i stedet for 2), skyer og bølger med færre detaljer langt væk.
        - **En billigere vandshader** til svage enheder: fx kun de to-tre længste bølger, ingen brænding og en enkel spejling (eller ingen), uden at bølgerne ser anderledes ud for båden. Den gode shader bruges, hvor enheden kan klare den.
        - Hellere **automatisk kvalitet** end en "low-end mode", man selv skal finde: falder billedhastigheden, sænker spillet selv opløsningen og slår de dyreste effekter fra (skyer, spejling, brænding). Evt. et valg under Indstillinger (Automatisk / Høj / Lav) til dem, der vil bestemme selv.
    - ~~**Mærker i forskellige størrelser**~~ bygget 2026-12-10, se "Store og små mærker" under Afmærkning. Til det endelige kort: overvej render, hvor kun hvert 5. mærke har lys (`litEvery`), og stager i lavt vand. Oprindelig idé: i virkeligheden findes lateral-, kardinal- og andre mærker i flere størrelser. De store bøjer (lystønder) i hovedløb og trafiksepareringen har lys; de små (fx spids- og stumptønder og stager med topbetegnelse i lavt vand og små løb) har ofte ikke. Forslag: en størrelse og et "oplyst ja/nej" pr. rende eller område i data (fx store oplyste bøjer i Sydrenden og trafiksepareringen, små uoplyste i et mindre løb), så eleverne lærer, at ikke alle mærker kan ses om natten, og at søkortet viser, hvilke der har lys. Små mærker får mindre lysvidde eller intet lys, mindre model og samme symbol på søkortet, men uden lysblus. Stager kræver opslag i "Afmærkning af danske farvande" først.
    - **Dybgang, der kan mærkes** (ønsket 2026-12-10). Findes allerede: motorbåden stikker 1,0 m, sejlbåden (med køl) 1,6 m, garnbåden 1,5 m, trawleren 3 m, coasteren 3,5 m (Vega 5,5 m), containerskibe 7 m og tankskibe 10,5 m; grundstødning afgøres af dybgangen, og skibenes ruter er testet, så de har vand nok under kølen. Mangler:
        - Vis dybgangen i skibenes info (i dag kun længden) og ved valg af båd i Indstillinger.
        - Flere egne både med forskellig dybgang, fx en lille motorbåd (0,6 m) og en sejlbåd med dyb køl (ca. 2 m), så eleverne skal tænke over, hvor de kan sejle.
        - Et skib, der er hæmmet af sin dybgang (regel 28: tre røde rundtlysende lys eller en cylinder), fx et tankskib i en smal rende, og at andre skibe skal undgå at hindre det.
    - **Mere liv på vandet: baggrundstrafik og scriptede hændelser** (idé 2026-12-10, ikke besluttet):
        - **Baggrundstrafik**, der opstår af sig selv: skibe dukker op i kanten af kortet, følger en bane, der allerede findes (trafiksepareringen, en rende, en færgerute), og forsvinder i den anden ende. Så kræver de ingen ekstra data. De følger ruten stift og viger ikke (som store skibe i en bane sjældent gør), så de ikke skaber uforudsete situationer. Kun særlige skibe har en håndlavet rute.
        - Skibe, der indgår i opgaver og vigeregler, beholder den fulde logik (manøvrering, undvigelse, lydsignaler).
        - **Scriptede hændelser i scenarier**, fx "når eleven er ved mærke 3, kommer en coaster ud af havnen". Tages sammen med scenarierne, når lektionsplanerne er gennemgået.
        - Pladsforbrug er ikke et problem: en rute er under 200 byte. Grænsen er ydelsen (hvert skib er flere objekter, se Ydelse).
    - **Idéer til flere mærker og fartøjer** (2026-12-10, ikke besluttet; vælges, når scenarier og lektionsplaner er på plads):
        - Mærker, der mangler: ~~**afgreningsmærker**~~ og ~~**vragmærke**~~ (bygget 2026-12-10, se Afmærkning); båker fra tabellen under Båker, som ikke er bygget: **rørledning** (gul diamant), **havnegrænse/fredningsområde** (gult kryds) og **gravebåker** (hvidt kryds); **ledefyr** (båkelinje med lys om natten); **vindmøllepark** med gul afmærkning og lys; evt. **stager** til små løb (opslag i "Afmærkning af danske farvande" først).
        - **Færgerute** mellem to byer med **færgelejer**: en dobbeltendet færge, der sejler frem og tilbage uden at vende.
        - **Vandflyver**, der lander, letter og ligger på vandet (regel 18 e: holder sig klar af alle fartøjer).
        - **Ankret skib** (ankerkugle om dagen, ankerlys om natten, regel 30) og **skib på grund**.
        - **Gravefartøj/muddermaskine** i Nordløbet med signaler for begrænset manøvreevne og for, hvilken side man skal passere (regel 27).
        - **Slæbebåd med slæb** (regel 24), **lodsbåd** (hvid over rød) og **sejlbåd for motor** (kegle med spidsen nedad).
        - **Manøvreudygtigt skib** (to røde lys / to kugler).
    - ~~**Skyer**~~ bygget 2026-12-10, se "Skyer og himmel" under Vejr. Himlen er samtidig blevet blå oven over.
    - ~~**Bedre vandshader**~~ bygget 2026-12-10, se "Vand og bølger".
    - ~~**Lyd**~~ bygget 2026-12-10, se "Lyd og lydsignaler".
    - ~~**Båden i bølgerne**~~ bygget 2026-12-10, se "Vand og bølger".
    - ~~**Båkernes synlighed**~~ rettet 2026-12-10: båkernes tavler var lavet uden tåge, så de lyste gennem tågen, også hvor øen foran var forsvundet i den. Nu falmer de i tåge og dis som land og træer, men holder deres klare farve i dagslys.

## Åbne spørgsmål

- Bro med signaler: hvordan ser signalerne ud, og hvor skal broen ligge? (Opslag i "Afmærkning af danske farvande".)
- Hvilke konkrete situationer skal fantasiområdet indeholde? Afklares, når der er en version at se på.

## Adresseparametre

- `?lang=en`: engelsk.
- `?seed=123`: et andet genereret kort (uden de håndplacerede ting).
- `?start=x,z,kurs`: startposition i meter og kurs i grader, fx `?start=-60,260,180`. Bruges senere til links med opgaver.
- `?place=broen`: sejl frit fra et sted i `viewpoints`.
- `?map=coast` eller `?map=training`: sejl frit på et af lektionskortene, fx `?map=coast&place=oestersund`.
- `?lesson=roed-groen`: åbner en lektion fra `js/lessons.js` på lektionskortet.
- `?view=chart`: åbner søkortet med det samme. `?view=main`: åbner hovedmenuen. `?view=quiz`: åbner quizzen, og `?view=quizcheck` siden, hvor spørgsmålene tjekkes.
- `?debug=1`: diagnose til udvikling (se "Diagnose").
- `?clouds=cu|cb|st|ci`: viser kun én slags skyer (test).
- `?sky=sun|cloudy|overcast|storm`: himlen ved fast vejr. `?view=wxpick` åbner vejrvælgeren.
- `?mv=3W` eller `?mv=4E`: misvisning for besøget (Ø eller V kan også bruges).
