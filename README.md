# Sail Navigator

Et simpelt 3D-sejlspil til undervisning i sejladsteori og navigation. Spillet er en statisk webside uden backend, så mappen kan lægges på et hvilket som helst simpelt webhotel, som den er.

## Kør lokalt

- **VS Code:** tryk F5. Der startes en lille server på http://localhost:8080, og browseren åbnes.
- **Terminal:** `npm start` eller `node tools/serve.mjs`.

Siden skal hentes via en webserver (ikke åbnes som fil), fordi den bruger JavaScript-moduler.

## Læg online

Spillet hostes på GitHub Pages: https://kenneyandersen.github.io/sailnavigator/. Siden opdateres automatisk ved hvert push til `main`.

Til et andet webhotel: kopiér disse filer og mapper til webhotellet: `index.html`, `css/` og `js/`. Der skal ikke bygges eller installeres noget. Three.js hentes fra en CDN (jsDelivr).

## Adresseparametre

- `?lang=en`: engelsk (standard er dansk).
- `?seed=123`: et andet kort. Uden parameter bruges det faste seed fra `js/config.js`.

## Struktur

| Fil | Indhold |
| --- | --- |
| `js/config.js` | Kortets seed og størrelse, bådenes data (dybgang, fart, drejeevne) |
| `js/noise.js` | Tilfældige tal og støj ud fra seed |
| `js/terrain.js` | Generering af skærgården og opslag af dybde |
| `js/boat.js` | Bådens bevægelse og grundstødning (ingen grafik) |
| `js/scene.js` | Terræn, vand og båd bygget af simple former |
| `js/hud.js` | Styrekompas, log og ekkolod |
| `js/input.js` | Tastatur, mus og touch |
| `js/i18n.js` | Al tekst på dansk og engelsk |
| `tools/serve.mjs` | Lille lokal server, kun til udvikling |

## Styring

- ↑ / W og ↓ / S: gas frem og bak
- ← → / A D: ror
- Mellemrum: gas i neutral
- H: hjælp
- Mobil og tablet: skyderne for gas og ror
