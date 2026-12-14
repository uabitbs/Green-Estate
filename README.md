# Green Estate

„Green Estate“ svetainė lietuvių kalba. Paspaudus **Mūsų projektai**, kamera pro šviečiantį kubą priartėja prie „Gurelių slėnio“ panoramos. Kompiuteryje užvedus pelę vaizdas švelniai priartėja. Telefone vieno palietimo pakanka kvartalo puslapiui atverti.

[Peržiūrėti perėjimus kompiuteryje ir telefone](docs/transition.mp4) · [Telefono ekrano vaizdai](docs/mobile.jpg)

![Pradinis puslapis, panorama ir kvartalo puslapis](docs/preview.jpg)

## Kaip atidaryti

Atsisiųskite [index.html](index.html) per „Download raw file“ ir atidarykite naršyklėje. Visi paveikslai, šriftai ir kodas įtraukti į šį failą. Serverio, tinklo ryšio ir papildomų paketų nereikia.

- `index.html#projektai` atveria panoramą. Mygtukas **Grįžti** grąžina į pradžią.
- `index.html#projektai/gureliu-slenis` atveria kvartalo puslapį. **Mūsų projektai** grąžina į panoramą, o logotipas – į pradžią. Veikia naršyklės istorija ir tiesioginės nuorodos.
- Galerijoje pasirinkite miniatiūrą arba naudokite rodyklių klavišus. Paspaudę didžiąją nuotrauką ją padidinsite. **Esc** užveria dialogą arba grąžina vienu lygiu atgal.
- Animaciją galima pristabdyti. Atsižvelgiama į įrenginio judesio mažinimo nuostatą.

## Kaip keisti projektus

Redaguokite [src/projects.json](src/projects.json). Masyvo tvarka lemia portalų eiliškumą. Po kiekvieno pakeitimo paleiskite `python3 build.py` ir kartu su šaltiniais išsaugokite atnaujintą `index.html`. Surinkimui naudojama tik standartinė „Python“ biblioteka.

1. Nukopijuokite projekto įrašą. Suteikite unikalų `slug` iš mažųjų lotyniškų raidžių, skaitmenų ir brūkšnelių. Jis tampa nuorodos `#projektai/<slug>` dalimi. Pirmiausia nustatykite `status` į `draft`.
2. Įrašykite patvirtintus `title`, `category`, `description` ir `location`. Atnaujinkite nuotraukų šaltinį `credit`. Anksčiau patvirtinti vektoriniai užrašai parenkami pagal tekstą iš `src/lettering.json`. Naujiems pavadinimams naudojamas įtrauktas šriftas.
3. Nuotraukas įkelkite į `assets/`. Kiekvienam `photos` įrašui nurodykite `file` (failo vardą su JPG, PNG, WebP arba AVIF plėtiniu), `size` (plotį ir aukštį pikseliais) ir `alt` (vaizdo aprašą). Keisdami nuotrauką atnaujinkite ir jos matmenis bei aprašą. Pirma nuotrauka naudojama panoramoje. Projekto `focus` parenka horizontalią iškarpos vietą nuo 0 (kairė) iki 1 (dešinė).
4. Keiskite `status` pagal lentelę. HTML keisti nereikia.

| Būsena | Kas rodoma |
| --- | --- |
| `draft` | Įrašas, jo užrašai ir vaizdai neįtraukiami į galutinį failą. Taip saugomi „Sklypas verslui“ ir „Sklypas namams“. |
| `active` | Vienas platus portalas arba du ar trys išsiplečiantys portalai. Kai jų keli, pirmas palietimas išplečia, antras atveria puslapį. |
| `completed` | Tik patvirtintiems užbaigtiems projektams su nuotraukomis. Galima pridėti `year` ir nuotraukų `title`. Kai tokių įrašų nėra, archyvas paslėptas. |

Vienu metu turi būti nuo vieno iki trijų aktyvių projektų. Keičiant paskutinio aktyvaus projekto būseną reikia aktyvuoti kitą.

## Kontaktai ir pasirengimas skelbti

[src/contacts.json](src/contacts.json) saugomi vieši „Green Estate“ UAB kontaktai ir rekvizitai. **Susisiekti** pradiniame ir kvartalo puslapiuose atveria skiltį **Kontaktai**. Joje galima skambinti arba rašyti el. laišką. Svetainė užklausų nesiunčia.

Telefoną (`phone`) ir banko sąskaitą (`iban`) įrašykite be tarpų. Skiltyje taip pat rodomi el. paštas (`email`), įmonės adresas (`address`), įmonės kodas (`companyCode`) ir PVM mokėtojo kodas (`vatCode`). Pakeitę duomenis paleiskite `python3 build.py` ir patikrinkite `python3 build.py --check`.

Prieš skelbiant reikia patvirtinti abiejų nuotraukų naudojimo teises („Aruodas.lt“, skelbimas Nr. 2-1800552) arba pateikti kitas nuotraukas. Prieš aktyvuojant sklypus reikia pakeisti laikinas iliustracijas ir patvirtinti jų aprašus bei vietas.

## Šaltiniai ir dizaino medžiaga

| Failai | Paskirtis |
| --- | --- |
| `src/index.html.in`, `src/site.css`, `src/menu.js` | HTML šablonas, išdėstymas, meniu ir dialogai |
| `src/foliage.js`, `src/sunlight.js`, `src/flight.js` | Lapijos judėjimas, apšvietimas ir kameros judėjimas |
| `src/navigation.js` | Nuorodos, istorija ir perėjimai |
| `src/portals.js`, `src/projects.js` | Portalų išdėstymas, projekto puslapis, galerija ir archyvas |

Demonstracijos yra atskiri failai ir surenkant svetainę nekinta.

- [Archyvo demonstracija](examples/archive.html) su pavyzdiniais įrašais
- [Trys „Gurelių slėnio“ puslapio variantai](examples/gureliu-slenis.html)
- [Pradinio puslapio eskizai 01–18](docs/home-concepts.jpg)
- [Projektų puslapio eskizai A–R](docs/project-concepts.jpg)

## Patikra

- `python3 build.py --check` patikrina, ar rezultatas sutampa su šaltiniais.
- `node tests/driver.cjs` patikrina juodraščių filtravimą, archyvą ir vieno, dviejų bei trijų projektų sąveiką devynių dydžių ekranuose.
- `node tests/navigation.cjs` patikrina perėjimą abiem kryptimis, nuorodas, meniu, klavišus ir sumažinto judesio režimą. Tik šiam testui naudojamas `@napi-rs/canvas` (išbandyta su 0.1.100).

Testai imituoja naršyklės įvykius. Šriftų licencijos pateiktos [Manrope](src/OFL-Manrope.txt) ir [DM Sans](src/OFL-DM-Sans.txt) failuose.
