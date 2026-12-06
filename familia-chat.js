(function() {
  var FB_URL = 'https://' + 'mm-hotels-club-default-rtdb.europe-west1.firebasedatabase.app';
  var PIN = '1325';
  var e2eeKey = localStorage.getItem('mm_fam_key') || 'MM-FAMILIA-2026';
  var activeRoom = 'Familia-Main', stream = null, typeTimer = null, wpDb = null;
  var devId = localStorage.getItem('mm_dev') || ('d_' + Math.random().toString(36).slice(2, 8));
  localStorage.setItem('mm_dev', devId);

  var dbReq = indexedDB.open('MMFamiliaChatDB', 1);
  dbReq.onupgradeneeded = function(e) { e.target.result.createObjectStore('wp'); };
  dbReq.onsuccess = function(e) { wpDb = e.target.result; applyWp(); };

  var rooms = new Array(
    { id: 'Familia-Main', name: 'La Familia Lounge', icon: '👑', sub: 'online · Main Family Room' },
    { id: 'Familia-Celebration', name: 'Celebration & Dinner', icon: '🥂', sub: 'online · Menu, Cake & Toast' },
    { id: 'Familia-Music', name: 'DJ & Dance Floor', icon: '🎶', sub: 'online · Song Requests' },
    { id: 'Familia-Travel', name: 'Flights & Arrivals', icon: '✈️', sub: 'online · Tel Aviv · Mexico · Chicago · Russia · Colombia' }
  );
  var unread = {};

  var css = document.createElement('style');
  css.textContent =
    '.wa-hdr{background:linear-gradient(135deg,#020e09,#072419 60%,#2b050c);padding:9px 12px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #d4af37;gap:6px}' +
    '.wa-body{flex:1;display:flex;overflow:hidden}' +
    '.wa-side{width:245px;background:#041710;border-right:1px solid rgba(212,175,55,0.4);overflow-y:auto}' +
    '.wa-chat{flex:1;display:flex;flex-direction:column;background-color:#03130d;background-image:radial-gradient(rgba(212,175,55,0.12) 1px,transparent 1px);background-size:18px 18px}' +
    '.wa-item{padding:11px;border-bottom:1px solid rgba(212,175,55,0.2);cursor:pointer;display:flex;align-items:center;gap:9px}' +
    '.wa-item.act,.wa-item:hover{background:#0a3324}' +
    '.wa-av{width:36px;height:36px;border-radius:50%;background:radial-gradient(circle,#660d1e,#2b050c);border:1px solid #d4af37;display:flex;align-items:center;justify-content:center;flex-shrink:0}' +
    '.wa-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}' +
    '.wa-b{max-width:80%;padding:8px 11px;border-radius:12px;font-size:0.85rem;line-height:1.4;word-break:break-word}' +
    '.wa-me{align-self:flex-end;background:linear-gradient(135deg,#660d1e,#3b0711);border:1px solid #d4af37;border-top-right-radius:2px}' +
    '.wa-th{align-self:flex-start;background:#072419;border:1px solid rgba(212,175,55,0.55);border-top-left-radius:2px}' +
    '.wa-meta{font-size:0.64rem;color:#cbbd99;margin-top:4px;display:flex;justify-content:flex-end;gap:4px}' +
    '.wa-bar{background:#020e09;border-top:1px solid #d4af37;padding:8px;display:flex;gap:6px;align-items:center}' +
    '.wa-in{flex:1;background:#072419;border:1px solid #d4af37;border-radius:20px;padding:8px 13px;color:#fbf7ee;font-family:Georgia,serif;font-size:0.84rem;outline:none}' +
    '.wa-ic{background:#0a3324;border:1px solid #d4af37;color:#fae696;width:34px;height:34px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0}' +
    '.wa-send{background:#d4af37;border:none;color:#04150e;width:36px;height:36px;border-radius:50%;font-weight:bold;cursor:pointer;flex-shrink:0}' +
    '.wa-save{display:inline-block;margin-top:5px;background:#020e09;border:1px solid #d4af37;color:#fae696;border-radius:6px;padding:3px 8px;font-size:0.68rem;text-decoration:none}' +
    '@media(max-width:640px){.wa-side{width:100%}.wa-side.hide-m{display:none}.wa-chat.hide-m{display:none}}';
  document.head.appendChild(css);

  var chatTab = document.getElementById('tab-chat');
  if (!chatTab) return;
  chatTab.style.cssText = 'height:calc(100vh - 130px);max-width:960px;width:100%;margin:0 auto;border-left:1px solid rgba(212,175,55,0.3);border-right:1px solid rgba(212,175,55,0.3);';
  chatTab.innerHTML =
    '<div class="wa-hdr">' +
      '<div style="display:flex;align-items:center;gap:8px;min-width:0;">' +
        '<button id="waBackM" class="btn" style="display:none;padding:4px 9px;">←</button>' +
        '<div id="waHdrAv" class="wa-av">👑</div>' +
        '<div style="min-width:0;">' +
          '<div id="waRoomTitle" style="font-weight:bold;font-size:0.88rem;color:#fae696;">La Familia Lounge</div>' +
          '<div id="waTyping" style="font-size:0.66rem;color:#cbbd99;">🟢 Live · AES-256-GCM Encrypted</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:5px;">' +
        '<button id="waWpBtn" class="btn" style="padding:4px 9px;">🖼️ Wallpaper</button>' +
        '<button id="waKeyBtn" class="btn" style="padding:4px 9px;">🔑 Key</button>' +
      '</div>' +
    '</div>' +
    '<div id="waPresBar" style="background:#020e09;border-bottom:1px solid rgba(212,175,55,0.4);padding:5px 12px;font-size:0.7rem;color:#fae696;overflow-x:auto;white-space:nowrap;">🟢 Online Now: FAMILIA VIP (You)</div>' +
    '<div id="waWpBar" style="display:none;background:#020e09;padding:6px 10px;border-bottom:1px solid rgba(212,175,55,0.4);gap:6px;flex-wrap:wrap;align-items:center;">' +
      '<label class="btn gold" style="padding:4px 9px;">📷 Upload Wallpaper<input id="waWpIn" type="file" accept="image/*" hidden /></label>' +
      '<button id="waWpCrim" class="btn" style="padding:4px 9px;">🍷 Crimson</button>' +
      '<button id="waWpRst" class="btn" style="padding:4px 9px;">↺ Default</button>' +
    '</div>' +
    '<div class="wa-body">' +
      '<div id="waSide" class="wa-side">' +
        '<div style="padding:8px;border-bottom:1px solid rgba(212,175,55,0.3);display:flex;gap:6px;">' +
          '<input id="waAlias" class="inp" style="margin:0;padding:6px 9px;font-size:0.76rem;" value="FAMILIA VIP" placeholder="Your Name" />' +
          '<button id="waClrBtn" class="btn" style="padding:4px 9px;">🗑</button>' +
        '</div>' +
        '<div id="waRoomList"></div>' +
      '</div>' +
      '<div id="waChat" class="wa-chat hide-m">' +
        '<div id="waMsgs" class="wa-msgs"></div>' +
        '<div class="wa-bar">' +
          '<label class="wa-ic">📷<input id="waPhotoIn" type="file" accept="image/*" hidden /></label>' +
          '<label class="wa-ic">🎬<input id="waVideoIn" type="file" accept="video/*" hidden /></label>' +
          '<label class="wa-ic">🎵<input id="waMusicIn" type="file" accept="audio/*" hidden /></label>' +
          '<input id="waTextIn" class="wa-in" type="text" placeholder="Message familia..." />' +
          '<button id="waSendBtn" class="wa-send">➤</button>' +
        '</div>' +
      '</div>' +
    '</div>';

   var aliasEl = document.getElementById('waAlias');
  if (localStorage.getItem('mm_fam_alias')) aliasEl.value = localStorage.getItem('mm_fam_alias');

  function updateNavBadge() {
    var t = 0; Object.keys(unread).forEach(function(k) { t += (Reflect.get(unread, k) || 0); });
    var b = document.getElementById('n-chat');
    if (b) b.textContent = t > 0 ? ('💬 Chat (' + t + ')') : '💬 Chat';
  }

  function applyWp() {
    var cp = document.getElementById('waChat'), p = localStorage.getItem('mm_fam_wp');
    if (!wpDb) return;
    wpDb.transaction('wp', 'readonly').objectStore('wp').get('chat_wp').onsuccess = function(e) {
      var rec = e.target.result;
      if (rec && rec.buf) {
        var u = URL.createObjectURL(new Blob(new Array(rec.buf), { type: rec.type }));
        cp.style.backgroundImage = 'linear-gradient(rgba(3,19,13,0.68),rgba(3,19,13,0.82)),url(' + u + ')';
        cp.style.backgroundSize = 'cover';
      } else if (p === 'crimson') {
        cp.style.backgroundImage = 'radial-gradient(circle at top,#520917,#24040a 70%,#0a0204)';
        cp.style.backgroundSize = 'cover';
      } else {
        cp.style.backgroundImage = 'radial-gradient(rgba(212,175,55,0.12) 1px,transparent 1px)';
        cp.style.backgroundSize = '18px 18px';
      }
    };
  }
  document.getElementById('waWpBtn').onclick = function() { var b = document.getElementById('waWpBar'); b.style.display = b.style.display === 'none' ? 'flex' : 'none'; };
  document.getElementById('waWpIn').onchange = function(e) {
    var f = e.target.files.item(0); if (!f || !wpDb) return;
    f.arrayBuffer().then(function(buf) {
      var tx = wpDb.transaction('wp', 'readwrite'); tx.objectStore('wp').put({ buf: buf, type: f.type }, 'chat_wp');
      tx.oncomplete = function() { localStorage.removeItem('mm_fam_wp'); applyWp(); };
    });
  };
  document.getElementById('waWpCrim').onclick = function() { if (wpDb) wpDb.transaction('wp', 'readwrite').objectStore('wp').delete('chat_wp'); localStorage.setItem('mm_fam_wp', 'crimson'); applyWp(); };
  document.getElementById('waWpRst').onclick = function() { if (wpDb) wpDb.transaction('wp', 'readwrite').objectStore('wp').delete('chat_wp'); localStorage.removeItem('mm_fam_wp'); applyWp(); };

  function aesKey() {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(PIN + ':' + e2eeKey), 'PBKDF2', false, new Array('deriveKey')).then(function(bk) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('MM-FAMILIA-SALT'), iterations: 100000, hash: 'SHA-256' }, bk, { name: 'AES-GCM', length: 256 }, false, new Array('encrypt', 'decrypt'));
    });
  }
  function toB64(buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.byteLength; i++) s += String.fromCharCode(u.at(i)); return btoa(s); }
  function fromB64(b) { var s = atob(b), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u.set(new Array(s.charCodeAt(i)), i); return u.buffer; }
  function encObj(obj) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return aesKey().then(function(k) { return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(JSON.stringify(obj))); })
      .then(function(c) { return { iv: toB64(iv.buffer), ct: toB64(c), dev: devId, read: false }; });
  }
  function decObj(pkt) {
    if (!pkt || !pkt.iv || !pkt.ct) return Promise.resolve(null);
    return aesKey().then(function(k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(fromB64(pkt.iv)) }, k, fromB64(pkt.ct)); })
      .then(function(p) { var o = JSON.parse(new TextDecoder().decode(p)); o.dev = pkt.dev; o.read = !!pkt.read; return o; })
      .catch(function() { return { who: 'Encrypted', text: '🔒 [Wrong E2EE Key]', time: '', dev: pkt.dev, read: false }; });
  }

  function sKey(r) { return 'mm_fam_msg_' + r; }
  function getMap(r) { try { return JSON.parse(localStorage.getItem(sKey(r))) || {}; } catch (e) { return {}; } }
  function setMap(r, m) { try { localStorage.setItem(sKey(r), JSON.stringify(m)); } catch (e) {} }
  function fbRoom(r) { return FB_URL + '/mmcc_e2ee/' + PIN + '/' + encodeURIComponent(r); }

  function getOut() { try { return JSON.parse(localStorage.getItem('mm_fam_out')) || new Array(); } catch (e) { return new Array(); } }
  function setOut(a) { try { localStorage.setItem('mm_fam_out', JSON.stringify(a)); } catch (e) {} }
  function flushOut() {
    if (!navigator.onLine) return;
    var box = getOut(); if (!box.length) return;
    var it = box.at(0);
    encObj(it.msg).then(function(pkg) {
      return fetch(fbRoom(it.room) + '/msgs/' + it.key + '.json', { method: 'PUT', body: JSON.stringify(pkg) });
    }).then(function(res) {
      if (!res || !res.ok) throw new Error('err');
      var m = getMap(it.room);
      if (Reflect.get(m, it.key)) { Reflect.get(m, it.key).queued = false; setMap(it.room, m); if (it.room === activeRoom) renderMsgs(); }
      var rest = getOut().slice(1); setOut(rest); if (rest.length) flushOut();
    }).catch(function() {});
  }
  window.addEventListener('online', function() { flushOut(); connect(); });

  function renderSide() {
    var list = document.getElementById('waRoomList'); list.innerHTML = '';
    rooms.forEach(function(rm) {
      var d = document.createElement('div'); d.className = 'wa-item' + (rm.id === activeRoom ? ' act' : '');
      var u = Reflect.get(unread, rm.id) || 0;
      d.innerHTML = '<div class="wa-av">' + rm.icon + '</div><div style="flex:1;min-width:0;"><div style="display:flex;justify-content:space-between;"><strong style="font-size:0.84rem;color:#fae696;">' + rm.name + '</strong>' + (u > 0 ? '<span style="background:#d4af37;color:#04150e;border-radius:999px;padding:1px 7px;font-size:0.66rem;font-weight:bold;">' + u + '</span>' : '') + '</div><div style="font-size:0.71rem;color:#cbbd99;">' + rm.sub + '</div></div>';
      d.onclick = function() {
        activeRoom = rm.id; Reflect.set(unread, rm.id, 0); updateNavBadge();
        document.getElementById('waHdrAv').textContent = rm.icon;
        document.getElementById('waRoomTitle').textContent = rm.name;
        document.getElementById('waSide').classList.add('hide-m');
        document.getElementById('waChat').classList.remove('hide-m');
        document.getElementById('waBackM').style.display = 'inline-block';
        renderSide(); renderMsgs(); connect(); pingPres();
      };
      list.appendChild(d);
    });
  }

  function saveBtn(url, fn, lbl) { var a = document.createElement('a'); a.className = 'wa-save'; a.href = url; a.download = fn; a.textContent = '⬇ Save ' + lbl; return a; }

  function renderMsgs() {
    var box = document.getElementById('waMsgs'), map = getMap(activeRoom), keys = Object.keys(map).sort();
    box.innerHTML = '<div style="align-self:center;background:#020e09;border:1px solid rgba(212,175,55,0.45);color:#fae696;font-size:0.68rem;padding:5px 11px;border-radius:8px;margin-bottom:4px;text-align:center;">🔒 End-to-End Encrypted Familia Lounge</div>';
    keys.forEach(function(k) {
      var m = Reflect.get(map, k); if (!m) return;
      var me = (m.dev === devId), b = document.createElement('div'); b.className = 'wa-b ' + (me ? 'wa-me' : 'wa-th');
      if (!me) { var s = document.createElement('div'); s.style.cssText = 'font-size:0.7rem;font-weight:bold;color:#fae696;margin-bottom:2px;'; s.textContent = m.who; b.appendChild(s); }
      if (m.text) { var t = document.createElement('div'); t.textContent = m.text; b.appendChild(t); }
      if (m.img) { var im = document.createElement('img'); im.src = m.img; im.style.cssText = 'max-width:100%;max-height:210px;border-radius:8px;border:1px solid #d4af37;margin-top:5px;display:block;'; b.appendChild(im); b.appendChild(saveBtn(m.img, m.fileName || 'FamiliaPhoto.jpg', 'Photo')); }
      if (m.mediaData) {
        if (m.mediaKind === 'video') { var v = document.createElement('video'); v.controls = true; v.playsInline = true; v.src = m.mediaData; v.style.cssText = 'max-width:100%;max-height:200px;border-radius:8px;border:1px solid #d4af37;margin-top:5px;display:block;background:#000;'; b.appendChild(v); b.appendChild(saveBtn(m.mediaData, m.fileName || 'FamiliaVideo.mp4', 'Video')); }
        else if (m.mediaKind === 'audio') { var a = document.createElement('audio'); a.controls = true; a.src = m.mediaData; a.style.cssText = 'width:210px;max-width:100%;height:34px;margin-top:5px;display:block;'; b.appendChild(a); b.appendChild(saveBtn(m.mediaData, m.fileName || 'FamiliaSong.mp3', 'Music')); }
      }
      var meta = document.createElement('div'); meta.className = 'wa-meta';
      var ic = m.queued ? '🕒' : (m.read ? '✓✓' : '✓');
      meta.innerHTML = (m.time || '') + (me ? (' <span style="color:' + (m.read ? '#fae696' : '#cbbd99') + ';font-weight:bold;">' + ic + '</span>') : '');
      b.appendChild(meta); box.appendChild(b);
      if (!me && !m.read && navigator.onLine) {
        m.read = true; setMap(activeRoom, map);
        fetch(fbRoom(activeRoom) + '/msgs/' + k + '/read.json', { method: 'PUT', body: 'true' }).catch(function(){});
      }
    });
    box.scrollTop = box.scrollHeight;
  }

  function sendMsg(obj) {
    var who = aliasEl.value.trim() || 'FAMILIA VIP'; localStorage.setItem('mm_fam_alias', who);
    var k = 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    obj.who = who; obj.dev = devId; obj.read = false; obj.queued = !navigator.onLine;
    obj.time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    var map = getMap(activeRoom); Reflect.set(map, k, obj); setMap(activeRoom, map); renderMsgs();
    var q = getOut(); q.push({ room: activeRoom, key: k, msg: obj }); setOut(q); flushOut();
  }

  function connect() {
    if (stream) { stream.close(); stream = null; }
    if (!navigator.onLine) return;
    stream = new EventSource(fbRoom(activeRoom) + '.json');
    stream.addEventListener('put', function(ev) {
      try {
        var pkt = JSON.parse(ev.data);
        if (pkt.path === '/' && pkt.data && pkt.data.msgs) {
          var rm = pkt.data.msgs;
          Promise.all(Object.keys(rm).map(function(k) { return decObj(Reflect.get(rm, k)).then(function(d) { return { k: k, d: d }; }); })).then(function(arr) {
            var c = getMap(activeRoom); arr.forEach(function(x) { if (x.d) Reflect.set(c, x.k, x.d); }); setMap(activeRoom, c); renderMsgs();
          });
        } else if (pkt.path.indexOf('/msgs/') === 0) {
          var pts = pkt.path.split('/'), mk = pts.at(2), map = getMap(activeRoom);
          if (pts.length === 3 && pkt.data) {
            decObj(pkt.data).then(function(d) { if (d) { Reflect.set(map, mk, d); setMap(activeRoom, map); renderMsgs(); } });
          } else if (pts.length === 4 && pts.at(3) === 'read' && Reflect.get(map, mk)) {
            Reflect.get(map, mk).read = !!pkt.data; setMap(activeRoom, map); renderMsgs();
          }
        } else if (pkt.path === '/typing') {
          document.getElementById('waTyping').textContent = (pkt.data && pkt.data.dev !== devId && (Date.now() - pkt.data.at) < 4000) ? '✍️ typing...' : '🟢 Live · AES-256-GCM Encrypted';
        }
      } catch (e) {}
    });
  }

  function pingPres() {
    var bar = document.getElementById('waPresBar');
    if (!navigator.onLine) { bar.textContent = '🕒 Offline Mode'; return; }
    var who = aliasEl.value.trim() || 'FAMILIA VIP';
    var url = FB_URL + '/mmcc_presence/' + PIN + '/' + encodeURIComponent(activeRoom);
    fetch(url + '/' + devId + '.json', { method: 'PUT', body: JSON.stringify({ who: who, at: Date.now() }) })
      .then(function() { return fetch(url + '.json'); }).then(function(r) { return r.json(); }).then(function(d) {
        if (!d) return;
        var now = Date.now(), list = new Array();
        Object.keys(d).forEach(function(k) { var e = Reflect.get(d, k); if (e && (now - e.at) < 35000) list.push(k === devId ? (e.who + ' (You)') : e.who); });
        bar.textContent = '🟢 Online Now (' + list.length + '): ' + (list.length ? list.join(' · ') : who);
      }).catch(function() {});
  }

  document.getElementById('waBackM').onclick = function() { document.getElementById('waSide').classList.remove('hide-m'); document.getElementById('waChat').classList.add('hide-m'); document.getElementById('waBackM').style.display = 'none'; };
  document.getElementById('waKeyBtn').onclick = function() { var k = prompt('Shared E2EE Passphrase:', e2eeKey); if (k && k.trim()) { e2eeKey = k.trim(); localStorage.setItem('mm_fam_key', e2eeKey); renderMsgs(); connect(); } };
  document.getElementById('waSendBtn').onclick = function() { var i = document.getElementById('waTextIn'), t = i.value.trim(); if (t) { sendMsg({ text: t }); i.value = ''; } };
  document.getElementById('waTextIn').onkeydown = function(e) { if (e.key === 'Enter') document.getElementById('waSendBtn').click(); };
  document.getElementById('waTextIn').oninput = function() {
    if (!navigator.onLine) return; clearTimeout(typeTimer);
    fetch(fbRoom(activeRoom) + '/typing.json', { method: 'PUT', body: JSON.stringify({ dev: devId, at: Date.now() }) }).catch(function(){});
    typeTimer = setTimeout(function() { fetch(fbRoom(activeRoom) + '/typing.json', { method: 'DELETE' }).catch(function(){}); }, 2200);
  };
  document.getElementById('waPhotoIn').onchange = function(e) {
    var f = e.target.files.item(0); if (!f) return;
    var r = new FileReader(); r.onload = function(ev) {
      var im = new Image(); im.onload = function() {
        var sc = Math.min(1, 520 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        sendMsg({ text: document.getElementById('waTextIn').value.trim(), img: c.toDataURL('image/jpeg', 0.82), fileName: f.name });
        document.getElementById('waTextIn').value = ''; e.target.value = '';
      }; im.src = ev.target.result;
    }; r.readAsDataURL(f);
  };
  function sendMedia(file, kind) {
    if (!file) return;
    var cap = document.getElementById('waTextIn').value.trim(); document.getElementById('waTextIn').value = '';
    var r = new FileReader(); r.onload = function(ev) { sendMsg({ text: cap || ((kind === 'video' ? '🎬 ' : '🎵 ') + file.name), mediaKind: kind, mediaData: ev.target.result, fileName: file.name }); }; r.readAsDataURL(file);
  }
  document.getElementById('waVideoIn').onchange = function(e) { sendMedia(e.target.files.item(0), 'video'); e.target.value = ''; };
  document.getElementById('waMusicIn').onchange = function(e) { sendMedia(e.target.files.item(0), 'audio'); e.target.value = ''; };
  document.getElementById('waClrBtn').onclick = function() { if (confirm('Clear room?')) { localStorage.removeItem(sKey(activeRoom)); renderMsgs(); if (navigator.onLine) fetch(fbRoom(activeRoom) + '/msgs.json', { method: 'DELETE' }).catch(function(){}); } };
  aliasEl.addEventListener('change', pingPres);

  window.connectChat = function() { renderSide(); renderMsgs(); connect(); flushOut(); pingPres(); };
  setInterval(pingPres, 12000);
})();
