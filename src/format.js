// Tekst og tallformat for kalkulatoren. Rene funksjoner, uten DOM.

import { AARSAVGIFT_PROMILLE } from "./kontingent.js";

const NBSP = " ";
const heltall = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 0 });
const enDesimal = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 1 });
const datoFormat = new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** 22350000 -> «22 350 000» */
export const tall = (n) => heltall.format(n);

/** 80900 -> «80 900 kr» */
export const kr = (n) => `${tall(n)}${NBSP}kr`;

/** Øre som kroner med to desimaler: 1538750 -> «15 387,50 kr». Regnes med heltall. */
export const oreSomKr = (ore) => `${tall(Math.floor(ore / 100))},${String(ore % 100).padStart(2, "0")}${NBSP}kr`;

/** 25 -> «25 %», 0.2 -> «0,2 %» */
export const prosent = (p) => `${enDesimal.format(p)}${NBSP}%`;

/** Årsavgiftssatsen som prosent: «0,2 %» */
export const aarsavgiftSats = () => prosent(AARSAVGIFT_PROMILLE / 10);

/** «2026-07-01» -> «1. juli 2026» */
export const dato = (iso) => {
  const [aar, mnd, dag] = iso.split("-").map(Number);
  return datoFormat.format(new Date(Date.UTC(aar, mnd - 1, dag)));
};

/** 4367001 -> «4,4» (millioner med én desimal) */
export const millioner = (n) => enDesimal.format(n / 1_000_000);

/** Beløpsintervall for en gruppe: «21 161 001–25 000 000 kr», eller «fra 300 000 001 kr» for siste gruppe. */
export const spenn = (fra, til) => (til === null ? `fra ${kr(fra)}` : `${tall(fra)}–${kr(til)}`);

/** Gjør teksten trygg for SMS og e-post: vanlige mellomrom og bindestrek. */
export const renTekst = (s) => s.replace(/[   ]/g, " ").replace(/[–—]/g, "-");

/** Står under resultatet, i utskriften og i teksten fra «Kopier resultat». */
export const VEILEDENDE_TEKST = "Beregningen er veiledende. Det er fakturaene fra MEF og MEF Service AS som gjelder.";

/** Står under resultatet, i utskriften og i teksten fra «Kopier resultat». Beløpet varierer per avdeling og står derfor ikke. */
export const LOKAL_TEKST = "Lokalkontingent til avdelingen kommer i tillegg. Den fastsettes av avdelingens årsmøte og faktureres én gang i året, sammen med årsavgiften for 2. halvår.";

/** Står i utskriften og til slutt i teksten fra «Kopier resultat». */
export const ADRESSE_TEKST = "Beregningen kan gjøres på kontingentkalkulator.mef.no.";

/** Resultatet som ren tekst til «Kopier resultat». */
export function resultatSomTekst(tabell, r) {
  const linjer = [
    `MEF-kontingent for innberettet beløp på ${kr(r.lonn)} i ${tabell.lonnsaar}`,
    `Gruppe ${r.gruppe} av ${r.antallGrupper} (${spenn(r.gruppeFra, r.gruppeTil)})`,
    `Årsavgift til MEF: ${kr(r.aarsavgift)}`,
    `Serviceavgift til MEF Service AS: ${kr(r.serviceavgift)} + ${prosent(tabell.mvaProsent)} mva (${oreSomKr(r.mvaOre)})`,
    `Sum per år uten mva: ${kr(r.sumPerAar)}`,
    `${r.halvaar.navn} (${r.halvaar.dager} dager): ${kr(r.halvaar.sumUtenMva)} uten mva`,
    LOKAL_TEKST,
    VEILEDENDE_TEKST,
    `Kilde: ${tabell.kilde}.`,
    ADRESSE_TEKST,
  ];
  return renTekst(linjer.join("\n"));
}
