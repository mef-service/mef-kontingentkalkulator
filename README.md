# Kontingentkalkulator for MEF

Kalkulator der en bedrift skriver inn det innberettede beløpet sitt og ser hva MEF-medlemskapet koster: gruppe, årsavgift til MEF, serviceavgift til MEF Service AS, mva og beløpet for neste halvårsfaktura.

Siden er laget for mobil først, fordi regionsjefene viser den på telefonen. Beløpene er veiledende.

## Slik er den bygget

En statisk side uten byggesteg, uten backend og uten innlogging. Beløpet som skrives inn, blir i nettleseren og sendes ikke noe sted.

| Fil | Innhold |
|---|---|
| `index.html` | Siden: oppsett, stil, utskriftsversjon og koden som kobler skjema og resultat |
| `favicon.ico`, `favicon-32.png`, `apple-touch-icon.png` | Fane-ikon og ikon på hjemskjerm: tannhjulet fra MEF-logoen |
| `data/kontingenttabeller.js` | Kontingenttabellene, én per periode |
| `src/kontingent.js` | Reglene som rene funksjoner: beløp, gruppe, avgifter, halvår og valg av tabell |
| `src/format.js` | Tallformat og teksten til «Kopier resultat» |
| `test/kontingent.test.js` | Enhetstester |
| `test/vercel.test.js` | Tester at `vercel.json` har noindex og riktig omdirigering |
| `vercel.json` | Sender `X-Robots-Tag: noindex` på alle filer og omdirigerer fra vercel.app |
| `package.json` | Bare for å kjøre testene. Ingen avhengigheter |

## Kjøre lokalt

Data og regler lastes som JavaScript-moduler, så siden må åpnes via en webserver. Det holder ikke å dobbeltklikke på `index.html`.

```bash
python3 -m http.server 8000
```

Åpne deretter http://localhost:8000.

## Tester

Testene bruker testløperen som er innebygd i Node (versjon 20 eller nyere). Ingenting må installeres.

```bash
npm test
```

## Legge til neste kontingenttabell

Ny tabell legges inn hver juni, før den gjelder fra 1. juli.

1. Hent grupper og serviceavgift fra kontingentproduktene i Dynamics, og laveste og høyeste årsavgift fra vedtektene. Disse kan bli indeksregulert fra 1.7.2027. Kontingentbrevets tabell er et bilde, og årsavgiften i den er bare et anslag. Bruk den som kontroll, rad for rad.
2. Åpne `data/kontingenttabeller.js` og legg til et nytt objekt i lista. Kopier gjerne det forrige og endre verdiene.
3. Kjør `npm test`. Testene sjekker at halvårene henger sammen med gyldighetsperioden, at gruppene starter på 0 og stiger, og at ingen tabeller overlapper.
4. Lag en PR og kontroller forhåndsvisningen.

Ingen annen kode må endres. Datoer, lønnsår, satser og tekstene på siden hentes fra tabellen.

Feltene i en tabell:

| Felt | Eksempel | Forklaring |
|---|---|---|
| `gyldigFra`, `gyldigTil` | `"2026-07-01"`, `"2027-06-30"` | Første og siste dag tabellen gjelder |
| `lonnsaar` | `2025` | Året det innberettede beløpet gjelder |
| `aarsavgiftMin`, `aarsavgiftMaks` | `9_000`, `19_350` | Laveste og høyeste årsavgift til MEF |
| `mvaProsent` | `25` | Mva på serviceavgiften |
| `halvaar` | `{ navn: "1. halvår 2027", start: "2027-01-01", dager: 181 }` | Fakturaperiodene |
| `kilde` | `"Kontingentbrev 27.11.2026"` | Hvor satsene kommer fra |
| `grupper` | `{ gruppe: 16, fra: 21_161_001, serviceavgift: 61_550 }` | «Til og med» er neste gruppes «fra» minus 1. Siste gruppe har ingen øvre grense |

## Regler

1. Inndata er bedriftens innberettede beløp i lønnsåret, i hele kroner: lønn og andre ytelser som er grunnlag for arbeidsgiveravgift i a-meldingen, uten tilskudd og premier til pensjon. Det er ikke det samme som lønn. Firmabil og andre naturalytelser, og kilometergodtgjørelse og diett over skattefri sats, er med. Mellomrom og punktum godtas som tusenskille, og desimaler kuttes. I koden heter tallet fortsatt `lonn`.
2. Gruppen er den høyeste gruppen der «fra og med» er mindre enn eller lik beløpet.
3. Årsavgift til MEF er 0,2 % av beløpet, men minst og høyst beløpene i tabellen. Den avrundes til hele kroner og har ikke mva. Slik regner Dynamics når fakturaene lages, bekreftet av økonomi 4.12.2026.
4. Serviceavgift til MEF Service AS er gruppens beløp, med mva i tillegg.
5. Kontingent per år uten mva er årsavgift pluss serviceavgift.
6. Hvert halvår regnes hver avgift for seg: årsbeløp × dager / 365, avrundet til hele kroner. Mva er satsen av det avrundede halvårsbeløpet for serviceavgiften. Fakturasummen for serviceavgiften avrundes til hele kroner.
7. Avrundingen er vanlig (0,5 opp). Alt regnes med heltall i kroner og øre, så det blir ingen flyttallsfeil.
8. Innmelding midt i et halvår regnes per dag. Kalkulatoren viser hele halvår og nevner dette i en tekst.
9. Lokalkontingent til avdelingen fastsettes av avdelingens årsmøte og faktureres én gang i året, sammen med årsavgiften for 2. halvår. Den er ikke med i beregningen, bare i en tekst.

### Hvilken tabell og hvilket halvår vises

Fakturaen sendes i forkant, så kalkulatoren viser halvåret som inneholder datoen 45 dager fram i tid.

- Ligger det halvåret i en tabell som er lagt inn, bruker hele kalkulatoren den tabellen: lønnsår, satser og halvår. Det betyr at kalkulatoren bytter til neste tabell 45 dager før den trer i kraft.
- Er halvåret ikke lagt inn ennå, brukes tabellen som gjelder i dag, med det siste halvåret i den.
- Gjelder ingen tabell i dag, brukes den nyeste tabellen, og siden viser en merknad om at nye satser ikke er lagt inn ennå.

## Publisering

Siden publiseres på Vercel som statiske filer på https://kontingentkalkulator.mef.no. `package.json` har ikke noe byggeskript, så Vercel serverer filene direkte.

Siden skal ikke indekseres av søkemotorer. Det er sikret både med `<meta name="robots" content="noindex, nofollow">` og med `X-Robots-Tag` i `vercel.json`.

Vercel Web Analytics teller sidevisninger og klikk på «Kopier resultat», «Skriv ut», «Vis tabellen» og «Hvor finner jeg tallet?». «Vis tabellen» og «Hvor finner jeg tallet?» telles når de åpnes. Beløp og gruppe sendes ikke med.

### Omdirigering fra vercel.app

`vercel.json` sender alle besøk på `mef-kontingentkalkulator.vercel.app` videre til samme sti på https://kontingentkalkulator.mef.no. Regelen gjelder bare den verten (`has` med `type: "host"`), så forhåndsvisninger og andre Vercel-adresser blir ikke omdirigert.

Omdirigeringen er midlertidig (`"permanent": false`, statuskode 307). For å gjøre den permanent (308), sett `"permanent": true` og oppdater testen i `test/vercel.test.js`.
