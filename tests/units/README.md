# Gurelių slėnis · Pasirinkite būstą

## Vietinė peržiūra

Iš saugyklos šakninio katalogo paleiskite

```sh
python3 build.py --units-preview ../units-preview.html
python3 build.py --units-preview ../units-preview.html --check
```

Atverkite `../units-preview.html` naršyklėje. Pasirinkite **Mūsų projektai → Gurelių slėnis → Pasirinkite būstą**. Tiesioginė nuoroda baigiasi `units-preview.html#projektai/gureliu-slenis`. Failą galima perkelti atskirai. Serverio nereikia.

Įprasta komanda `python3 build.py` kuria `index.html` be šios funkcijos. Peržiūrai skirtas failas neįtraukiamas į saugyklą. Pasirinkimas išlieka užvėrus kontaktus ir grįžus į projektą tame pačiame dokumente. Atnaujinus puslapį pasirinkimas neišsaugomas.

## KR45-1

Bendram bandymui naudokite atskirą laikiną šaltinių kopiją. Joje prie W1 failų pridėkite tik parengtus kitų autorių katalogus ir paleiskite tą pačią peržiūros komandą.

- `src/plans/kr45-1.json` pateikia abiejų aukštų patalpas. Įrašai su nežinomu plotu rodomi be ploto. Kitų būstų planai nerodomi.
- `src/plans/plans.js` ir `plans.css` pateikia 2D planą per `window.GEPlans`.
- `src/model/model.js` ir `model.css` pateikia 3D vaizdą per `window.GEModel`.

Modulio sąsaja yra `mount(root, data, {level, onRoomSelect})`, grąžinanti `{setLevel, destroy}`. Jei modulis negali pradėti darbo, jis turi grąžinti `null` arba mesti klaidą. Jei nėra duomenų, rodomas pranešimas. Jei yra tik duomenys, lieka patalpų sąrašas.

## Automatiniai bandymai

Reikia Python 3, Node.js, Playwright ir Chromium. Jei Playwright neįdiegtas, paleiskite `npm install --no-save --package-lock=false playwright`, tada `npx playwright install chromium`. Vietoje atsisiųstos naršyklės galima naudoti sistemos Chromium, nustačius `CHROMIUM=/usr/bin/chromium`.

```sh
python3 build.py --check
node tests/driver.cjs
node tests/navigation.cjs
node tests/units/selector.cjs
```

Navigacijos testui reikia ir `@napi-rs/canvas` (žr. pagrindinį README). Naujas testas kuria atskirą laikiną kopiją, patikrina peržiūrą be duomenų ir išbando modulių sąsają su sintetiniais duomenimis. Nustačius `GE_SCREENSHOTS=tests/units` atnaujinami 360 ir 1440 px vaizdai be sintetinių duomenų.
