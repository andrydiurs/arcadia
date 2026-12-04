# Arcadia

**Le notizie dello spazio, sulla mappa.** Anteprima pubblica: [andrydiurs.github.io/arcadia](https://andrydiurs.github.io/arcadia/).

Un unico mondo low-poly: Terra, Luna, L2, i pianeti e le sonde in viaggio, con siti di lancio / sedi / atterraggi, pin di notizie con icone per categoria, filtri, badge della fonte e notizie curate a mano.
Interfaccia solo in italiano; orari in ora di Roma; i titoli delle notizie restano nella lingua originale.

![Il Sistema Solare interno su Arcadia](docs/sistema-interno.jpg)

![La Terra su Arcadia](docs/terra.jpg)

## Come aprirlo in locale

Serve un piccolo server (i moduli ES non funzionano da `file://`):

```bash
cd arcadia
python3 -m http.server 8765
```

Poi apri http://127.0.0.1:8765/ . Parametri utili: `?shot=1` ferma la rotazione automatica; `?focus=` parte da un corpo o livello
(`earth`, `moon`, `mars`, `l2`, `mercury`, `venus`, `jupiter`, `saturn`, `uranus`, `neptune`, `sun`, `terra-luna`, `interno`, `completo`);
`?lod=mobile` forza la geometria ridotta per cellulari.


## Interfaccia a menu (desktop e telefono)

- Nessun pannello fisso: la mappa occupa tutto lo schermo. In alto a destra, accanto a «⟲ Vista», due pulsanti: **Filtri** (con un indicatore giallo col numero di filtri attivi) e **Notizie** (con il contatore).
- **Filtri** apre un menu a tendina con vista, fonti, categorie, «Solo con notizie», legenda acceso/spento e info sull'aggiornamento. **Notizie** apre la lista. Entrambi sono chiusi di default e si chiudono con clic fuori, Esc o ✕.
- Clic/tap su un luogo: compare **solo la sua scheda** (notizie o «Nessuna notizia recente»), con ✕; un clic sul vuoto la chiude. Il clic su una notizia della lista porta al luogo e apre la scheda.
- Telefono: lo stesso contenitore è un bottom sheet (chiuso di default, maniglia per trascinare/chiudere); «Filtri» e «Notizie» sono una barra fissa in basso.

## Loghi delle fonti

- Niente più segnalini sopra i luoghi: lo stato acceso/spento sta **sul modellino low-poly del luogo** (vedi sotto). I loghi delle fonti restano **accanto a ogni notizia** (lista e scheda) e nei filtri delle fonti; il colore della fonte più recente è il colore della luce del luogo (Astrospace arancio, NASA blu, ESA azzurro, Arcadia/curate oro).
- File in `assets/logos/` (niente hotlink): `astrospace.png` (icona del sito astrospace.it), `nasa.png` (da Wikimedia Commons «NASA logo.svg», sorgente `nasa-source.svg`), `esa.png` (simbolo ESA ritagliato da Wikimedia Commons, sorgente `esa-source.svg`), `arcadia.svg` (originale). Codice in `js/logos.js`.
- **Marchi**: NASA, ESA e Astrospace sono marchi dei rispettivi titolari, usati qui solo per indicare la fonte delle notizie; Arcadia è un'anteprima non ufficiale e non affiliata. Per un uso pubblico stabile conviene verificare le linee guida d'uso dei loghi (NASA: nasa.gov/nasa-brand-center; ESA: esa.int, condizioni d'uso).

## Luoghi accesi / spenti

- **Acceso** = c'è almeno una notizia con i filtri attivi: il modellino del luogo (torretta di lancio, edificio, cupola, bandierina, sonda/telescopio/stazione…) si colora e si illumina nel colore della fonte più recente (materiale emissivo), con luce sul terreno e un fascio verticale leggero che pulsano piano (~2 s); sonde e corpi hanno un alone al posto di terreno/fascio. L'etichetta è più luminosa e porta una piccola cifra con il numero di notizie.
- **Spento** = senza notizie: modellino grigio scuro opaco, nessuna luce, un po' più piccolo, etichetta attenuata.
- I pianeti con notizie hanno un anello di luce attorno al corpo (viste d'insieme); area di tocco invisibile ≥ 52 px attorno a ogni luogo.
- Il tap risponde sempre: acceso → scheda con le notizie; spento → scheda breve (tipo, stato, «Nessuna notizia recente»); anche sonde e pianeti.
- Lo stato si aggiorna a ogni cambio di filtro (fonti, categorie, «Scelte da Andrea»). Il pulsante **Solo con notizie** nasconde i luoghi spenti. Legenda: «● acceso = ci sono notizie · ○ spento = nessuna notizia».
- Nella vista Terra–Luna i quattro telescopi in L2 hanno un'unica etichetta «L2 · 4 telescopi».

## Telefono (touch)

- **Sensibilità ridotta**: sul touch rotazione, zoom e pan sono molto più lenti che col mouse (rotazione ×0,4, zoom ×0,56) e c'è più smorzamento; da vicino la rotazione è ancora più fine.
  Serve uno spostamento di almeno 10 px prima che la scena inizi a ruotare: un tocco breve non la muove.
- **Tap ≠ trascinamento**: un pin, una sonda o un pianeta si aprono con un tocco (spostamento < 12 px, un solo dito); area di tocco di 52 px attorno ai marcatori.
- **Elenco a «bottom sheet»**: chiuso di default con maniglia e conteggio («Notizie · 33»). Un tocco sulla maniglia lo apre a metà, poi a tutto schermo, poi lo chiude; si può anche trascinare.
  Il globo occupa quasi tutto lo schermo a sheet chiuso; aprendo una scheda (tap su un pin) il sheet va a metà. I filtri sono in righe scorrevoli dentro il sheet; lo scroll del sheet non muove la scena e viceversa.
- Barra in alto compatta (menu «Vai a…» e «⟲ Vista» accanto al titolo, pulsanti dei corpi sotto), rispetta le aree sicure di iPhone (`env(safe-area-inset-*)`) e usa `100dvh`.
- Le notizie generali di un corpo (Luna, Marte, Giove…) hanno un segnaposto a goccia sul bordo del corpo e l'etichetta con icona della categoria + numero; l'icona «Luna, Marte e sonde» è ora un rover.

## Navigazione

- **Zoom continuo**: dalla Terra, rotella indietro (o pizzico sul telefono) → sistema **Terra–Luna** (con L2) → **Sistema Solare interno** (Sole…Marte, fascia
  principale) → **Sistema Solare completo** (fino a Nettuno). Superata una soglia la camera cambia "centro" senza scatti; zoomando in avanti si rientra nel livello.
- **Andare su un corpo**: clic su un pianeta, sulla Luna o su una sonda, oppure rotella avanti / pizzico **puntando** il corpo → volo di camera ad arco fino a lì.
- **Scorciatoie**: pulsanti Terra · Luna · Marte · L2 · Sistema, menu «Vai a…» (Sole…Nettuno, livelli, con numero di notizie), briciole in basso a sinistra
  (Terra › Terra–Luna › Sistema interno › Sistema completo), «⟲ Vista».
- **Scale stilizzate**: distanze e dimensioni non sono reali (con le distanze vere i pianeti sarebbero invisibili). Le posizioni dei pianeti sono calcolate
  per la data di oggi da longitudini medie (orbite circolari); la Luna con la longitudine media; **le sonde sono in posizione indicativa**.
- **Prestazioni**: un solo mondo con `logarithmicDepthBuffer` (niente sfarfallio da 0,01 a 1500 unità); i terreni dettagliati di Luna e Marte si costruiscono
  solo alla prima visita (prima c'è un proxy leggero); cintura di asteroidi in un unico InstancedMesh; su cellulare geometria ridotta e pixel-ratio ≤ 1,5.

## Corpi e missioni (stato verificato al 3 dicembre 2026, campo `stato` + `source` in `data/places.json`)

| Corpo / sonda | Stato | Fonte |
|---|---|---|
| Mercurio · BepiColombo | In orbita dal 21 nov 2026 (inserimento interrotto da un problema software: orbita di 75 h invece di 58 h); separazione MPO–Mio 9–10 dic 2026; scienza da aprile 2027 | ESA 23 nov 2026; JAXA/ISAS 27 nov 2026 |
| Venere | Nessun orbiter attivo (Akatsuki terminata); Solar Orbiter la sorvola il 24 dic 2026 | ESA |
| Giove · Juno | In orbita dal 2016, seconda estensione fino a set 2028 (perigiovio 89 il 13 nov 2026, 90 il 16 dic) | NASA/JPL; stato aggiornato da Wikipedia (la pagina NASA riporta ancora la vecchia fine) |
| JUICE (in viaggio) | Verso Giove (arrivo luglio 2031); flyby della Terra 28 set 2026, ultimo a gen 2029 | ESA |
| Europa Clipper (in viaggio) | Flyby della Terra il 3 dic 2026; arrivo a Giove aprile 2030 | NASA/JPL |
| Saturno | Nessuna missione attiva (Cassini finita nel 2017); Dragonfly per Titano in preparazione | NASA |
| Sole · Parker Solar Probe | Attiva (missione estesa); perielio 28 nov–6 dic 2026 | NASA |
| Sole · Solar Orbiter | Attiva; flyby di Venere 24 dic 2026 | ESA |
| Psyche | Verso l'asteroide Psyche (flyby di Marte 15 mag 2026, arrivo 2029) | NASA |
| Lucy | Nella regione dei Troiani L4 di Giove (ott 2026); flyby di Eurybates/Queta 11 ago 2027 | NASA |
| Hera | Arrivata a Didymos–Dimorphos il 4 nov 2026, caratterizzazione iniziale | ESA |
| OSIRIS-APEX | Verso Apophis (arrivo 2029) | NASA |
| Hayabusa2# | Flyby di Torifune 5 lug 2026; 1998 KY26 nel 2031 | JAXA |
| Tianwen-2 | Presso Kamoʻoalewa (quasi-satellite della Terra) da luglio 2026 | CNSA via SpaceNews/Wikipedia |

Restano Luna (27 luoghi), Marte (18), L2 (JWST, Euclid, Spektr-RG, Roman, Gaia dismesso) e Terra (38 + ISS, Tiangong, Hubble) della v3.
Nella vista di un pianeta il pannello mostra il riquadro **«Missioni a …»** con stato e fonte.

## Fonti delle notizie: solo Astrospace + comunicati NASA ed ESA

| Fonte | Feed RSS | CORS (lettura diretta dal browser) |
|---|---|---|
| Astrospace | `https://www.astrospace.it/feed/` (+ `?paged=2`, `?paged=3` → ultimi 30) | **No** |
| NASA (comunicati) | `https://www.nasa.gov/news-release/feed/` | Sì (`Access-Control-Allow-Origin: *`) |
| ESA (ultime notizie) | `https://www.esa.int/rss/latest-news-homepage.rss` | **No** |

Siccome due feed su tre non sono leggibili dal browser su GitHub Pages, i feed li legge **`tools/build-news.mjs`** (Node 18+, nessuna dipendenza) che scrive
**`data/news.json`**: la pagina legge solo quel file. Lo script è pensato per girare in una **GitHub Action pianificata**
(`.github/workflows/aggiorna-notizie.yml`, gratis): **ora non è attiva** (solo avvio manuale); per attivarla ogni 30 minuti basta togliere il commento a `schedule`.
Fa commit solo se ci sono notizie nuove; se una fonte non risponde tiene le sue notizie precedenti.
Spaceflight News API non è più usata (non contiene Astrospace; un'unica pipeline è più semplice).

**Diritti**: per ogni notizia solo titolo, estratto breve (≤ 260 caratteri), immagine **solo se presente nel feed** e link all'originale («Leggi su Astrospace/NASA/ESA»).
Ogni notizia ha il badge della fonte (Astrospace arancio, NASA blu, ESA azzurro) e i filtri per fonte nel pannello.

### Categorie (assegnate in automatico)
Starship e test · Lanci · Stazioni e astronauti · Luna, Marte e sonde · Scienza e telescopi · Industria e aziende · Altro.

**Regola:** si cercano parole chiave (parole intere; `*` = prefisso, es. `launch*`) in titolo e summary.
Ogni parola chiave trovata nel **titolo** vale 3 punti, nel **summary** 1 punto. Vince la categoria con più punti;
a parità, quella più in alto nell'elenco sopra. Sotto i 2 punti → «Altro». Le parole chiave sono in `js/categories.js`
(basta aggiungerne o toglierne). Per una notizia curata si può forzare la categoria col campo `categoria`.

### Geolocalizzazione
Titolo e summary vengono confrontati con le parole chiave di `data/places.json`; vince la parola chiave più lunga
e un match nel titolo batte uno nel summary. Nessun match → la notizia resta solo nell'elenco («Non geolocalizzata»).
I luoghi a meno di 0,6° l'uno dall'altro (es. LC-39A e SLC-40) sono raggruppati in un solo marcatore con badge col numero di notizie.


## Luoghi

### Luoghi per corpo (coordinate in `data/places.json`, campo `source` per ciascuno)
- **Luna (27)**: Apollo 11 · Mare Tranquillitatis, Apollo 12 · Oceanus Procellarum, Apollo 14 · Fra Mauro, Apollo 15 · Hadley–Apennine, Apollo 16 · Descartes, Apollo 17 · Taurus–Littrow, Chang'e 3 · Mare Imbrium, Chang'e 4 · cratere Von Kármán, Chang'e 5 · Oceanus Procellarum, Chang'e 6 · bacino Apollo, Chandrayaan-3 · Shiv Shakti, SLIM, IM-1 Odysseus · Malapert A, IM-2 Athena · Mons Mouton, Blue Ghost 1 · Mare Crisium, Hakuto-R M1 · cratere Atlas, Hakuto-R M2 · Mare Frigoris, Haworth, Malapert Massif, Mons Mouton, Nobile, de Gerlache, Cabeus, Shackleton, Faustini, Polo sud lunare. Fonte: coordinate delle voci Wikipedia (campo `coordinates` via API, ricontrollate il 3 dic 2026), Apollo 11 da NASA/LROC; i candidati Artemis sono i crateri/rilievi dell'elenco NASA del 28 ott 2024 (la regione vera è un’area di ~15 km lì vicino).
- **Marte (18)**: Jezero · Perseverance e Ingenuity, Gale · Curiosity, Utopia Planitia · Zhurong, Elysium Planitia · InSight, Meridiani Planum · Opportunity, Gusev · Spirit, Chryse Planitia · Viking 1, Utopia Planitia · Viking 2, Ares Vallis · Mars Pathfinder, Vastitas Borealis · Phoenix, Olympus Mons, Valles Marineris, Hellas Planitia, Arcadia Planitia AP-1, Arcadia Planitia AP-9, Erebus Montes EM-16, Phlegra Montes PM-1. Fonte: Wikipedia/NASA (longitudini convertite in -180…180). I 4 candidati Starship vengono da Golombek et al., LPSC 2021, abstract 2420, Tabella 1 (siti prioritari studiati, non una decisione).
- **L2 (6)**: JWST, Euclid, Spektr-RG, Nancy Grace Roman, Gaia, Punto L2 Sole–Terra. Posizioni schematiche; stato (attivo/dismesso/in arrivo) da ESA, NASA, IKI e Wikipedia «List of objects at Lagrange points».
- **Orbita terrestre (3)**: ISS, Tiangong, Hubble. **Terra (38)**: complessi di lancio, sedi e centri di ricerca (Launch Library 2 dove disponibile; 15 sedi hanno coordinate approssimative e sono segnate come tali nel campo `source`).

### Parole chiave (italiano e inglese) e falsi positivi
Ogni luogo ha `keywords` in italiano e inglese (Luna/lunare/allunaggio, Marte/marziano/pianeta rosso, Stazione Spaziale Internazionale, Mercurio, Giove, Sole…; per le categorie lancio/razzo/decollo, equipaggio, sonda, telescopio, contratto…). Regole in `js/geolocate.js`:
1. vince la parola chiave più lunga; un match nel titolo batte uno nel summary;
2. i luoghi **generici** (Luna, Marte) pesano meno di un sito preciso: «Curiosity su Marte» va a Gale, non a Marte;
3. a parità vince ciò che compare prima nel testo;
4. `exclude`: frasi che scartano un luogo, es. per la Luna «Jupiter's moon», «Europa», «Artemis II», «Artemis Accords», «full moon», «VAB», «wet dress»; per Marte «Mars Inc», «Bruno Mars». Quindi **Artemis II** (lancio dalla Terra + sorvolo senza atterraggio) non finisce su un sito lunare e resta alla Terra se nel testo c'è il sito di lancio;
5. `title_only`: per nomi comuni (Roman, Gaia, Lucy, Parker, JUICE) conta solo il titolo;
6. i corpi generici (Sole, Mercurio, Giove…) dal solo estratto servono almeno 2 menzioni e non contano i tag del feed; esclusioni tipo «luna di miele», «pannelli solari», «Saturn V», «campo di Marte», «Europa Clipper» (non è la luna «Europa»).
`node tools/check-live.mjs` stampa, su `data/news.json`, i conteggi per fonte e per corpo e le notizie fuori dalla Terra per controllare i falsi positivi.

## Aggiungere una notizia curata

1. Apri `data/curated-news.json` (anche da GitHub, con la matita «Edit»).
2. Aggiungi un blocco alla lista, **con la virgola tra un blocco e l'altro**:

```json
{
  "id": "starship-volo-16",
  "titolo": "Il mio commento sul Flight 16",
  "testo": "Due righe di contesto o commento.",
  "link": "https://esempio.it/articolo",
  "data": "2026-12-03T21:00:00+01:00",
  "luogo": "starbase",
  "categoria": "starship",
  "in_evidenza": true
}
```

- **corpo** (facoltativo): `terra`, `luna`, `marte`, `l2`, `mercurio`, `venere`, `giove`, `saturno`, `urano`, `nettuno`, `sole`. Se c'è `luogo`, il corpo è quello del luogo (se non coincidono vale il luogo e c'è un avviso in console).
  Con `lat`/`lon` dice su quale corpo vanno le coordinate (senza `corpo`: Terra). Con solo `corpo` (niente luogo né coordinate) la notizia va nel marcatore generico del corpo (Luna, Marte) o nel punto L2.
- **luogo**: l'`id` di un luogo in `data/places.json` (es. `starbase`, `lc39a`, `apollo11`, `shackleton`, `jezero`, `gale`, `jwst-l2`, `euclid`). In alternativa
  usa coordinate libere: `"lat": 41.9028, "lon": 12.4964, "nome_luogo": "Roma"` (senza `luogo`); per Luna/Marte aggiungi `"corpo": "luna"` / `"marte"`, longitudine **est positiva** da -180 a 180
  (le longitudini di Marte in 0–360 vanno convertite sottraendo 360 se > 180). Le coordinate libere non sono supportate su L2 (usa `luogo`).
  Usa o `luogo` o `lat`/`lon`, non entrambi (lo schema lo segnala).
- **categoria** (facoltativa): `starship`, `lancio`, `stazioni`, `esplorazione`, `scienza`, `industria`, `altro`. Se manca, viene dedotta da titolo e testo.
- **immagine** (facoltativa): URL di un'immagine di cui hai i diritti.
- **in_evidenza**: `true` = in cima alla lista, prima delle altre curate.
- **data**: formato ISO con fuso (`+01:00` inverno, `+02:00` estate in Italia).
- **id**: breve, unico, senza spazi. `"esempio": true` mette il bollino «Esempio» (utile in prova, da togliere sulle notizie vere).

Le notizie curate hanno il badge dorato «Scelta da Andrea», stanno in cima all'elenco e hanno un anello dorato sulla mappa.
Il file pubblicato, `data/curated-news.json`, è un array vuoto: aggiungi i blocchi lì (con la virgola tra uno e l'altro).
Lo schema (`data/curated-news.schema.json`, JSON Schema draft-07) descrive tutti i campi e si può usare in VS Code (`"$schema"` o associazione in settings) per avere suggerimenti e controlli.
Errori (luogo inesistente, `corpo` sbagliato, data non valida) non rompono la pagina: compaiono come avvisi nella console del browser.


## Strumenti (in `tools/`)
- `node tools/build-news.mjs` — scarica i feed e rigenera `data/news.json` (lo stesso comando della GitHub Action).
- `node tools/check-live.mjs [--tutto]` — conteggi per fonte/corpo e controllo dei falsi positivi su `data/news.json`.
- `tools/test-scenes.mjs` (pulsanti + zoom continuo con la rotella), `tools/screenshot.mjs`, `tools/test-ui.mjs` — prove con `puppeteer-core` + Chrome.

Sito: https://andrydiurs.github.io/arcadia/ · repository: https://github.com/andrydiurs/arcadia

Per attivare l'aggiornamento automatico delle notizie (ogni 30 minuti) togli il commento a `schedule` in `.github/workflows/aggiorna-notizie.yml`.

## Zoom: rotella, pinch e gesture

- La rotella e il pinch del trackpad (ctrl+rotella su Chrome/Firefox, `gesture*` su Safari macOS) non zoomano mai la pagina: `bindZoomGuards()` in `js/app.js` intercetta `wheel` in fase di cattura (non passivo) su tutta la mappa e sugli overlay, anche durante i cambi di scena e ai limiti di zoom. Le liste dei menu scorrono normalmente, ma il ctrl+rotella è bloccato anche lì.
- Durante un cambio di livello (es. «Sistema completo» → «Sistema interno» → Terra) lo zoom in arrivo viene messo in coda e applicato appena il volo finisce.
- iPhone: `maximum-scale=1`, `touch-action: none` sul canvas, `pan-x pan-y` sul resto e blocco dei gesti a due dita fuori dai menu.
