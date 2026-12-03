/* ==== THE MISSION LOG (3 Dec 2026): every mission's field tablet, kept for the cabin's tablet shelf (cabin.html). One
   copy in each page that writes or reads it (grounds, quarters, drum, cabin): keep the copies the same.
   moonracer.log = [ { at, site, name, title, done, of, clock, missed, key, newKey, gate, debriefed, words[],
                       height, reads[], samples[], scans[], photos[] } ]   oldest first.
   MRLOG.get()           the list (the first time, the last mission already flown is filed from moonracer.last and
                         moonracer.findings; missions before that were never kept).
   MRLOG.add(e)          files a finished mission; if the browser runs out of room the oldest tablets give up their
                         photographs first.
   MRLOG.mark(at, o)     adds to the tablet filed at that time (the captain's words, at the debrief).
   MRLOG.cabin()         is the cabin yours: given at the first debrief (moonracer.cabin), or any mission debriefed
                         before cabins were built.                                                                       */
const MRLOG = (() => {
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  function put(L) { for (let pass = 0; pass <= L.length; pass++) { try { localStorage.setItem('moonracer.log', JSON.stringify(L)); return true; } catch (e) { const old = L.find(t => (t.photos || []).length); if (!old) return false; old.photos = []; old.photosGone = true; } } return false; }
  function get() { let L = J('moonracer.log', null); if (Array.isArray(L)) return L; L = [];
    const last = J('moonracer.last', null), F = J('moonracer.findings', null);
    if (last && last.site) { const f = F && F.site === last.site ? F : {}; L.push({ ...last, height: f.height || null, reads: f.reads || [], samples: f.samples || [], scans: f.scans || [], photos: (f.photos || []).slice(-6), words: last.debriefed ? [] : null }); }
    put(L); return L; }
  function add(e) { const L = get(); if (L.some(t => t.at === e.at)) return; L.push(e); put(L); }
  function mark(at, o) { const L = get(), t = L.find(t => t.at === at); if (!t) return; Object.assign(t, o); put(L); }
  function cabin() { if (localStorage.getItem('moonracer.cabin')) return true; const last = J('moonracer.last', null); return !!(last && last.debriefed); }
  return { get, add, mark, cabin }; })();
