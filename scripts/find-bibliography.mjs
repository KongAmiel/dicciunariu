#!/usr/bin/env node
/**
 * Save the owner's bibliography and look for catalogue copies on
 * archive.org and Google Books. Writes reference/bibliography.md and
 * reference/bibliography-search.json.
 *
 * Usage: node scripts/find-bibliography.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";

const works = [
  { n: 1, title: "Tagalog-English Dictionary", author: "Fr. L. English", year: "2003", place: "Manila", group: "other" },
  { n: 2, title: "Vocabulario de la Lengua Pampanga", author: "Fray Diego Bergaño", year: "1860", place: "Manila", group: "kapampangan" },
  { n: 3, title: "UP Diksyunaryong Filipino", author: "Virgilio S. Almario (ed.)", year: "2001", place: "Quezon City", group: "other" },
  { n: 4, title: "The New Lexicon Webster's Dictionary of the English Language", author: "", year: "1997", place: "Connecticut", group: "other" },
  { n: 5, title: "Britannica World Language Edition of Funk & Wagnall's Standard Dictionary", author: "", year: "1959, 1962", place: "Chicago, New York", group: "other" },
  { n: 6, title: "Cassell's Spanish-English, English-Spanish Dictionary", author: "", year: "1968", place: "London", group: "other" },
  { n: 7, title: "Merriam Webster's Spanish-English Dictionary", author: "", year: "1998", place: "USA", group: "other" },
  { n: 8, title: "Classic Kapampangan Dictionary", author: "Ernesto C. Turla", year: "2000", place: "USA", group: "kapampangan" },
  { n: 9, title: "An English-Spanish-Pampango Dictionary", author: "Luther C. Parker", year: "1905", place: "Manila", group: "kapampangan" },
  { n: 10, title: "Kapampangan Dictionary", author: "Michael L. Forman", year: "1971", place: "Hawaii", group: "kapampangan" },
  { n: 11, title: "Magaral tang Kapampangan", author: "Mose J. Gallardo", year: "1980-1984", place: "Pampanga", group: "kapampangan" },
  { n: 12, title: "Magaral tang Kapampangan (Garalita)", author: "Evangelina Hilario Lacson", year: "2001", place: "Angeles City", group: "kapampangan" },
  { n: 13, title: "Modern English-Pilipino-Pampango Dictionary", author: "Mario Tungol", year: "1987", place: "Caloocan", group: "kapampangan" },
  { n: 14, title: "Pocket Dictionary English-Tagalog-Pampango Vocabulary", author: "Bienvenido M. Manalili and J. P. Tamayo", year: "1964", place: "Manila", group: "kapampangan" },
  { n: 15, title: "New Pampango-Pilipino-English Dictionary", author: "Julio F. Silverio", year: "1976", place: "Manila", group: "kapampangan" },
  { n: 16, title: "The Pampango Folklore", author: "Alejandro Quiambao Perez", year: "1970", place: "UST Manila", group: "kapampangan" },
  { n: 17, title: "Himbingang Pag-aaral ng mga Panlapi sa Tagalog at Pampango", author: "Alejandro Q. Perez", year: "1970", place: "Manila", group: "kapampangan" },
  { n: 18, title: "Gramatica Sabing Castilla't Capampangan", author: "Don Gil Magat", year: "1915", place: "Manila", group: "kapampangan" },
  { n: 19, title: "Nuevo Vocabulario Manual de Conversaciones en Español, Tagalo y Pampango", author: "Don Elgio Fernandez", year: "1878", place: "Manila", group: "kapampangan" },
  { n: 20, title: "Kapampangan Morphophonemics", author: "Anicia del Corro", year: "1980", place: "Quezon City", group: "kapampangan" },
  { n: 21, title: "Phonological Peculiarities of Pampangan", author: "Virginia Gamboa-Mendoza", year: "1940", place: "Manila", group: "kapampangan" },
  { n: 22, title: "Kapampangan Syntax", author: "Leatrice T. Mirikitani", year: "1972", place: "University Press of Hawaii", group: "kapampangan" },
  { n: 23, title: "Kapampangan Lexicography", author: "Anicia del Corro", year: "1984", place: "Quezon City", group: "kapampangan" },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function googleBooks(title) {
  const url = `https://www.googleapis.com/books/v1/volumes?q=intitle:${encodeURIComponent('"' + title + '"')}&maxResults=3`;
  try {
    const res = await fetch(url);
    if (!res.ok) return { error: `HTTP ${res.status}` };
    const json = await res.json();
    return (json.items || []).map((item) => ({
      title: item.volumeInfo?.title,
      authors: item.volumeInfo?.authors,
      link: item.volumeInfo?.infoLink,
      pdf: item.accessInfo?.pdf?.isAvailable ? item.accessInfo?.pdf?.downloadLink || item.accessInfo?.pdf?.acsTokenLink : null,
      epub: item.accessInfo?.epub?.isAvailable ? item.accessInfo?.epub?.downloadLink || item.accessInfo?.epub?.acsTokenLink : null,
      viewability: item.accessInfo?.viewability,
      publicDomain: item.accessInfo?.publicDomain,
    }));
  } catch (error) {
    return { error: error.message };
  }
}

async function archiveOrg(title) {
  const q = encodeURIComponent(`title:("${title}")`);
  const url = `https://archive.org/advancedsearch.php?q=${q}&fl[]=identifier&fl[]=title&fl[]=year&fl[]=collection&rows=3&output=json`;
  try {
    const res = await fetch(url);
    if (!res.ok) return { error: `HTTP ${res.status}` };
    const json = await res.json();
    return (json.response?.docs || []).map((doc) => ({
      identifier: doc.identifier,
      title: doc.title,
      year: doc.year,
      link: `https://archive.org/details/${doc.identifier}`,
    }));
  } catch (error) {
    return { error: error.message };
  }
}

const results = [];
for (const work of works) {
  process.stderr.write(`searching ${work.n}: ${work.title}\n`);
  const gb = await googleBooks(work.title);
  await sleep(350);
  const ia = await archiveOrg(work.title);
  await sleep(350);
  results.push({ ...work, googleBooks: gb, archiveOrg: ia });
}

mkdirSync("reference", { recursive: true });
writeFileSync("reference/bibliography-search.json", JSON.stringify(results, null, 2) + "\n", "utf8");

const lines = [
  "# Bibliography",
  "",
  "Transcribed from the owner's bibliography image (December 2026).",
  "Search results from archive.org and Google Books are noted per entry.",
  "",
];
for (const r of results) {
  const gb = Array.isArray(r.googleBooks) && r.googleBooks.length ? r.googleBooks[0] : null;
  const ia = Array.isArray(r.archiveOrg) && r.archiveOrg.length ? r.archiveOrg[0] : null;
  lines.push(`${r.n}. ${r.author ? r.author + ". " : ""}*${r.title}*. ${r.place ? r.place + ", " : ""}${r.year}.`);
  const hits = [];
  if (ia) hits.push(`[archive.org](${ia.link})`);
  if (gb) {
    hits.push(`[Google Books](${gb.link})`);
    if (gb.pdf) hits.push(`[PDF](${gb.pdf})`);
    if (gb.epub) hits.push(`[EPUB](${gb.epub})`);
  }
  if (hits.length) lines.push(`   - ${hits.join(" · ")}`);
  else lines.push("   - no catalogue copy found");
  lines.push("");
}
writeFileSync("reference/bibliography.md", lines.join("\n"), "utf8");
console.log("Wrote reference/bibliography.md and reference/bibliography-search.json");
