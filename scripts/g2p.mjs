#!/usr/bin/env node
/**
 * CLI wrapper for the shared Kapampangan G2P sketch (src/g2p.js).
 *
 * Usage: node scripts/g2p.mjs [word ...]
 */
import { pathToFileURL } from 'node:url';
import { ipa } from '../src/g2p.js';

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const words = process.argv.slice(2);
  const list = words.length ? words : ['Másakit', 'Masákit', 'Masakít', 'abâ', 'bale', 'kasta', 'mangan'];
  for (const word of list) console.log(`${word.padEnd(20)} /${ipa(word)}/`);
}
