import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { KONTINGENTTABELLER } from "../data/kontingenttabeller.js";
import {
  beregnKontingent,
  belopMedMva,
  dagensDato,
  delOgRund,
  finnFeilITabell,
  finnGruppeIndeks,
  halvaarsbelop,
  lavereEnnTabellen,
  leggTilDager,
  lesLonn,
  mvaIOre,
  velgVisning,
} from "../src/kontingent.js";
import { ADRESSE_TEKST, LOKAL_TEKST, VEILEDENDE_TEKST, dato, millioner, oreSomKr, renTekst, resultatSomTekst, spenn } from "../src/format.js";

const TABELL = KONTINGENTTABELLER[0];
const HALVAAR_1_2027 = TABELL.halvaar[1];

describe("datafila", () => {
  it("har minst én tabell, og ingen tabeller overlapper", () => {
    assert.ok(KONTINGENTTABELLER.length > 0);
    const sortert = [...KONTINGENTTABELLER].sort((a, b) => (a.gyldigFra < b.gyldigFra ? -1 : 1));
    for (let i = 1; i < sortert.length; i++) {
      assert.ok(sortert[i].gyldigFra > sortert[i - 1].gyldigTil, `${sortert[i].gyldigFra} overlapper forrige tabell`);
    }
  });

  for (const tabell of KONTINGENTTABELLER) {
    it(`tabellen fra ${tabell.gyldigFra} henger sammen`, () => {
      assert.deepEqual(finnFeilITabell(tabell), []);
    });
  }

  it("tabell 1 har 50 grupper, første «fra» er 0 og «fra» stiger for hver gruppe", () => {
    assert.equal(TABELL.grupper.length, 50);
    assert.equal(TABELL.grupper[0].fra, 0);
    for (let i = 1; i < TABELL.grupper.length; i++) {
      assert.ok(TABELL.grupper[i].fra > TABELL.grupper[i - 1].fra);
    }
  });

  it("tabell 1 har satsene fra kontingentbrevet", () => {
    assert.equal(TABELL.gyldigFra, "2026-07-01");
    assert.equal(TABELL.gyldigTil, "2027-06-30");
    assert.equal(TABELL.lonnsaar, 2025);
    assert.equal(TABELL.aarsavgiftMin, 9000);
    assert.equal(TABELL.aarsavgiftMaks, 19350);
    assert.equal(TABELL.mvaProsent, 25);
    assert.equal(TABELL.kilde, "Kontingentbrev 27.11.2026");
    assert.deepEqual(TABELL.halvaar, [
      { navn: "2. halvår 2026", start: "2026-07-01", dager: 184 },
      { navn: "1. halvår 2027", start: "2027-01-01", dager: 181 },
    ]);
  });

  it("finner feil i en tabell som ikke henger sammen", () => {
    const feil = finnFeilITabell({
      ...TABELL,
      halvaar: [
        { navn: "2. halvår 2026", start: "2026-07-01", dager: 183 },
        { navn: "1. halvår 2027", start: "2027-01-01", dager: 181 },
      ],
      grupper: [TABELL.grupper[0], TABELL.grupper[2], TABELL.grupper[1]],
    });
    assert.ok(feil.some((f) => f.includes("2. halvår 2026")));
    assert.ok(feil.some((f) => f.includes("stiger ikke")));
  });
});

describe("lesLonn", () => {
  it("godtar mellomrom og punktum som tusenskille og kutter desimaler", () => {
    assert.equal(lesLonn("22 350 000"), 22350000);
    assert.equal(lesLonn("22.350.000"), 22350000);
    assert.equal(lesLonn("22350000,7"), 22350000);
    assert.equal(lesLonn("22 350 000"), 22350000);
    assert.equal(lesLonn(" 22 350 000,99 "), 22350000);
    assert.equal(lesLonn("0"), 0);
    assert.equal(lesLonn("1234,"), 1234);
  });

  it("gir ikke noe resultat for tomt felt, bokstaver og negative tall", () => {
    for (const tekst of ["", "   ", "abc", "12a", "4,5 mill", "-5", "−5", "+5", "1e6", ",5", "1,2,3", undefined, null]) {
      assert.equal(lesLonn(tekst), null, `«${tekst}» skal ikke gi resultat`);
    }
  });

  it("gir ikke resultat for tall som er for store til å regne sikkert med", () => {
    assert.equal(lesLonn("99999999999999999999"), null);
  });
});

describe("delOgRund", () => {
  it("runder 0,5 opp", () => {
    assert.equal(delOgRund(1, 2), 1);
    assert.equal(delOgRund(3, 2), 2);
    assert.equal(delOgRund(5, 2), 3);
    assert.equal(delOgRund(1, 3), 0);
    assert.equal(delOgRund(2, 3), 1);
  });
});

describe("kontingent per år", () => {
  // lønn, gruppe, årsavgift, serviceavgift, sum per år uten mva
  const tilfeller = [
    [0, 1, 9000, 5900, 14900],
    [666000, 1, 9000, 5900, 14900],
    [666001, 2, 9000, 9650, 18650],
    [4367001, 7, 9000, 33250, 42250],
    [5000000, 7, 10000, 33250, 43250],
    [9000000, 10, 18000, 43250, 61250],
    [9675000, 10, 19350, 43250, 62600],
    [21161000, 15, 19350, 58750, 78100],
    [21161001, 16, 19350, 61550, 80900],
    [22350000, 16, 19350, 61550, 80900],
    [300000001, 50, 19350, 134750, 154100],
  ];

  for (const [lonn, gruppe, aarsavgift, serviceavgift, sum] of tilfeller) {
    it(`lønn ${lonn} gir gruppe ${gruppe} og ${sum} kr per år`, () => {
      const r = beregnKontingent(TABELL, lonn, HALVAAR_1_2027);
      assert.equal(r.gruppe, gruppe);
      assert.equal(r.aarsavgift, aarsavgift);
      assert.equal(r.serviceavgift, serviceavgift);
      assert.equal(r.sumPerAar, sum);
    });
  }

  it("viser grensene og mva for gruppe 16", () => {
    const r = beregnKontingent(TABELL, 22350000, HALVAAR_1_2027);
    assert.equal(r.antallGrupper, 50);
    assert.equal(r.gruppeFra, 21161001);
    assert.equal(r.gruppeTil, 25000000);
    assert.equal(r.mvaOre, 1538750); // 15 387,50 kr
  });

  it("gruppe 50 har ingen øvre grense", () => {
    const r = beregnKontingent(TABELL, 300000001, HALVAAR_1_2027);
    assert.equal(r.gruppeTil, null);
    assert.equal(finnGruppeIndeks(TABELL, Number.MAX_SAFE_INTEGER), 49);
  });

  it("avviser lønn som ikke er et ikke-negativt heltall", () => {
    assert.throws(() => beregnKontingent(TABELL, -1, HALVAAR_1_2027));
    assert.throws(() => beregnKontingent(TABELL, 1.5, HALVAAR_1_2027));
  });
});

describe("halvår", () => {
  it("1. halvår 2027 (181 dager) for 22 350 000", () => {
    const { halvaar } = beregnKontingent(TABELL, 22350000, HALVAAR_1_2027);
    assert.equal(halvaar.navn, "1. halvår 2027");
    assert.equal(halvaar.dager, 181);
    assert.equal(halvaar.aarsavgift, 9595);
    assert.equal(halvaar.serviceavgift, 30522);
    assert.equal(halvaar.mvaOre, 763050); // 7 630,50 kr
    assert.equal(halvaar.fakturaService, 38153);
    assert.equal(halvaar.sumUtenMva, 40117);
  });

  it("stemmer med ekte fakturaer", () => {
    assert.equal(halvaarsbelop(8350, 181), 4141);
    assert.equal(halvaarsbelop(5450, 181), 2703);
    assert.equal(mvaIOre(2703, 25), 67575); // 675,75 kr
    assert.equal(belopMedMva(2703, 25), 3379);
    assert.equal(halvaarsbelop(8350, 184), 4209);
    assert.equal(halvaarsbelop(33300, 184), 16787);
  });
});

describe("valg av tabell og halvår", () => {
  // En tenkt tabell 2, bare for å teste byttet mellom tabeller.
  const TABELL_2 = {
    ...TABELL,
    gyldigFra: "2027-07-01",
    gyldigTil: "2028-06-30",
    lonnsaar: 2026,
    halvaar: [
      { navn: "2. halvår 2027", start: "2027-07-01", dager: 184 },
      { navn: "1. halvår 2028", start: "2028-01-01", dager: 182 },
    ],
  };

  const velg = (idag, tabeller = KONTINGENTTABELLER) => {
    const v = velgVisning(tabeller, idag);
    return { lonnsaar: v.tabell.lonnsaar, halvaar: v.halvaar.navn, utdatert: v.utdatert };
  };

  it("den tenkte tabell 2 henger sammen", () => {
    assert.deepEqual(finnFeilITabell(TABELL_2), []);
  });

  it("viser halvåret som inneholder datoen 45 dager fram", () => {
    assert.equal(leggTilDager("2026-11-27", 45), "2027-01-11");
    assert.deepEqual(velg("2026-11-27"), { lonnsaar: 2025, halvaar: "1. halvår 2027", utdatert: false });
    assert.deepEqual(velg("2026-07-01"), { lonnsaar: 2025, halvaar: "2. halvår 2026", utdatert: false });
    assert.deepEqual(velg("2026-11-16"), { lonnsaar: 2025, halvaar: "2. halvår 2026", utdatert: false });
    assert.deepEqual(velg("2026-11-17"), { lonnsaar: 2025, halvaar: "1. halvår 2027", utdatert: false });
  });

  it("viser siste halvår i gjeldende tabell når neste tabell ikke finnes", () => {
    assert.deepEqual(velg("2027-05-17"), { lonnsaar: 2025, halvaar: "1. halvår 2027", utdatert: false });
    assert.deepEqual(velg("2027-06-30"), { lonnsaar: 2025, halvaar: "1. halvår 2027", utdatert: false });
  });

  it("bytter hele kalkulatoren til neste tabell 45 dager før den gjelder", () => {
    const begge = [TABELL, TABELL_2];
    assert.deepEqual(velg("2027-05-16", begge), { lonnsaar: 2025, halvaar: "1. halvår 2027", utdatert: false });
    assert.deepEqual(velg("2027-05-17", begge), { lonnsaar: 2026, halvaar: "2. halvår 2027", utdatert: false });
    assert.deepEqual(velg("2027-06-30", begge), { lonnsaar: 2026, halvaar: "2. halvår 2027", utdatert: false });
    assert.deepEqual(velg("2027-07-01", begge), { lonnsaar: 2026, halvaar: "2. halvår 2027", utdatert: false });
  });

  it("bruker den nyeste tabellen og melder at den er utdatert når ingen tabell gjelder", () => {
    assert.deepEqual(velg("2027-07-01"), { lonnsaar: 2025, halvaar: "1. halvår 2027", utdatert: true });
    assert.deepEqual(velg("2029-01-01", [TABELL_2, TABELL]), { lonnsaar: 2026, halvaar: "1. halvår 2028", utdatert: true });
  });

  it("dagensDato bruker lokal dato", () => {
    assert.equal(dagensDato(new Date(2026, 10, 27, 23, 59)), "2026-11-27");
    assert.equal(dagensDato(new Date(2027, 0, 1, 0, 0)), "2027-01-01");
  });
});

describe("tekster", () => {
  it("lønn mellom 4,4 og 9,7 mill. kr kan gi lavere beløp enn kontingentbrevets tabell", () => {
    const intervall = lavereEnnTabellen(TABELL);
    assert.deepEqual(intervall, { fra: 4367001, til: 9675000 });
    assert.equal(millioner(intervall.fra), "4,4");
    assert.equal(millioner(intervall.til), "9,7");
  });

  it("formaterer datoer, øre og lønnsintervall", () => {
    assert.equal(dato("2026-07-01"), "1. juli 2026");
    assert.equal(dato("2027-06-30"), "30. juni 2027");
    assert.equal(renTekst(oreSomKr(1538750)), "15 387,50 kr");
    assert.equal(renTekst(oreSomKr(147500)), "1 475,00 kr");
    assert.equal(renTekst(oreSomKr(5)), "0,05 kr");
    assert.equal(renTekst(spenn(21161001, 25000000)), "21 161 001-25 000 000 kr");
    assert.equal(renTekst(spenn(300000001, null)), "fra 300 000 001 kr");
  });

  it("«Kopier resultat» gir ren tekst uten harde mellomrom og tankestrek", () => {
    const r = beregnKontingent(TABELL, 22350000, HALVAAR_1_2027);
    const tekst = resultatSomTekst(TABELL, r);
    assert.equal(
      tekst,
      [
        "MEF-kontingent for innberettet beløp på 22 350 000 kr i 2025",
        "Gruppe 16 av 50 (21 161 001-25 000 000 kr)",
        "Årsavgift til MEF: 19 350 kr",
        "Serviceavgift til MEF Service AS: 61 550 kr + 25 % mva (15 387,50 kr)",
        "Sum per år uten mva: 80 900 kr",
        "1. halvår 2027 (181 dager): 40 117 kr uten mva",
        "Lokalkontingent til avdelingen kommer i tillegg. Den fastsettes av avdelingens årsmøte og faktureres én gang i året, sammen med årsavgiften for 2. halvår.",
        "Beregningen er veiledende. Det er fakturaene fra MEF og MEF Service AS som gjelder.",
        "Kilde: Kontingentbrev 27.11.2026.",
        "Beregningen kan gjøres på kontingentkalkulator.mef.no.",
      ].join("\n"),
    );
    assert.doesNotMatch(tekst, /[  –]/);
  });
});

describe("siden", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

  it("har canonical til kontingentkalkulator.mef.no og nevner ikke vercel.app", () => {
    assert.match(html, /<link rel="canonical" href="https:\/\/kontingentkalkulator\.mef\.no\/">/);
    assert.doesNotMatch(html, /vercel\.app/);
  });

  it("skal ikke indekseres og har ikke lenger prototypemerket oppe til høyre", () => {
    assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
    assert.doesNotMatch(html, /class="merke"/);
  });

  it("kaller ikke lenger siden en prototype", () => {
    assert.doesNotMatch(html, /prototype/i);
  });

  it("sier under resultatet at beregningen er veiledende, med samme setning som «Kopier resultat»", () => {
    assert.ok(html.includes(`<p>${VEILEDENDE_TEKST}</p>`));
  });

  it("utskriften bruker de samme setningene som «Kopier resultat»", () => {
    assert.ok(html.includes("${esc(VEILEDENDE_TEKST)} ${esc(ADRESSE_TEKST)}"));
    assert.doesNotMatch(html, /Beløpene er veiledende/);
    assert.match(ADRESSE_TEKST, /kontingentkalkulator\.mef\.no/);
  });

  it("lokalkontingenten har samme tekst under resultatet, i utskriften og i «Kopier resultat»", () => {
    assert.ok(html.includes(`<p>${LOKAL_TEKST}</p>`));
    assert.ok(html.includes("<p>${esc(LOKAL_TEKST)}</p>"));
    assert.ok(resultatSomTekst(TABELL, beregnKontingent(TABELL, 0, HALVAAR_1_2027)).includes(LOKAL_TEKST));
    assert.equal(html.split("Lokalkontingent til avdelingen").length - 1, 1, "teksten skal bare stå ett sted i index.html");
  });

  it("kaller tallet innberettet beløp, ikke lønn", () => {
    assert.match(html, /Innberettet beløp for <span id="lonnsaar">/);
    assert.match(html, /firmabil, andre naturalytelser og kilometergodtgjørelse og diett over skattefri sats/);
    assert.doesNotMatch(html, /Det er altså lønn/);
    assert.doesNotMatch(html, /Bedriftens lønn|Lønn på|lønn på|Skriv lønnen|Skriv inn lønnen|Lønnen plasserer|av lønnen|Lønn fra–til/);
  });

  it("forklarer innmelding midt i et halvår og at årsavgiften i brevets tabell er et anslag", () => {
    assert.match(html, /Melder bedriften seg inn midt i et halvår, betaler den bare for dagene som er igjen\./);
    assert.match(html, /Årsavgiften i tabellen er et anslag/);
  });
});
