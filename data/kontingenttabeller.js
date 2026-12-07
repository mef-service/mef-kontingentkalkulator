// Kontingenttabeller for MEF-medlemskap.
//
// Ny tabell: legg et nytt objekt til i lista. Kalkulatoren velger selv riktig
// tabell ut fra dagens dato, så ingen annen kode må endres. Kjør `npm test`
// etterpå: testene sjekker at datoer, halvår og grupper henger sammen.
//
// Hent grupper og serviceavgift fra kontingentproduktene i Dynamics, og
// laveste og høyeste årsavgift fra vedtektene. Kontingentbrevets tabell er et
// bilde, og årsavgiften i den er bare et anslag. Bruk den som kontroll.
//
// Feltene:
//   gyldigFra, gyldigTil   Første og siste dag tabellen gjelder (ÅÅÅÅ-MM-DD).
//   lonnsaar               Året det innberettede beløpet gjelder.
//   aarsavgiftMin/-Maks    Laveste og høyeste årsavgift til MEF i kroner.
//   mvaProsent             Mva på serviceavgiften, i hele prosent.
//   halvaar                Fakturaperiodene: navn, startdato og antall dager.
//   kilde                  Hvor satsene kommer fra.
//   grupper                Gruppe, innberettet beløp fra og med (kr) og serviceavgift per år (kr).
//                          «Til og med» er neste gruppes «fra» minus 1.
//                          Siste gruppe har ingen øvre grense.

export const KONTINGENTTABELLER = [
  {
    gyldigFra: "2026-07-01",
    gyldigTil: "2027-06-30",
    lonnsaar: 2025,
    aarsavgiftMin: 9_000,
    aarsavgiftMaks: 19_350,
    mvaProsent: 25,
    halvaar: [
      { navn: "2. halvår 2026", start: "2026-07-01", dager: 184 },
      { navn: "1. halvår 2027", start: "2027-01-01", dager: 181 },
    ],
    kilde: "Kontingentbrev 27.11.2026",
    grupper: [
      { gruppe: 1, fra: 0, serviceavgift: 5_900 },
      { gruppe: 2, fra: 666_001, serviceavgift: 9_650 },
      { gruppe: 3, fra: 1_127_001, serviceavgift: 13_650 },
      { gruppe: 4, fra: 1_723_001, serviceavgift: 18_850 },
      { gruppe: 5, fra: 2_450_001, serviceavgift: 24_050 },
      { gruppe: 6, fra: 3_309_001, serviceavgift: 29_200 },
      { gruppe: 7, fra: 4_367_001, serviceavgift: 33_250 },
      { gruppe: 8, fra: 5_557_001, serviceavgift: 37_400 },
      { gruppe: 9, fra: 6_880_001, serviceavgift: 40_950 },
      { gruppe: 10, fra: 8_338_001, serviceavgift: 43_250 },
      { gruppe: 11, fra: 10_054_001, serviceavgift: 46_800 },
      { gruppe: 12, fra: 11_774_001, serviceavgift: 50_500 },
      { gruppe: 13, fra: 13_757_001, serviceavgift: 53_250 },
      { gruppe: 14, fra: 15_875_001, serviceavgift: 56_000 },
      { gruppe: 15, fra: 17_858_001, serviceavgift: 58_750 },
      { gruppe: 16, fra: 21_161_001, serviceavgift: 61_550 },
      { gruppe: 17, fra: 25_000_001, serviceavgift: 62_950 },
      { gruppe: 18, fra: 29_000_001, serviceavgift: 64_300 },
      { gruppe: 19, fra: 33_000_001, serviceavgift: 65_700 },
      { gruppe: 20, fra: 37_000_001, serviceavgift: 67_100 },
      { gruppe: 21, fra: 41_000_001, serviceavgift: 68_450 },
      { gruppe: 22, fra: 45_000_001, serviceavgift: 69_850 },
      { gruppe: 23, fra: 49_000_001, serviceavgift: 71_250 },
      { gruppe: 24, fra: 53_000_001, serviceavgift: 72_600 },
      { gruppe: 25, fra: 57_000_001, serviceavgift: 73_950 },
      { gruppe: 26, fra: 61_000_001, serviceavgift: 75_350 },
      { gruppe: 27, fra: 65_000_001, serviceavgift: 76_750 },
      { gruppe: 28, fra: 69_000_001, serviceavgift: 78_150 },
      { gruppe: 29, fra: 73_000_001, serviceavgift: 79_500 },
      { gruppe: 30, fra: 77_000_001, serviceavgift: 80_900 },
      { gruppe: 31, fra: 82_000_001, serviceavgift: 82_300 },
      { gruppe: 32, fra: 88_000_001, serviceavgift: 83_650 },
      { gruppe: 33, fra: 94_000_001, serviceavgift: 85_050 },
      { gruppe: 34, fra: 100_000_001, serviceavgift: 86_400 },
      { gruppe: 35, fra: 106_000_001, serviceavgift: 87_800 },
      { gruppe: 36, fra: 112_000_001, serviceavgift: 89_150 },
      { gruppe: 37, fra: 118_000_001, serviceavgift: 90_550 },
      { gruppe: 38, fra: 124_000_001, serviceavgift: 91_950 },
      { gruppe: 39, fra: 130_000_001, serviceavgift: 93_350 },
      { gruppe: 40, fra: 140_000_001, serviceavgift: 94_700 },
      { gruppe: 41, fra: 150_000_001, serviceavgift: 96_100 },
      { gruppe: 42, fra: 160_000_001, serviceavgift: 97_500 },
      { gruppe: 43, fra: 170_000_001, serviceavgift: 98_800 },
      { gruppe: 44, fra: 180_000_001, serviceavgift: 103_950 },
      { gruppe: 45, fra: 200_000_001, serviceavgift: 109_100 },
      { gruppe: 46, fra: 220_000_001, serviceavgift: 114_250 },
      { gruppe: 47, fra: 240_000_001, serviceavgift: 119_350 },
      { gruppe: 48, fra: 260_000_001, serviceavgift: 124_500 },
      { gruppe: 49, fra: 280_000_001, serviceavgift: 129_650 },
      { gruppe: 50, fra: 300_000_001, serviceavgift: 134_750 },
    ],
  },
];
