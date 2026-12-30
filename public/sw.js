/* Dicciunariu service worker — offline after the first visit. */
const VERSION = 'v330';
const SHELL = `dic-shell-${VERSION}`;
const DATA = `dic-data-${VERSION}`;

const SHELL_FILES = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/maskable-512.png',
  '/icons/apple-touch-icon-180.png',
  '/audio/baba.mp3',
  '/audio/sumpung.mp3',
  '/audio/karat.mp3',
  '/audio/kabug.mp3',
  '/audio/salabadiuc.mp3',
  '/audio/lipuru.mp3',
  '/audio/kawali.mp3',
  '/audio/abu.mp3',
  '/audio/abut.mp3',
  '/audio/papak.mp3',
  '/audio/gangrena.mp3',
  '/audio/engranahe.mp3',
  '/audio/bira.mp3',
  '/audio/binulu.mp3',
  '/audio/biu.mp3',
  '/audio/bingut.mp3',
  '/audio/baticcuas.mp3',
  '/audio/baticola.mp3',
  '/audio/baticobre.mp3',
  '/audio/batya.mp3',
  '/audio/ballyan.mp3',
  '/audio/batibut.mp3',
  '/audio/binangal.mp3',
  '/audio/buklat.mp3',
  '/audio/biray.mp3',
  '/audio/tutug.mp3',
  '/audio/pabusta.mp3',
  '/audio/yukub.mp3',
  '/audio/alangan.mp3',
  '/audio/saldak.mp3',
  '/audio/kalawat.mp3',
  '/audio/musal.mp3',
  '/audio/gamgam.mp3',
  '/audio/damak.mp3',
  '/audio/lumbe.mp3',
  '/audio/bakuku.mp3',
  '/audio/bangle.mp3',
  '/audio/babayi.mp3',
  '/audio/balawis.mp3',
  '/audio/granolitik.mp3',
  '/audio/alimpungatan.mp3',
  '/audio/balisusu.mp3',
  '/audio/aklat.mp3',
  '/audio/ungria.mp3',
  '/audio/alata.mp3',
  '/audio/bwagan.mp3',
  '/audio/balintwad.mp3',
  '/audio/kasundwan.mp3',
  '/audio/klasifika.mp3',
  '/audio/absi.mp3',
  '/audio/asdo.mp3',
  '/audio/alimbwag.mp3',
  '/audio/kapurit.mp3',
  '/audio/kundarit.mp3',
  '/audio/dambwala.mp3',
  '/audio/birador.mp3',
  '/audio/alimbubu.mp3',
  '/audio/bugnut.mp3',
  '/audio/alimbuang.mp3',
  '/audio/bitasa.mp3',
  '/audio/alimbuke.mp3',
  '/audio/birang.mp3',
  '/audio/alimbuyu.mp3',
  '/audio/alimit.mp3',
  '/audio/alipatpat.mp3',
  '/audio/alinlangan.mp3',
  '/audio/alinggatung.mp3',
  '/audio/alingging.mp3',
  '/audio/alimpuyu.mp3',
  '/audio/alimum.mp3',
  '/audio/alinging.mp3',
  '/audio/alimpuyut.mp3',
  '/audio/alipis.mp3',
  '/audio/alingongo.mp3',
  '/audio/malda.mp3',
  '/audio/mitla.mp3',
  '/audio/alipsusu.mp3',
  '/audio/alistu.mp3',
  '/audio/aliswag.mp3',
  '/audio/balisswag.mp3',
  '/audio/balobalu.mp3',
  '/audio/balok.mp3',
  '/audio/baltang.mp3',
  '/audio/alipit.mp3',
  '/audio/alipugpug.mp3',
  '/audio/alis.mp3',
  '/audio/balisung.mp3',
  '/audio/balisungsung.mp3',
  '/audio/alipup.mp3',
  '/audio/fonda.mp3',
  '/audio/visita.mp3',
  '/audio/oxihenu.mp3',
  '/audio/kaballero.mp3',
  '/audio/senora.mp3',
  '/audio/kampania.mp3',
  '/audio/sobra.mp3',
  '/audio/larawan.mp3',
  '/audio/achara.mp3',
  '/audio/zaragate.mp3',
  '/audio/funsion.mp3',
  '/audio/zapote.mp3',
  '/audio/fachada.mp3',
  '/audio/senorita.mp3',
  '/audio/pasiliu.mp3',
  '/audio/kami.mp3',
  '/audio/examin.mp3',
  '/audio/tuliksa.mp3',
  '/audio/voluntad.mp3',
  '/audio/gerillia.mp3',
  '/audio/magallanes.mp3',
  '/audio/pallat.mp3',
  '/audio/sill.mp3',
  '/audio/sobrepelliz.mp3',
  '/audio/valle.mp3',
  '/audio/iloco.mp3',
  '/audio/pili.mp3',
  '/audio/tili.mp3',
  '/audio/tanara.mp3',
  '/audio/bulldog.mp3',
  '/audio/estrella.mp3',
  '/audio/banos.mp3',
  '/audio/espanya.mp3',
  '/audio/jalapeno.mp3',
  '/audio/jwantenosu.mp3',
  '/audio/malakanan.mp3',
  '/audio/nino.mp3',
  '/audio/ninobonitu.mp3',
  '/audio/ninosantu.mp3',
  '/audio/senor.mp3',
  '/audio/senoritu.mp3',
  '/audio/baligat.mp3',
  '/audio/kollektor.mp3',
  '/audio/kubli.mp3',
  '/audio/folletu.mp3',
  '/audio/preno.mp3',
  '/audio/pinata.mp3',
  '/audio/ahensya.mp3',
  '/audio/banaba.mp3',
  '/audio/banas.mp3',
  '/audio/kompanya.mp3',
  '/audio/laganas.mp3',
  '/audio/anyu.mp3',
  '/audio/abli.mp3',
  '/audio/guli.mp3',
  // K words girl-voice imitation review approved 2026-12-28
  '/audio/kampul.mp3',
  '/audio/kamas.mp3',
  '/audio/kamatsilis.mp3',
  '/audio/kamatutwanan.mp3',
  '/audio/kamau.mp3',
  '/audio/kambing.mp3',
  '/audio/kamia.mp3',
  '/audio/kamias.mp3',
  '/audio/kaministilan.mp3',
  '/audio/kamuning.mp3',
  '/audio/kamutingdutung.mp3',
  '/audio/kana.mp3',
  '/audio/kanan.mp3',
  '/audio/kanaul.mp3',
  '/audio/kanduli.mp3',
  '/audio/kandung.mp3',
  '/audio/kandut.mp3',
  '/audio/kangkang.mp3',
  '/audio/kangkung.mp3',
  '/audio/kanghe.mp3',
  '/audio/kanini.mp3',
  '/audio/kaninu.mp3',
  '/audio/kanita.mp3',
  '/audio/kaniti.mp3',
  '/audio/kanlalamat.mp3',
  '/audio/kanlang.mp3',
  '/audio/kanlung.mp3',
  '/audio/kansung.mp3',
  '/audio/kannyan.mp3',
  '/audio/kantilia.mp3',
  '/audio/kano.mp3',
  '/audio/kanwan.mp3',
  '/audio/kanwanan.mp3',
  '/audio/kunuari.mp3',
  '/audio/kanugtug.mp3',
  '/audio/kapakanan.mp3',
  '/audio/kapad.mp3',
  '/audio/kapahamakan.mp3',
  '/audio/kapampangan.mp3',
  '/audio/kapamu.mp3',
  '/audio/kapapakanan.mp3',
  '/audio/kapat.mp3',
  '/audio/kapilinia.mp3',
  '/audio/kapis.mp3',
  '/audio/kapisanan.mp3',
  '/audio/kapuput.mp3',
  '/audio/karampatan.mp3',
  '/audio/karang.mp3',
  '/audio/karaniwan.mp3',
  '/audio/karas.mp3',
  '/audio/karela.mp3',
  '/audio/kari.mp3',
  '/audio/karinggan.mp3',
  '/audio/kartiliagartilia.mp3',
  '/audio/karug.mp3',
  '/audio/kasa.mp3',
  '/audio/kampanilia.mp3',
  '/audio/kampapalis.mp3',
  '/audio/kampi.mp3',
  // K girl-voice fix 1 approved 2026-12-28
  '/audio/kampung.mp3',
  '/audio/kappuksinu.mp3',
  '/audio/karrot.mp3',
  '/audio/kapaya.mp3',
  // K girl-voice fix 2 approved 2026-12-28
  '/audio/kapkap.mp3',
  // K girl-voice fix 5 approved 2026-12-28
  '/audio/kanlas.mp3',
  // Multi-headword sample review approved 2026-12-28
  '/audio/viva.mp3',
  // Multi-headword fix 1 approved 2026-12-28
  '/audio/abuso.mp3',
  '/audio/akta.mp3',
  '/audio/anonima.mp3',
  '/audio/aguinaldo.mp3',
  '/audio/memak.mp3',
  '/audio/metodista.mp3',
  // Multi-headword fix 2 approved 2026-12-28
  '/audio/akwa.mp3',
  '/audio/walis.mp3',
  // Multi-headword fix 3 approved 2026-12-28
  '/audio/abe.mp3',
  // animál girl-voice imitation approved 2026-12-29 (ah-ni-màl)
  '/audio/animal.mp3',
  // Hosted-audio coverage batch 1 approved 2026-12-30
  '/audio/abad.mp3',
  '/audio/baba-long.mp3',
  '/audio/elefante.mp3',
  '/audio/gadgad.mp3',
  '/audio/halinghing.mp3',
  '/audio/keke.mp3',
  '/audio/mabsi.mp3',
  '/audio/saba.mp3',
  '/audio/tabu.mp3',
  // Hosted-audio coverage batch 1 fix: dadapusa (abrupt punchy)
  '/audio/dadapusa.mp3',
];

// Core data files: cached at install so the dictionary and its search index
// work offline right after the first visit (3.8 MB runtime data).
const DATA_FILES = ['/data/kapampangan-runtime.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      await cache.addAll(SHELL_FILES.map((u) => new Request(u, { cache: 'reload' }))).catch(() => {});
      const dataCache = await caches.open(DATA);
      await dataCache.addAll(DATA_FILES.map((u) => new Request(u, { cache: 'reload' }))).catch(() => {});
      self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== SHELL && k !== DATA).map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Downloads (the Android APK) are never cached: they are large and change
  // with every build. The browser handles them as normal.
  if (url.pathname.startsWith('/downloads/')) return;

  // Large reference PDFs (the Bergaño scan) are never cached either.
  if (url.pathname.startsWith('/bergano/')) return;

  // Data files: cache first, then network (keeps offline search complete).
  if (url.pathname.startsWith('/data/')) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        const res = await fetch(req);
        if (res && res.ok) {
          const cache = await caches.open(DATA);
          cache.put(req, res.clone());
        }
        return res;
      })()
    );
    return;
  }

  // Page navigations: network first, fall back to the cached app shell.
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          const cache = await caches.open(SHELL);
          cache.put('/index.html', res.clone());
          return res;
        } catch {
          return (await caches.match('/index.html')) || (await caches.match('/')) || Response.error();
        }
      })()
    );
    return;
  }

  // Assets: cache first, refresh in the background.
  event.respondWith(
    (async () => {
      const cached = await caches.match(req);
      if (cached) {
        fetch(req)
          .then(async (res) => {
            if (res && res.ok) {
              const cache = await caches.open(SHELL);
              cache.put(req, res.clone());
            }
          })
          .catch(() => {});
        return cached;
      }
      try {
        const res = await fetch(req);
        if (res && res.ok) {
          const cache = await caches.open(SHELL);
          cache.put(req, res.clone());
        }
        return res;
      } catch {
        return Response.error();
      }
    })()
  );
});
