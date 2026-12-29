export type SpeechLanguage = "it" | "en";

export const speechRecognitionLocale: Record<SpeechLanguage, string> = {
  it: "it-IT",
  en: "en-US",
};

export const numberWords: Record<SpeechLanguage, Record<string, number>> = {
  it: {
    uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5,
    sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11,
    dodici: 12, tredici: 13, quattordici: 14, quindici: 15,
    sedici: 16, diciassette: 17, diciotto: 18, diciannove: 19,
  },
  en: {
    one: 1, won: 1, two: 2, to: 2, too: 2, three: 3, four: 4, for: 4, five: 5, six: 6, seven: 7,
    eight: 8, ate: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
    fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  },
};

export const chessFileNames: Record<SpeechLanguage, Record<string, string>> = {
  it: {
    a: "a", bi: "b", bee: "b", be: "b", ci: "c", ce: "c", cee: "c",
    di: "d", de: "d", dee: "d", e: "e", effe: "f", eff: "f",
    gi: "g", ge: "g", gee: "g", acca: "h", aitch: "h",
  },
  en: {
    a: "a", ay: "a", bee: "b", be: "b", cee: "c", see: "c", sea: "c",
    dee: "d", e: "e", ee: "e", ef: "f", eff: "f", gee: "g", jee: "g", aitch: "h",
  },
};

export const goFileNames: Record<SpeechLanguage, Record<string, string>> = {
  it: {
    a: "a", bi: "b", bee: "b", be: "b", ci: "c", ce: "c", cee: "c",
    di: "d", de: "d", dee: "d", e: "e", effe: "f", eff: "f",
    gi: "g", ge: "g", gee: "g", acca: "h", aitch: "h",
    kappa: "k", elle: "l", emme: "m", enne: "n", o: "o",
    pi: "p", cu: "q", erre: "r", esse: "s", ti: "t",
  },
  en: {
    a: "a", ay: "a", bee: "b", be: "b", cee: "c", see: "c", sea: "c",
    dee: "d", e: "e", ee: "e", ef: "f", eff: "f", gee: "g", jee: "g", aitch: "h",
    jay: "j", kay: "k", el: "l", ell: "l", em: "m", emm: "m", en: "n", enn: "n", and: "n", oh: "o",
    pee: "p", cue: "q", queue: "q", are: "r", ar: "r", our: "r", arr: "r",
    ess: "s", es: "s", tee: "t", tea: "t",
  },
};

export function getSpeechLanguage(value: unknown): SpeechLanguage {
  return value === "en" ? "en" : "it";
}
