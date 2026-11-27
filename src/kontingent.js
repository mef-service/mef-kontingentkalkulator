// Regler for MEF-kontingenten.
//
// Rene funksjoner uten skjerm og DOM, slik at de kan testes alene.
// Alle beløp regnes som heltall: hele kroner, eller øre der mva gir desimaler.
// Da blir det ingen flyttallsfeil, og avrundingen blir vanlig (0,5 opp).

/** Årsavgiften til MEF er 0,2 % av lønnen. Lagret i promille for å regne med heltall. */
export const AARSAVGIFT_PROMILLE = 2;

/** Halvårsbeløp = årsbeløp × dager i halvåret / 365. */
export const DAGER_I_AARET = 365;

/** Fakturaen sendes i forkant, så vi viser halvåret som inneholder datoen så mange dager fram. */
export const DAGER_FRAM = 45;

// ---------------------------------------------------------------------------
// Avrunding

/** teller / nevner med vanlig avrunding (0,5 opp). Bare for ikke-negative heltall. */
export function delOgRund(teller, nevner) {
  if (!Number.isSafeInteger(teller) || !Number.isSafeInteger(nevner) || teller < 0 || nevner <= 0) {
    throw new RangeError(`delOgRund trenger ikke-negative heltall, fikk ${teller} / ${nevner}`);
  }
  return Math.floor((2 * teller + nevner) / (2 * nevner));
}

// ---------------------------------------------------------------------------
// Inndata

/**
 * Leser bedriftens lønn fra det som er skrevet i feltet.
 * Godtar mellomrom og punktum som tusenskille og kutter desimaler etter komma.
 * Gir null for tomt felt, bokstaver, negative tall og tall som er for store til å regne sikkert med.
 */
export function lesLonn(tekst) {
  if (typeof tekst !== "string") return null;
  const renset = tekst.replace(/[\s.]/g, "");
  const treff = /^(\d+)(,\d*)?$/.exec(renset);
  if (!treff) return null;
  const lonn = Number(treff[1]);
  return Number.isSafeInteger(lonn) ? lonn : null;
}

// ---------------------------------------------------------------------------
// Grupper og avgifter

/** Indeksen til den høyeste gruppen der «fra og med» er mindre enn eller lik lønnen. */
export function finnGruppeIndeks(tabell, lonn) {
  let indeks = -1;
  tabell.grupper.forEach((g, i) => {
    if (g.fra <= lonn) indeks = i;
  });
  if (indeks < 0) throw new RangeError(`Lønnen ${lonn} er lavere enn første gruppe`);
  return indeks;
}

/** «Til og med» for gruppen: neste gruppes «fra» minus 1, eller null for siste gruppe. */
export function tilOgMed(tabell, indeks) {
  const neste = tabell.grupper[indeks + 1];
  return neste ? neste.fra - 1 : null;
}

/** Årsavgift til MEF: 0,2 % av lønnen, men minst og høyst beløpene i tabellen. Ingen mva. */
export function beregnAarsavgift(tabell, lonn) {
  const { aarsavgiftMin: min, aarsavgiftMaks: maks } = tabell;
  const tusendeler = lonn * AARSAVGIFT_PROMILLE; // årsavgiften i tusendels kroner
  if (tusendeler >= maks * 1000) return maks;
  if (tusendeler <= min * 1000) return min;
  return delOgRund(tusendeler, 1000);
}

/** Halvårsbeløp i hele kroner: årsbeløp × dager / 365. */
export function halvaarsbelop(aarsbelop, dager) {
  return delOgRund(aarsbelop * dager, DAGER_I_AARET);
}

/** Mva i øre av et beløp i hele kroner. kr × prosent / 100 = øre, så det blir alltid eksakt. */
export function mvaIOre(belop, mvaProsent) {
  return belop * mvaProsent;
}

/** Beløp pluss mva, avrundet til hele kroner. */
export function belopMedMva(belop, mvaProsent) {
  return delOgRund(belop * (100 + mvaProsent), 100);
}

/**
 * Regner ut kontingenten for en lønn.
 * Beløp i hele kroner, unntatt felt som slutter på «Ore», som er i øre.
 */
export function beregnKontingent(tabell, lonn, halvaar) {
  if (!Number.isSafeInteger(lonn) || lonn < 0) {
    throw new RangeError(`Lønnen må være et ikke-negativt heltall, fikk ${lonn}`);
  }
  const indeks = finnGruppeIndeks(tabell, lonn);
  const gruppe = tabell.grupper[indeks];
  const aarsavgift = beregnAarsavgift(tabell, lonn);
  const serviceavgift = gruppe.serviceavgift;

  const halvAarsavgift = halvaarsbelop(aarsavgift, halvaar.dager);
  const halvService = halvaarsbelop(serviceavgift, halvaar.dager);

  return {
    lonn,
    gruppe: gruppe.gruppe,
    antallGrupper: tabell.grupper.length,
    gruppeFra: gruppe.fra,
    gruppeTil: tilOgMed(tabell, indeks),
    aarsavgift,
    serviceavgift,
    mvaOre: mvaIOre(serviceavgift, tabell.mvaProsent),
    sumPerAar: aarsavgift + serviceavgift,
    halvaar: {
      navn: halvaar.navn,
      dager: halvaar.dager,
      aarsavgift: halvAarsavgift,
      serviceavgift: halvService,
      mvaOre: mvaIOre(halvService, tabell.mvaProsent),
      fakturaService: belopMedMva(halvService, tabell.mvaProsent),
      sumUtenMva: halvAarsavgift + halvService,
    },
  };
}

/**
 * Lønnsintervallet der beløpet kan bli lavere enn summen i kontingentbrevets tabell.
 * Brevet regner årsavgiften av øvre grense i gruppen, mens kalkulatoren bruker faktisk lønn.
 * Intervallet starter i første gruppe der årsavgiften ved øvre grense er over minstebeløpet,
 * og slutter ved lønnen der årsavgiften når høyeste beløp.
 */
export function lavereEnnTabellen(tabell) {
  const til = Math.ceil((tabell.aarsavgiftMaks * 1000) / AARSAVGIFT_PROMILLE);
  const indeks = tabell.grupper.findIndex((_, i) => {
    const ovre = tilOgMed(tabell, i);
    return ovre !== null && beregnAarsavgift(tabell, ovre) > tabell.aarsavgiftMin;
  });
  if (indeks < 0) return null;
  const fra = tabell.grupper[indeks].fra;
  return fra < til ? { fra, til } : null;
}

// ---------------------------------------------------------------------------
// Datoer (alltid som tekst på formen ÅÅÅÅ-MM-DD)

const MS_PER_DAG = 86_400_000;
const tilDagnummer = (iso) => {
  const [aar, mnd, dag] = iso.split("-").map(Number);
  return Date.UTC(aar, mnd - 1, dag) / MS_PER_DAG;
};
const fraDagnummer = (n) => new Date(n * MS_PER_DAG).toISOString().slice(0, 10);

/** Dagens dato i brukerens tidssone, som ÅÅÅÅ-MM-DD. */
export function dagensDato(naa = new Date()) {
  const mm = String(naa.getMonth() + 1).padStart(2, "0");
  const dd = String(naa.getDate()).padStart(2, "0");
  return `${naa.getFullYear()}-${mm}-${dd}`;
}

export function leggTilDager(iso, dager) {
  return fraDagnummer(tilDagnummer(iso) + dager);
}

/** Siste dag i et halvår. */
export function halvaarSlutt(halvaar) {
  return leggTilDager(halvaar.start, halvaar.dager - 1);
}

export function gjelderPaa(tabell, dato) {
  return tabell.gyldigFra <= dato && dato <= tabell.gyldigTil;
}

/**
 * Velger tabell og halvår som skal vises på en gitt dato.
 *
 * 1. Halvåret som inneholder datoen 45 dager fram, hvis en tabell har det.
 *    Da brukes hele den tabellen (lønnsår, satser og halvår). Det gjør at
 *    kalkulatoren bytter til neste tabell seks uker før den trer i kraft.
 * 2. Ellers tabellen som gjelder i dag, med det siste halvåret i den.
 * 3. Ellers den nyeste tabellen, med det siste halvåret i den.
 *    utdatert er true når datoen er etter at tabellen sluttet å gjelde.
 */
export function velgVisning(tabeller, idag) {
  if (!tabeller.length) throw new Error("Ingen kontingenttabeller");
  const fram = leggTilDager(idag, DAGER_FRAM);
  const sisteHalvaar = (t) => t.halvaar[t.halvaar.length - 1];

  for (const tabell of tabeller) {
    if (!gjelderPaa(tabell, fram)) continue;
    const halvaar = tabell.halvaar.find((h) => h.start <= fram && fram <= halvaarSlutt(h));
    if (halvaar) return { tabell, halvaar, utdatert: false };
  }

  const gjeldende = tabeller.find((t) => gjelderPaa(t, idag));
  if (gjeldende) return { tabell: gjeldende, halvaar: sisteHalvaar(gjeldende), utdatert: false };

  const nyeste = tabeller.reduce((a, b) => (b.gyldigFra > a.gyldigFra ? b : a));
  return { tabell: nyeste, halvaar: sisteHalvaar(nyeste), utdatert: idag > nyeste.gyldigTil };
}

// ---------------------------------------------------------------------------
// Kontroll av datafila

/** Gir en liste med feil i en tabell. Tom liste betyr at tabellen henger sammen. */
export function finnFeilITabell(t) {
  const feil = [];
  const erDato = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && fraDagnummer(tilDagnummer(s)) === s;
  const erKroner = (n) => Number.isSafeInteger(n) && n >= 0;

  if (!erDato(t.gyldigFra)) feil.push(`gyldigFra «${t.gyldigFra}» er ikke en dato`);
  if (!erDato(t.gyldigTil)) feil.push(`gyldigTil «${t.gyldigTil}» er ikke en dato`);
  if (t.gyldigFra > t.gyldigTil) feil.push("gyldigFra er etter gyldigTil");
  if (!Number.isInteger(t.lonnsaar)) feil.push("lonnsaar mangler");
  if (!erKroner(t.aarsavgiftMin) || !erKroner(t.aarsavgiftMaks) || t.aarsavgiftMin > t.aarsavgiftMaks) {
    feil.push("aarsavgiftMin og aarsavgiftMaks må være hele kroner, og min kan ikke være over maks");
  }
  if (!Number.isInteger(t.mvaProsent) || t.mvaProsent < 0) feil.push("mvaProsent må være et helt tall");
  if (!t.kilde) feil.push("kilde mangler");

  if (!Array.isArray(t.halvaar) || !t.halvaar.length) {
    feil.push("halvaar mangler");
  } else {
    if (t.halvaar[0].start !== t.gyldigFra) feil.push("første halvår starter ikke på gyldigFra");
    t.halvaar.forEach((h, i) => {
      if (!h.navn) feil.push(`halvår ${i + 1} mangler navn`);
      if (!erDato(h.start) || !Number.isInteger(h.dager) || h.dager < 1) {
        feil.push(`${h.navn}: start eller dager er ugyldig`);
        return;
      }
      const dagenEtter = leggTilDager(h.start, h.dager);
      const neste = t.halvaar[i + 1];
      if (neste && neste.start !== dagenEtter) {
        feil.push(`${h.navn}: ${h.dager} dager fra ${h.start} passer ikke med at ${neste.navn} starter ${neste.start}`);
      }
      if (!neste && halvaarSlutt(h) !== t.gyldigTil) {
        feil.push(`${h.navn}: slutter ${halvaarSlutt(h)}, men tabellen gjelder til ${t.gyldigTil}`);
      }
    });
  }

  if (!Array.isArray(t.grupper) || !t.grupper.length) {
    feil.push("grupper mangler");
  } else {
    if (t.grupper[0].fra !== 0) feil.push("første gruppe må starte på 0");
    t.grupper.forEach((g, i) => {
      if (g.gruppe !== i + 1) feil.push(`gruppe nr. ${i + 1} har nummer ${g.gruppe}`);
      if (!erKroner(g.fra) || !erKroner(g.serviceavgift)) feil.push(`gruppe ${g.gruppe}: fra og serviceavgift må være hele kroner`);
      if (i > 0 && !(g.fra > t.grupper[i - 1].fra)) feil.push(`gruppe ${g.gruppe}: «fra» stiger ikke`);
    });
  }
  return feil;
}
