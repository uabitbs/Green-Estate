# KR45-1 · Schematiškas 3D vaizdas

[Kompiuteris](demo-1440.png) · [Telefonas](demo-390.png) · [Visas sienų aukštis](demo-walls.png)

Visose trijose iliustracijose matomas **išgalvotas dviejų aukštų planas** iš `tests/model/fixture.js`. Nenaudokite jo projekto puslapyje.

## Vietinė demonstracija

Atsisiųskite šaką ir atverkite [demo.html](demo.html) naršyklėje su „WebGL“. Išsaugokite katalogų struktūrą. Jei reikia vieno perkeliamo failo, iš saugyklos šaknies vykdykite

```sh
node tests/model/standalone.cjs > ../model-demo.html
```

Serverio ir interneto ryšio nereikia. Vilkite vaizdą horizontaliai arba vertikaliai, keiskite mastelį ratuku arba dviem pirštais. Padidintą vaizdą stumkite dviem pirštais arba vilkite laikydami Shift. Paspauskite patalpą, numerį arba pavadinimą. Klavišu Tab pasiekite mygtukus ir drobę. Drobėje veikia rodyklės, +, − ir Home. Vaizdas atnaujinamas tik pasikeitus būsenai ar dydžiui, be inercijos ir automatinių animacijų.

## W1 sąsaja

Į peržiūros HTML įtraukite tik `src/model/model.css` ir `src/model/model.js`. Modulis nenaudoja CDN, išorinių bibliotekų ir tinklo užklausų. JS užima 23 722 B, CSS – 5 737 B, abu kartu apie 9,6 kB su gzip. Papildomų bibliotekų licencijų nėra.

```js
const instance = window.GEModel.mount(root, data, {
  level: 1,
  onRoomSelect: selectRoom,
  onUnavailable: show2D
});
if (!instance) show2D();
// Pasirinkus kitą aukštą
instance?.setLevel(2);
// Užvėrus vaizdą
instance?.destroy();
```

- Pateikite išnagrinėtą W2 JSON objektą. Jei trūksta duomenų arba „WebGL“, `mount` grąžina `null` ir palieka ankstesnį turinį. Praradęs grafikos kontekstą modulis atlaisvina išteklius ir kviečia neprivalomą `onUnavailable`. Jei jo nėra, parodo pranešimą.
- Kai perduodamas `level`, aukštą valdo išorinis jungiklis. Nenurodžius `level` arba pateikus `onLevelChange(level)`, rodomi ir vidiniai aukštų mygtukai. `setLevel` išlaiko kamerą ir išvalo ankstesnio aukšto pasirinkimą. `onRoomSelect(id)` perduoda originalų eilutės tipo ID.
- Abu aukštai naudoja tą pačią koordinačių sistemą milimetrais. Patalpų daugiakampiai turi būti paprasti, be skylių ir nesikartojančiu pirmu tašku. Iki 255 patalpų aukšte. Patalpų plotai ir apdaila neatkuriami. Laiptų linijos rodomos pagal papildomus W2 laukus, laiptų aukštis nemodeliuojamas.
- Angų pradžia matuojama nuo sienos `from` link `to`. Įėjimai be sienos paliekami atviri. Demonstruojami aukščiai milimetrais yra sąlyginiai. Sienos 2700, durys 2100, langų apačia 800, viršus 2200, pjūvis 1250. Visas angas su sąramomis galima apžiūrėti įjungus visą sienų aukštį.

## Patikra

Geometrijos testui pakanka Node.js. Naršyklės testui reikia Playwright ir Chromium. Nustatykite `CHROMIUM`, jei naudojate sistemos naršyklę. Ekrano vaizdus galima atnaujinti nustačius `GE_SCREENSHOTS=docs/model`. Jie visada daromi prieš įkeliant išorinius duomenis.

```sh
node tests/model/geometry.cjs
CHROMIUM=/usr/bin/chromium node tests/model/viewer.cjs
```

W2 duomenis tikrinkite atskirai. Iš saugyklos šaknies, turėdami atitinkamą W2 komitą, vykdykite

```sh
git show eb9e17e6ca1bee1a9e98a3264ae2ff9a545b39ec:src/plans/kr45-1.json > ../w2-plan.json
node tests/model/geometry.cjs ../w2-plan.json
CHROMIUM=/usr/bin/chromium node tests/model/viewer.cjs ../w2-plan.json
```

Patikrinti abiejų aukštų 4 ir 6 patalpų poligonai, 20 sienų, 18 angų ir pasirinkimo įvykiai. Laikinoje W1 `039d3a8` peržiūroje 360 ir 1440 px pločiu patikrintas aukštų perjungimas, pažymėjimas bendrame sąraše bei užvėrimas pakeitus būstą. Šie bandymai tikrina sąsają ir geometrijos atvaizdavimą. Matmenų atitiktį originaliam brėžiniui tikrina W2.
