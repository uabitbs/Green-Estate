# Green Estate

Interaktyvus „Green Estate“ svetainės prototipas lietuvių kalba. Pagrindiniame puslapyje juda ąžuolo lapai ir saulės spinduliai. Paspaudus **Mūsų projektai**, kamera priartėja prie medžio ir pro šviečiantį kubą patenkama į trijų projektų panoramą. Mygtukas **Grįžti** veda atgal.

[Peržiūrėti animaciją kompiuteryje ir telefone](docs/transition.mp4)

![Pradinis puslapis ir projektų panorama](docs/preview.jpg)

## Kaip atidaryti

Atsisiųskite [index.html](index.html) per „Download raw file“ ir atidarykite naršyklėje. Visi paveikslai, šriftai ir kodas įtraukti į šį failą. Serverio, tinklo ryšio ir papildomų paketų nereikia.

Užvedus pelę ant projekto, jo vaizdas išsiplečia. Telefone pirmas palietimas išplečia vaizdą, antras atidaro nuotrauką. Animaciją galima pristabdyti. Taip pat atsižvelgiama į įrenginio judesio mažinimo nuostatą.

## Turinys

- **Gurelių slėnis** – gyvenamųjų namų kvartalas.
- **Sklypas verslui** ir **Sklypas namams** – projektų kortelės su laikinomis iliustracijomis.
- Užbaigtų projektų archyvas paslėptas, kol nėra patvirtintų įrašų. Kontaktiniai duomenys dar nepateikti.

Prieš skelbiant svetainę reikia patikrinti nuotraukų naudojimo teises, pakeisti laikinas iliustracijas ir patvirtinti informaciją apie projektus bei kontaktus.

## Dizaino medžiaga

Šie pavyzdžiai atskirti nuo pagrindinio puslapio.

- [Archyvo demonstracija](examples/archive.html) su pavyzdiniais įrašais
- [Trys „Gurelių slėnio“ puslapio variantai](examples/gureliu-slenis.html)
- [Pradinio puslapio eskizai 01–18](docs/home-concepts.jpg)
- [Projektų puslapio eskizai A–R](docs/project-concepts.jpg)

## Redagavimas

| Failai | Paskirtis |
| --- | --- |
| `src/index.html.in`, `src/site.css`, `src/menu.js` | HTML šablonas, išdėstymas, meniu ir dialogai |
| `src/foliage.js`, `src/sunlight.js` | Lapijos judėjimas ir apšvietimas |
| `src/flight.js`, `src/navigation.js` | Kameros judėjimas, perėjimai ir grįžimas |
| `src/portals.js`, `src/projects.js` | Projektų išdėstymas, sąveika, galerija ir archyvas |
| `src/projects.json`, `src/portals.svg.inc` | Projektų duomenys, vektoriniai užrašai ir pradinis SVG vaizdas |
| `assets/` | Medžio vaizdai, nuotraukos, šriftai ir svetainės piktograma |

Keiskite šaltinius, tada paleiskite `python3 build.py`. Programa iš naujo sukuria `index.html`. Naudojama tik standartinė „Python“ biblioteka. Demonstraciniai HTML failai yra savarankiškos dizaino versijos ir surenkant svetainę nekinta.

Keičiant projektų pavadinimus reikia atnaujinti ir vektorinius užrašus. Keičiant sklypų vaizdus išlaikykite jų proporcijas arba atnaujinkite SVG matmenis.

## Patikra

- `python3 build.py --check` patikrina, ar rezultatas sutampa su šaltiniais.
- `node tests/driver.cjs` patikrina projektų sąveiką devynių dydžių ekranuose.
- `node tests/navigation.cjs` patikrina perėjimą abiem kryptimis, meniu, klavišus ir sumažinto judesio režimą. Tik šiam testui naudojamas `@napi-rs/canvas` (išbandyta su 0.1.100).

Testai imituoja naršyklės įvykius. Šriftų licencijos pateiktos [Manrope](src/OFL-Manrope.txt) ir [DM Sans](src/OFL-DM-Sans.txt) failuose.
