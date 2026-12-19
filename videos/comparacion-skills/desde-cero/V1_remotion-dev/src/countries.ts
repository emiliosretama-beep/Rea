export type Country = {
  id: string;
  code: string;
  name: string;
  sub: string;
  coord: string;
  accent: string;
  stripes: [string, number][];
  vertical: boolean;
  start: number; // segundo en que aparece el titulo
};

export const COUNTRIES: Country[] = [
  { id: "mc", code: "MC", name: "MÓNACO", sub: "Principado de Mónaco", coord: "43°44′ N · 7°25′ E", accent: "#ff4d5a", stripes: [["#d1202f", 0.5], ["#ffffff", 0.5]], vertical: false, start: 0.9 },
  { id: "it", code: "IT", name: "ITALIA", sub: "República Italiana", coord: "41°53′ N · 12°29′ E", accent: "#3fd07a", stripes: [["#1f9a4a", 1 / 3], ["#ffffff", 1 / 3], ["#d6252f", 1 / 3]], vertical: true, start: 8.7 },
  { id: "fr", code: "FR", name: "FRANCIA", sub: "República Francesa", coord: "48°51′ N · 2°17′ E", accent: "#5b8cff", stripes: [["#1f3f9a", 1 / 3], ["#ffffff", 1 / 3], ["#d6252f", 1 / 3]], vertical: true, start: 16.7 },
  { id: "es", code: "ES", name: "ESPAÑA", sub: "Reino de España", coord: "41°24′ N · 2°10′ E", accent: "#ffc62e", stripes: [["#c8202b", 0.25], ["#f4c430", 0.5], ["#c8202b", 0.25]], vertical: false, start: 24.7 },
  { id: "pt", code: "PT", name: "PORTUGAL", sub: "República Portuguesa", coord: "38°41′ N · 9°12′ W", accent: "#2fd4a0", stripes: [["#0b6b3a", 0.4], ["#d6252f", 0.6]], vertical: true, start: 32.7 },
];
export const TITLE_LEN = 3.7;
