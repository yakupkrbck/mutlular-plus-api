// ============================================================================
// Mutlular Plus API — Cloudflare Worker
// server.ts'teki Express rotalarının aynısı; ince bir uyarlayıcıyla Worker'da çalışır.
// (Sahte çalışan /api/burulas/card/topup rotası bilerek KALDIRILDI.)
// ============================================================================
const ALLOWED_ORIGINS = [
    'https://www.mutlularhaber.com',
    'https://mutlularhaber.com',
    'https://yakupkrbck.github.io',
    'http://localhost:3000',
    'http://localhost:5173',
    // Android uygulaması (Capacitor WebView) kaynakları
    'https://localhost',
    'capacitor://localhost',
];
// Önbellek süreleri (saniye): kota ve CPU tasarrufu için
const CACHE_TTL = [
    [/^\/api\/kesintiler\//, 600],
    [/^\/api\/burulas\/realtime\//, 15],
    [/^\/api\/burulas\/(prices|stops|schedule)\//, 21600],
];
const TEST_PAGE = String.raw `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>API testi</title>
<style>
body{font-family:Roboto,system-ui,sans-serif;margin:0;padding:16px;background:#fff;color:#111}
@media (prefers-color-scheme: dark){body{background:#0f172a;color:#f1f5f9}}
h1{font-size:20px;margin:0 0 4px}
p{color:#6b7280;font-size:13px;margin:0 0 14px}
.row{display:flex;gap:10px;align-items:flex-start;padding:12px;border-radius:12px;background:rgba(127,127,127,.12);margin-bottom:8px}
.ic{font-size:20px;line-height:1.2}
.nm{font-weight:700;font-size:15px}
.dt{font-size:12.5px;color:#6b7280;margin-top:2px;word-break:break-word}
button{width:100%;border:0;border-radius:12px;background:#f97316;color:#fff;font-size:16px;font-weight:700;padding:14px;margin:6px 0 14px}
</style></head><body>
<h1>Mutlular Plus API testi</h1>
<p>Her özellik ayrı ayrı denenir. Bittiğinde bu ekranın görüntüsünü gönder.</p>
<button id="go" type="button">Yeniden test et</button>
<div id="out"></div>
<script>
var CHECKS=[
 ['Kesinti özeti','/api/kesintiler/summary'],
 ['Elektrik kesintileri (UEDAŞ)','/api/kesintiler/uedas'],
 ['Su kesintileri (BUSKİ)','/api/kesintiler/buski'],
 ['Nöbetçi eczaneler','/api/nobetci-eczaneler?ilce=osmangazi'],
 ['Canlı otobüs (15H)','/api/burulas/realtime/15H'],
 ['Duraklar (15H)','/api/burulas/stops/15H'],
 ['Sefer saatleri (15H)','/api/burulas/schedule/15H'],
 ['Bildirim sunucusu ayarı (FCM)','/api/push/status'],
 ['Fotoğraf yükleme imzası ayarı','/api/upload-status']
];
function countItems(j){
  if(Array.isArray(j)) return j.length;
  var best=-1;
  (function walk(o,d){
    if(d>3||!o||typeof o!=='object') return;
    Object.keys(o).forEach(function(k){
      var v=o[k];
      if(Array.isArray(v)){ if(v.length>best) best=v.length; }
      else walk(v,d+1);
    });
  })(j,0);
  return best;
}
function findSource(j){
  var found=null;
  (function walk(o,d){
    if(found||d>3||!o||typeof o!=='object') return;
    if(typeof o.source==='string'){ found=o.source; return; }
    Object.keys(o).forEach(function(k){ if(!found) walk(o[k],d+1); });
  })(j,0);
  return found;
}
function row(name){
  var d=document.createElement('div'); d.className='row';
  d.innerHTML='<div class="ic">⏳</div><div><div class="nm"></div><div class="dt">deneniyor…</div></div>';
  d.querySelector('.nm').textContent=name;
  document.getElementById('out').appendChild(d);
  return d;
}
async function run(){
  var out=document.getElementById('out'); out.innerHTML='';
  var go=document.getElementById('go'); go.disabled=true;
  var okCount=0;
  for(var i=0;i<CHECKS.length;i++){
    var r=row(CHECKS[i][0]); var t0=Date.now();
    try{
      var res=await fetch(CHECKS[i][1]);
      var txt=await res.text(); var j=null;
      try{ j=JSON.parse(txt); }catch(e){}
      var ms=((Date.now()-t0)/1000).toFixed(1)+' sn';
      if(!j){ r.querySelector('.ic').textContent='❌'; r.querySelector('.dt').textContent='HTTP '+res.status+' · JSON değil: '+txt.slice(0,160); }
      else if(res.status!==200||j.success===false){ r.querySelector('.ic').textContent='❌'; r.querySelector('.dt').textContent='HTTP '+res.status+' · '+(j.error||j.message||'hata')+' · '+ms; }
      else{
        var n=countItems(j);
        var src=findSource(j);
        var srcTxt=src?(' · kaynak: '+src):'';
        var isBackup=src&&/LOCAL|FALLBACK|MOCK/i.test(src);
        if(isBackup){ r.querySelector('.ic').textContent='⚠️'; r.querySelector('.dt').textContent='YEDEK VERİ gösteriliyor (canlı kaynak alınamadı)'+srcTxt+' · '+ms; }
        else if(n===0){ r.querySelector('.ic').textContent='⚠️'; r.querySelector('.dt').textContent='Yanıt geldi ama kayıt yok (sefer/veri olmayabilir)'+srcTxt+' · '+ms; okCount++; }
        else{ r.querySelector('.ic').textContent='✅'; r.querySelector('.dt').textContent=(n>0?n+' kayıt':'Yanıt geldi')+srcTxt+' · '+ms; okCount++; }
      }
    }catch(e){ r.querySelector('.ic').textContent='❌'; r.querySelector('.dt').textContent='Bağlantı hatası: '+e.message; }
  }
  var s=document.createElement('p'); s.style.fontWeight='700'; s.textContent='Sonuç: '+okCount+' / '+CHECKS.length+' çalışıyor'; out.appendChild(s);
  go.disabled=false;
}
document.getElementById('go').addEventListener('click',run);
run();
</script></body></html>`;
// ---------------------------------------------------------------------------
// Cloudinary imzalı yükleme: yalnızca giriş yapmış Firebase kullanıcılarına imza verilir.
// Gizli değerler Cloudflare'de "Secret" olarak tutulur (repoda yok):
//   CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
// ---------------------------------------------------------------------------
const FIREBASE_PROJECT_ID = 'mutlular-haber';
const CLOUDINARY_CLOUD_NAME = 'dn2wanvcr';
const UPLOAD_FOLDER = 'mutlular';
const ALLOWED_FORMATS = 'jpg,jpeg,png,webp';
const VIDEO_FOLDER = 'mutlular/video';
const VIDEO_FORMATS = 'mp4,mov,webm,m4v';
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let jwksCache = null;
const signCounters = new Map();
function b64urlToBytes(b64url) {
    const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++)
        out[i] = bin.charCodeAt(i);
    return out;
}
async function getJwks() {
    const now = Date.now();
    if (jwksCache && jwksCache.exp > now)
        return jwksCache.keys;
    const res = await fetch(JWKS_URL);
    if (!res.ok)
        throw new Error('jwks');
    const json = await res.json();
    jwksCache = { keys: json.keys || [], exp: now + 60 * 60 * 1000 };
    return jwksCache.keys;
}
// Firebase ID token'ını (RS256) Google'ın açık anahtarlarıyla doğrular.
async function verifyFirebaseToken(token) {
    try {
        const parts = token.split('.');
        if (parts.length !== 3)
            return null;
        const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])));
        const payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1])));
        if (header.alg !== 'RS256' || !header.kid)
            return null;
        const keys = await getJwks();
        const jwk = keys.find((k) => k.kid === header.kid);
        if (!jwk)
            return null;
        const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
        const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
        if (!ok)
            return null;
        const nowSec = Math.floor(Date.now() / 1000);
        if (payload.aud !== FIREBASE_PROJECT_ID)
            return null;
        if (payload.iss !== 'https://securetoken.google.com/' + FIREBASE_PROJECT_ID)
            return null;
        if (typeof payload.exp !== 'number' || payload.exp < nowSec)
            return null;
        if (typeof payload.iat === 'number' && payload.iat > nowSec + 300)
            return null;
        if (!payload.sub || typeof payload.sub !== 'string')
            return null;
        return { uid: payload.sub, authTime: typeof payload.auth_time === 'number' ? payload.auth_time : 0 };
    }
    catch {
        return null;
    }
}
async function sha1Hex(text) {
    const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
// ---------------------------------------------------------------------------
// Hesap silme (Google Play zorunluluğu): kişinin tüm verisini ve Firebase hesabını kalıcı olarak siler.
// Güvenlik: son 10 dakika içinde yeniden doğrulama şart; yönetici/editör hesapları uygulamadan silinemez.
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Mahalle anketi: oy verme. Sunucu tarafında tek atomik işlemle (oy kaydı + sayaçlar) yazılır:
// bir kişi bir ankete yalnızca bir kez oy verebilir, sayaçlar istemciden değiştirilemez.
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Kısa süreli önbellek: önce belleğe (isolate içinde; her adreste çalışır), sonra Cache API'ye bakar.
// Cloudflare Cache API *.workers.dev adreslerinde çalışmaz; bellek katmanı sayesinde önbellek,
// yinelenen okuma koruması ve YouTube kota koruması workers.dev üzerinde de işler.
// ---------------------------------------------------------------------------
const memCache = new Map();
function memGet(key) {
    const e = memCache.get(key);
    if (!e)
        return undefined;
    if (e.exp < Date.now()) {
        memCache.delete(key);
        return undefined;
    }
    return e.value;
}
function memSet(key, value, ttlMs) {
    if (memCache.size > 5000) {
        const now = Date.now();
        for (const [k, v] of memCache)
            if (v.exp < now)
                memCache.delete(k);
        if (memCache.size > 5000)
            memCache.clear();
    }
    memCache.set(key, { exp: Date.now() + ttlMs, value });
}
async function cacheGetText(key) {
    const m = memGet(key);
    if (m !== undefined)
        return m;
    if (typeof caches === 'undefined')
        return undefined;
    try {
        const hit = await caches.default.match(new Request('https://cache.internal/' + encodeURIComponent(key)));
        if (hit) {
            const t = await hit.text();
            memSet(key, t, 30_000);
            return t;
        }
    }
    catch { }
    return undefined;
}
async function cachePutText(key, text, ttlSec) {
    memSet(key, text, ttlSec * 1000);
    if (typeof caches === 'undefined')
        return;
    try {
        await caches.default.put(new Request('https://cache.internal/' + encodeURIComponent(key)), new Response(text, { headers: { 'Cache-Control': `public, max-age=${ttlSec}` } }));
    }
    catch { }
}
// ---------------------------------------------------------------------------
// YouTube canlı yayın algılama (vitrinde canlı yayın göstermek için)
// Ayarlar: Firestore `plus_ayarlar/canli` { kanal, sabitVideo } • Gizli anahtar: YOUTUBE_API_KEY (Worker secret)
// Kota: 2 istek/kontrol (playlistItems + videos = 2 birim); sonuç 60 sn önbelleğe alınır, kullanıcı sayısından bağımsız.
// ---------------------------------------------------------------------------
const YT_API = 'https://www.googleapis.com/youtube/v3';
const ytChannelCache = new Map();
async function fsGetService(env, path) {
    const access = await getServiceAccountToken(env);
    const res = await fetch(`${FS_BASE}/${path}`, { headers: { Authorization: `Bearer ${access}` } });
    if (res.status === 404)
        return null;
    if (!res.ok)
        throw new Error('Firestore okuma hatası ' + res.status);
    const doc = await res.json();
    return fsDecodeFields(doc.fields || {});
}
function ytVideoIdFrom(input) {
    const t = String(input || '').trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(t))
        return t;
    const m = t.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/);
    return m ? m[1] : '';
}
async function resolveYtChannelId(kanal, key) {
    const k = String(kanal || '').trim();
    const direct = k.match(/(UC[A-Za-z0-9_-]{22})/);
    if (direct)
        return direct[1];
    const h = k.match(/@([A-Za-z0-9._-]+)/);
    if (!h)
        return null;
    const cached = ytChannelCache.get(h[1]);
    if (cached && cached.exp > Date.now())
        return cached.id;
    const r = await fetch(`${YT_API}/channels?part=id&forHandle=${encodeURIComponent('@' + h[1])}&key=${key}`);
    if (!r.ok)
        throw new Error('YouTube kanal sorgusu ' + r.status);
    const j = await r.json();
    const id = j.items?.[0]?.id || null;
    if (id)
        ytChannelCache.set(h[1], { id, exp: Date.now() + 86400_000 });
    return id;
}
async function checkYoutubeLive(env) {
    const key = env.YOUTUBE_API_KEY;
    if (!key)
        return { configured: false, reason: 'no_api_key', live: false };
    const ayar = (await fsGetService(env, 'plus_ayarlar/canli')) || {};
    const sabit = ytVideoIdFrom(ayar.sabitVideo);
    const channelId = ayar.kanal ? await resolveYtChannelId(ayar.kanal, key) : null;
    if (!sabit && !channelId)
        return { configured: false, reason: 'no_channel', live: false };
    const ids = [];
    if (sabit)
        ids.push(sabit);
    if (channelId) {
        // Kanalın "yüklenenler" listesi: UC… → UU…
        const pl = await fetch(`${YT_API}/playlistItems?part=contentDetails&playlistId=UU${channelId.slice(2)}&maxResults=8&key=${key}`);
        if (pl.ok) {
            const pj = await pl.json();
            for (const it of pj.items || []) {
                const id = it?.contentDetails?.videoId;
                if (id && !ids.includes(id))
                    ids.push(id);
            }
        }
    }
    if (!ids.length)
        return { configured: true, live: false };
    const vr = await fetch(`${YT_API}/videos?part=snippet,liveStreamingDetails&id=${ids.join(',')}&key=${key}`);
    if (!vr.ok)
        throw new Error('YouTube video sorgusu ' + vr.status);
    const vj = await vr.json();
    const items = vj.items || [];
    const startOf = (v) => Date.parse(v.liveStreamingDetails?.actualStartTime || '') || 0;
    const lives = items.filter((v) => v.snippet?.liveBroadcastContent === 'live');
    lives.sort((a, b) => (a.id === sabit ? -1 : 0) - (b.id === sabit ? -1 : 0) || startOf(b) - startOf(a));
    const v = lives[0];
    if (v) {
        return {
            configured: true,
            live: true,
            videoId: v.id,
            title: String(v.snippet?.title || '').slice(0, 140),
            viewers: v.liveStreamingDetails?.concurrentViewers ? Number(v.liveStreamingDetails.concurrentViewers) : undefined,
            startedAt: startOf(v) || undefined,
        };
    }
    const up = items.find((x) => x.snippet?.liveBroadcastContent === 'upcoming');
    return { configured: true, live: false, upcoming: up ? { videoId: up.id, title: String(up.snippet?.title || '').slice(0, 140) } : undefined };
}
async function handleLiveStatus(request, env, cors) {
    const headers = (ttl) => ({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': `public, max-age=${ttl}`, ...cors });
    const hit = await cacheGetText('live-status');
    if (hit)
        return new Response(hit, { status: 200, headers: headers(30) });
    let out;
    let ttl = 60;
    try {
        out = await checkYoutubeLive(env);
    }
    catch (e) {
        console.error('[canli]', e?.message || e);
        out = { configured: true, live: false, error: 'youtube' };
        ttl = 20;
    }
    out.checkedAt = Date.now();
    const body = JSON.stringify(out);
    await cachePutText('live-status', body, ttl);
    return new Response(body, { status: 200, headers: headers(Math.min(ttl, 30)) });
}
// ---------------------------------------------------------------------------
// Editör ve muhtar atama / geri alma / listeleme (yalnızca yönetici).
// Yetki Firestore'daki `admins/{uid}` kaydından gelir; bu kayda istemci yazamaz, yalnızca bu uç noktalar yazar.
// ---------------------------------------------------------------------------
const staffCounters = new Map();
// authService.readStaffRole ile aynı kural: editor / muhtar dışındaki her kayıt tam yönetici sayılır
const isFullAdminRole = (r) => r !== 'editor' && r !== 'muhtar';
async function handleStaff(request, env, cors, action) {
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors } });
    const auth = request.headers.get('Authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    const user = token ? await verifyFirebaseToken(token) : null;
    if (!user)
        return json({ success: false, error: 'Giriş gerekli.' }, 401);
    try {
        const caller = await fsGetAsUser(`admins/${user.uid}`, token);
        if (!caller || !isFullAdminRole(caller.role))
            return json({ success: false, error: 'Bu işlem için yönetici yetkisi gerekir.' }, 403);
        const now = Date.now();
        const c = staffCounters.get(user.uid);
        if (!c || c.reset < now)
            staffCounters.set(user.uid, { n: 1, reset: now + 3600_000 });
        else if (++c.n > 60)
            return json({ success: false, error: 'Çok fazla işlem. Biraz sonra tekrar deneyin.' }, 429);
        const body = await request.json().catch(() => ({}));
        if (action === 'list') {
            const rows = await fsRunQuery(env, {
                from: [{ collectionId: 'admins' }],
                where: { fieldFilter: { field: { fieldPath: 'role' }, op: 'IN', value: { arrayValue: { values: [{ stringValue: 'editor' }, { stringValue: 'muhtar' }] } } } },
                limit: 200,
            });
            const editors = rows
                .map((r) => ({
                uid: r.__id,
                name: String(r.name || ''),
                email: String(r.email || ''),
                phone: String(r.phone || ''),
                duties: Array.isArray(r.duties) ? r.duties.map(String) : [],
                assignedAtMs: Number(r.assignedAtMs) || 0,
                assignedByName: String(r.assignedByName || ''),
                role: r.role === 'muhtar' ? 'muhtar' : 'editor',
            }))
                .sort((a, b) => b.assignedAtMs - a.assignedAtMs);
            return json({ success: true, editors });
        }
        if (action === 'assign') {
            const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160)
                return json({ success: false, error: 'Geçerli bir e-posta adresi girin.' }, 400);
            const access = await getServiceAccountToken(env);
            const look = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/accounts:lookup`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: [email] }),
            });
            if (!look.ok)
                throw new Error('Kullanıcı sorgusu ' + look.status);
            const found = (await look.json()).users?.[0];
            const targetUid = found?.localId;
            if (!targetUid)
                return json({ success: false, error: 'Bu e-posta ile kayıtlı kullanıcı bulunamadı. Kişi önce uygulamaya kayıt olmalı.' }, 404);
            const profile = await fsGetService(env, `plus_users/${targetUid}`);
            if (!profile)
                return json({ success: false, error: 'Bu kişinin uygulamada profili yok. Önce uygulamaya girip kayıt olmalı.' }, 404);
            // Yalnızca editör <-> muhtar arasında geçiş yapılabilir; yönetici kayıtlarına dokunulmaz
            const newRole = body.role === 'muhtar' ? 'muhtar' : 'editor';
            const existing = await fsGetService(env, `admins/${targetUid}`);
            if (existing && existing.role !== 'editor' && existing.role !== 'muhtar')
                return json({ success: false, error: 'Bu kişi zaten yönetici; rolü değiştirilemez.' }, 409);
            const duties = Array.isArray(body.duties) ? body.duties.filter((d) => typeof d === 'string').slice(0, 8).map((d) => d.slice(0, 60)) : [];
            const record = {
                role: newRole,
                name: String(body.name || profile.name || '').trim().slice(0, 80),
                email,
                phone: String(body.phone || profile.phone || '').trim().slice(0, 30),
                duties,
                assignedBy: user.uid,
                assignedByName: String(caller.name || 'Yönetici').slice(0, 60),
                assignedAtMs: now,
            };
            const w = await fsCommit(env, [{ update: { name: `${FS_ROOT}/admins/${targetUid}`, fields: fsFields(record) } }]);
            if (!w.ok)
                throw new Error('Firestore yazma hatası ' + w.status);
            return json({ success: true, editor: { uid: targetUid, ...record } });
        }
        if (action === 'revoke') {
            const uid = typeof body.uid === 'string' ? body.uid : '';
            if (!/^[A-Za-z0-9]{6,128}$/.test(uid))
                return json({ success: false, error: 'Geçersiz kullanıcı.' }, 400);
            if (uid === user.uid)
                return json({ success: false, error: 'Kendi yetkinizi buradan kaldıramazsınız.' }, 400);
            const target = await fsGetService(env, `admins/${uid}`);
            if (!target || (target.role !== 'editor' && target.role !== 'muhtar'))
                return json({ success: false, error: 'Yalnızca editör veya muhtar yetkisi geri alınabilir.' }, 403);
            const w = await fsCommit(env, [{ delete: `${FS_ROOT}/admins/${uid}` }]);
            if (!w.ok)
                throw new Error('Firestore silme hatası ' + w.status);
            return json({ success: true });
        }
        return json({ success: false, error: 'Bilinmeyen işlem.' }, 400);
    }
    catch (e) {
        console.error('[personel]', e?.message || e);
        return json({ success: false, error: 'İşlem yapılamadı, lütfen tekrar deneyin.' }, 500);
    }
}
// ---------------------------------------------------------------------------
// Haber okunma sayacı (herkese açık: Instagram vb. bağlantılarla gelen misafirler de sayılır).
// Sayaçlar ayrı koleksiyonda (plus_okunma/{haberId}) tutulur: haber belgesi her okumada değişmez,
// yönetici düzenlemesi sayacı ezemez, bağlı kullanıcılara canlı güncelleme yağmuru gitmez.
// Aynı kişi (IP) aynı haberi 6 saat içinde bir kez sayar; olmayan habere sayaç açılmaz.
// ---------------------------------------------------------------------------
const viewRate = new Map();
const NEWS_ID_RE = /^[A-Za-z0-9_-]{1,120}$/;
async function handleNewsView(request, env, cors) {
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors } });
    const body = await request.json().catch(() => null);
    const id = typeof body?.id === 'string' ? body.id : '';
    if (!NEWS_ID_RE.test(id))
        return json({ success: false, error: 'Geçersiz haber.' }, 400);
    const ip = request.headers.get('CF-Connecting-IP') || 'bilinmiyor';
    const seenKey = `seen/${ip}/${id}`;
    if ((await cacheGetText(seenKey)) !== undefined)
        return json({ success: true, counted: false });
    const now = Date.now();
    const r = viewRate.get(ip);
    if (!r || r.reset < now)
        viewRate.set(ip, { n: 1, reset: now + 3600_000 });
    else if (++r.n > 80)
        return json({ success: true, counted: false });
    try {
        // Haber gerçekten var mı? (olumlu sonuç 10 dk önbellekte)
        const existsKey = `exists/${id}`;
        if ((await cacheGetText(existsKey)) === undefined) {
            const news = await fsGetService(env, `plus_haberler/${id}`);
            if (!news)
                return json({ success: false, error: 'Haber bulunamadı.' }, 404);
            await cachePutText(existsKey, '1', 600);
        }
        const w = await fsCommit(env, [
            { transform: { document: `${FS_ROOT}/plus_okunma/${id}`, fieldTransforms: [{ fieldPath: 'views', increment: { integerValue: '1' } }] } },
        ]);
        if (!w.ok)
            throw new Error('Firestore yazma hatası ' + w.status + ' ' + (w.error || ''));
        const views = Number(w.writeResults?.[0]?.transformResults?.[0]?.integerValue) || undefined;
        await cachePutText(seenKey, '1', 21600);
        return json({ success: true, counted: true, views });
    }
    catch (e) {
        console.error('[okunma]', e?.message || e);
        return json({ success: false, error: 'Sayılamadı.' }, 500);
    }
}
async function handleNewsViews(request, env, cors) {
    const url = new URL(request.url);
    const ids = [...new Set((url.searchParams.get('ids') || '').split(',').map((x) => x.trim()).filter((x) => NEWS_ID_RE.test(x)))].slice(0, 30).sort();
    const headers = (ttl) => ({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': `public, max-age=${ttl}`, ...cors });
    if (!ids.length)
        return new Response(JSON.stringify({ views: {} }), { headers: headers(60) });
    const cacheKey = `views/${ids.join(',')}`;
    const hit = await cacheGetText(cacheKey);
    if (hit !== undefined)
        return new Response(hit, { headers: headers(60) });
    try {
        const access = await getServiceAccountToken(env);
        const res = await fetch(`${FS_BASE}:batchGet`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ documents: ids.map((id) => `${FS_ROOT}/plus_okunma/${id}`) }),
        });
        if (!res.ok)
            throw new Error('Firestore okuma hatası ' + res.status);
        const rows = await res.json();
        const views = {};
        for (const row of rows) {
            const name = row?.found?.name;
            if (!name)
                continue;
            const n = Number(row.found.fields?.views?.integerValue);
            if (n > 0)
                views[name.split('/').pop()] = n;
        }
        const body = JSON.stringify({ views });
        // Okuma kotasını korumak için 2 dk önbellek (kullanıcı sayısından bağımsız)
        await cachePutText(cacheKey, body, 120);
        return new Response(body, { headers: headers(60) });
    }
    catch (e) {
        console.error('[okunma-liste]', e?.message || e);
        return new Response(JSON.stringify({ views: {} }), { headers: headers(15) });
    }
}
const voteCounters = new Map();
async function handlePollVote(request, env, cors) {
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors } });
    const auth = request.headers.get('Authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    const user = token ? await verifyFirebaseToken(token) : null;
    if (!user)
        return json({ success: false, error: 'Oy vermek için giriş yapmalısınız.' }, 401);
    const body = await request.json().catch(() => null);
    const pollId = typeof body?.pollId === 'string' ? body.pollId.slice(0, 120) : '';
    const ids = Array.isArray(body?.optionIds)
        ? [...new Set(body.optionIds.filter((x) => typeof x === 'string').map((x) => x.slice(0, 12)))]
        : [];
    if (!/^[A-Za-z0-9_-]+$/.test(pollId) || !ids.length)
        return json({ success: false, error: 'Geçersiz istek.' }, 400);
    const now = Date.now();
    const c = voteCounters.get(user.uid);
    if (!c || c.reset < now)
        voteCounters.set(user.uid, { n: 1, reset: now + 3600_000 });
    else if (++c.n > 40)
        return json({ success: false, error: 'Çok fazla deneme. Biraz sonra tekrar deneyin.' }, 429);
    try {
        const poll = await fsGetAsUser(`plus_anketler/${pollId}`, token);
        if (!poll)
            return json({ success: false, error: 'Anket bulunamadı.' }, 404);
        if (poll.status !== 'active' || (poll.endsAtMs && Number(poll.endsAtMs) <= now))
            return json({ success: false, error: 'Bu anket sona erdi.' }, 409);
        const valid = (Array.isArray(poll.optionIds) ? poll.optionIds : []).filter((x) => typeof x === 'string' && /^[A-Za-z0-9_]+$/.test(x));
        const max = poll.allowMultiple ? Math.max(1, Math.min(Number(poll.maxChoices) || valid.length, valid.length)) : 1;
        if (ids.length > max || ids.some((i) => !valid.includes(i)))
            return json({ success: false, error: 'Geçersiz seçim.' }, 400);
        const pollName = `${FS_ROOT}/plus_anketler/${pollId}`;
        const voteName = `${FS_ROOT}/plus_anket_oylar/${pollId}__${user.uid}`;
        const w = await fsCommit(env, [
            // Aynı kişi ikinci kez oy veremez: belge zaten varsa tüm işlem reddedilir
            { update: { name: voteName, fields: fsFields({ uid: user.uid, pollId, optionIds: ids, createdAtMs: now }) }, currentDocument: { exists: false } },
            {
                transform: {
                    document: pollName,
                    fieldTransforms: [
                        ...ids.map((i) => ({ fieldPath: `counts.${i}`, increment: { integerValue: '1' } })),
                        { fieldPath: 'totalVotes', increment: { integerValue: '1' } },
                    ],
                },
            },
        ]);
        if (!w.ok) {
            if (fsIsDuplicate(w))
                return json({ success: false, error: 'Bu ankete zaten oy kullandınız.' }, 409);
            throw new Error('Firestore yazma hatası ' + w.status + ' ' + (w.error || ''));
        }
        return json({ success: true });
    }
    catch (e) {
        console.error('[anket-oy]', e?.message || e);
        return json({ success: false, error: 'Oy kaydedilemedi, lütfen tekrar deneyin.' }, 500);
    }
}
const deleteCounters = new Map();
const OWNED_COLLECTIONS = [
    ['plus_ilanlar', 'ownerUid'],
    ['plus_isler', 'ownerUid'],
    ['plus_is_basvurulari', 'applicantUid'],
    ['plus_isletmeler', 'ownerUid'],
    ['plus_hikayeler', 'ownerUid'],
    ['plus_talepler', 'ownerUid'],
    ['plus_vefat', 'ownerUid'],
    ['plus_esnaf_basvurulari', 'ownerUid'],
    ['plus_muhtarlik', 'ownerUid'],
    ['plus_haber_ihbar', 'ownerUid'],
    ['plus_anket_oylar', 'uid'],
    ['plus_canli_yorumlar', 'uid'],
    ['plus_sikayetler', 'reporterUid'],
];
async function deleteDocs(env, names) {
    for (let i = 0; i < names.length; i += 400) {
        const w = await fsCommit(env, names.slice(i, i + 400).map((n) => ({ delete: n })));
        if (!w.ok)
            throw new Error('Firestore silme hatası ' + w.status + ' ' + (w.error || ''));
    }
}
async function handleAccountDelete(request, env, cors) {
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors } });
    const auth = request.headers.get('Authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    const user = token ? await verifyFirebaseToken(token) : null;
    if (!user)
        return json({ success: false, error: 'Giriş gerekli.' }, 401);
    const nowSec = Math.floor(Date.now() / 1000);
    if (!user.authTime || nowSec - user.authTime > 600)
        return json({ success: false, error: 'reauth_required' }, 401);
    const now = Date.now();
    const c = deleteCounters.get(user.uid);
    if (!c || c.reset < now)
        deleteCounters.set(user.uid, { n: 1, reset: now + 3600_000 });
    else if (++c.n > 5)
        return json({ success: false, error: 'Çok fazla deneme. Biraz sonra tekrar deneyin.' }, 429);
    try {
        const adm = await fsGetAsUser(`admins/${user.uid}`, token);
        if (adm)
            return json({ success: false, error: 'Yönetici / editör hesapları uygulamadan silinemez. Lütfen yönetimle iletişime geçin.' }, 403);
        const uid = user.uid;
        const deleted = {};
        // 1) Kişinin oluşturduğu kayıtlar
        for (const [col, field] of OWNED_COLLECTIONS) {
            let total = 0;
            for (let pass = 0; pass < 5; pass++) {
                const rows = await fsRunQuery(env, {
                    from: [{ collectionId: col }],
                    where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: uid } } },
                    limit: 400,
                });
                if (!rows.length)
                    break;
                await deleteDocs(env, rows.map((r) => `${FS_ROOT}/${col}/${r.__id}`));
                total += rows.length;
                if (rows.length < 400)
                    break;
            }
            deleted[col] = total;
        }
        // 2) Usta ise hizmet alanı listelerinden çıkar
        const fields = await fsRunQuery(env, {
            from: [{ collectionId: 'plus_hizmet_alanlari' }],
            where: { fieldFilter: { field: { fieldPath: 'ustalar' }, op: 'ARRAY_CONTAINS', value: { stringValue: uid } } },
            limit: 200,
        });
        if (fields.length) {
            const w = await fsCommit(env, fields.map((r) => ({
                transform: {
                    document: `${FS_ROOT}/plus_hizmet_alanlari/${r.__id}`,
                    fieldTransforms: [{ fieldPath: 'ustalar', removeAllFromArray: { values: [{ stringValue: uid }] } }],
                },
            })));
            if (!w.ok)
                throw new Error('Firestore güncelleme hatası ' + w.status);
        }
        deleted.plus_hizmet_alanlari = fields.length;
        // 3) Kişisel bildirimler (alt koleksiyon) ve profil belgesi
        const access = await getServiceAccountToken(env);
        for (const sub of ['bildirimler', 'engellenenler']) {
            let count = 0;
            for (let pass = 0; pass < 10; pass++) {
                const res = await fetch(`${FS_BASE}/plus_users/${encodeURIComponent(uid)}/${sub}?pageSize=300`, { headers: { Authorization: `Bearer ${access}` } });
                if (!res.ok)
                    break;
                const data = await res.json();
                const names = (data.documents || []).map((d) => d.name);
                if (!names.length)
                    break;
                await deleteDocs(env, names);
                count += names.length;
            }
            deleted[sub] = count;
        }
        await deleteDocs(env, [`${FS_ROOT}/plus_users/${uid}`]);
        // 4) Firebase Authentication hesabı
        const del = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/accounts:delete`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ localId: uid }),
        });
        if (!del.ok && del.status !== 400)
            return json({ success: false, error: 'Hesap silinemedi, lütfen tekrar deneyin.' }, 502);
        return json({ success: true, deleted });
    }
    catch (e) {
        console.error('[hesap-sil]', e?.message || e);
        return json({ success: false, error: 'Hesap silinirken bir sorun oluştu. Lütfen tekrar deneyin.' }, 500);
    }
}
async function handleUploadSignature(request, env, cors) {
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors } });
    if (!env || !env.CLOUDINARY_API_SECRET || !env.CLOUDINARY_API_KEY) {
        return json({ success: false, error: 'upload_not_configured' }, 503);
    }
    const auth = request.headers.get('Authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    const user = token ? await verifyFirebaseToken(token) : null;
    if (!user)
        return json({ success: false, error: 'Giriş gerekli.' }, 401);
    // Video yalnızca yetkili kadro (yönetici / editör / muhtar) tarafından yüklenebilir
    const isVideo = new URL(request.url).searchParams.get('type') === 'video';
    if (isVideo) {
        const adm = await fsGetAsUser(`admins/${user.uid}`, token);
        const role = adm ? adm.role || 'admin' : null;
        if (!role || !STAFF_ROLES_ALL.includes(role))
            return json({ success: false, error: 'Video yüklemek için yetkiniz yok.' }, 403);
    }
    // Basit hız sınırı: kullanıcı başına saatte 60 fotoğraf / 15 video imzası (isolate başına)
    const now = Date.now();
    const counterKey = (isVideo ? 'v:' : 'i:') + user.uid;
    const limit = isVideo ? 15 : 60;
    const c = signCounters.get(counterKey);
    if (!c || c.reset < now)
        signCounters.set(counterKey, { n: 1, reset: now + 3600_000 });
    else if (++c.n > limit)
        return json({ success: false, error: 'Çok fazla yükleme. Biraz sonra deneyin.' }, 429);
    const timestamp = Math.floor(now / 1000);
    const folder = isVideo ? VIDEO_FOLDER : UPLOAD_FOLDER;
    const formats = isVideo ? VIDEO_FORMATS : ALLOWED_FORMATS;
    // Cloudinary imza kuralı: parametreler alfabetik sıralı "k=v&k=v" + api_secret → SHA-1
    const toSign = `allowed_formats=${formats}&folder=${folder}&timestamp=${timestamp}`;
    const signature = await sha1Hex(toSign + env.CLOUDINARY_API_SECRET);
    return json({
        success: true,
        cloudName: CLOUDINARY_CLOUD_NAME,
        apiKey: env.CLOUDINARY_API_KEY,
        timestamp,
        folder,
        allowedFormats: formats,
        signature,
    });
}
// ---------------------------------------------------------------------------
// Push bildirimleri (FCM, ücretsiz): cihazlar "tum" konusuna abone edilir; yönetici tek istekle hepsine gönderir.
// Gizli değer Cloudflare'de Secret olarak tutulur (repoda YOK):
//   FCM_SERVICE_ACCOUNT  → Firebase hizmet hesabı JSON'unun tamamı
// ---------------------------------------------------------------------------
const PUSH_TOPIC = 'tum';
const PUSH_ADMIN_ROLES = ['admin', 'yonetici', 'editor'];
let saTokenCache = null;
const pushCounters = new Map();
function b64urlFromBytes(bytes) {
    const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    let bin = '';
    for (let i = 0; i < arr.length; i++)
        bin += String.fromCharCode(arr[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function pemToDer(pem) {
    const b64 = String(pem).replace(/\\n/g, '\n').replace(/-----BEGIN [^-]+-----/, '').replace(/-----END [^-]+-----/, '').replace(/\s+/g, '');
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++)
        out[i] = bin.charCodeAt(i);
    return out;
}
// Secret yapıştırılırken private_key içine gerçek satır sonu / sekme girebilir ("Bad control character").
// Bu yardımcı, string içindeki kontrol karakterlerini kaçışlayarak JSON'u güvenle çözer.
function parseServiceAccount(raw) {
    let txt = String(raw || '').replace(/^\uFEFF/, '').trim();
    try {
        return JSON.parse(txt);
    }
    catch { }
    let out = '';
    let inStr = false;
    let esc = false;
    for (let i = 0; i < txt.length; i++) {
        const ch = txt[i];
        if (inStr) {
            if (esc) {
                out += ch;
                esc = false;
            }
            else if (ch === '\\') {
                out += ch;
                esc = true;
            }
            else if (ch === '"') {
                out += ch;
                inStr = false;
            }
            else if (ch === '\n') {
                out += '\\n';
            }
            else if (ch === '\r') {
                out += '';
            }
            else if (ch === '\t') {
                out += '\\t';
            }
            else if (ch.charCodeAt(0) < 0x20) {
                out += '';
            }
            else {
                out += ch;
            }
        }
        else {
            if (ch === '"')
                inStr = true;
            out += ch;
        }
    }
    return JSON.parse(out);
}
// Hizmet hesabı ile Google OAuth erişim anahtarı (RS256 JWT → token)
async function getServiceAccountToken(env) {
    const now = Date.now();
    if (saTokenCache && saTokenCache.exp > now + 60_000)
        return saTokenCache.token;
    const sa = parseServiceAccount(env.FCM_SERVICE_ACCOUNT);
    const iat = Math.floor(now / 1000);
    const header = b64urlFromBytes(new TextEncoder().encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
    const claims = b64urlFromBytes(new TextEncoder().encode(JSON.stringify({
        iss: sa.client_email,
        scope: 'https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/cloud-platform',
        aud: 'https://oauth2.googleapis.com/token',
        iat,
        exp: iat + 3600,
    })));
    const key = await crypto.subtle.importKey('pkcs8', pemToDer(sa.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${header}.${claims}`));
    const assertion = `${header}.${claims}.${b64urlFromBytes(sig)}`;
    const res = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${assertion}`,
    });
    if (!res.ok)
        throw new Error('Google yetkilendirme başarısız (' + res.status + ')');
    const json = await res.json();
    saTokenCache = { token: json.access_token, exp: now + (json.expires_in || 3600) * 1000 };
    return json.access_token;
}
function pushRateOk(key, limit) {
    const now = Date.now();
    const c = pushCounters.get(key);
    if (!c || c.reset < now) {
        pushCounters.set(key, { n: 1, reset: now + 3600_000 });
        return true;
    }
    return ++c.n <= limit;
}
// ---------------------------------------------------------------------------
// Firestore REST yardımcıları (Worker, hizmet hesabıyla yazar/okur; kullanıcı adına okumalar kullanıcının kendi jetonuyla yapılır)
// ---------------------------------------------------------------------------
const FS_ROOT = `projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents`;
const FS_BASE = `https://firestore.googleapis.com/v1/${FS_ROOT}`;
function fsEncode(v) {
    if (v === null || v === undefined)
        return { nullValue: null };
    if (typeof v === 'string')
        return { stringValue: v };
    if (typeof v === 'boolean')
        return { booleanValue: v };
    if (typeof v === 'number')
        return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    if (Array.isArray(v))
        return { arrayValue: { values: v.map(fsEncode) } };
    if (typeof v === 'object') {
        const fields = {};
        Object.keys(v).forEach((k) => {
            if (v[k] !== undefined)
                fields[k] = fsEncode(v[k]);
        });
        return { mapValue: { fields } };
    }
    return { stringValue: String(v) };
}
function fsDecodeValue(v) {
    if (!v)
        return null;
    if ('stringValue' in v)
        return v.stringValue;
    if ('integerValue' in v)
        return Number(v.integerValue);
    if ('doubleValue' in v)
        return v.doubleValue;
    if ('booleanValue' in v)
        return v.booleanValue;
    if ('nullValue' in v)
        return null;
    if ('timestampValue' in v)
        return v.timestampValue;
    if ('arrayValue' in v)
        return (v.arrayValue.values || []).map(fsDecodeValue);
    if ('mapValue' in v)
        return fsDecodeFields(v.mapValue.fields || {});
    return null;
}
function fsDecodeFields(f) {
    const o = {};
    Object.keys(f || {}).forEach((k) => (o[k] = fsDecodeValue(f[k])));
    return o;
}
const fsFields = (obj) => fsEncode(obj).mapValue.fields;
/** Kullanıcının KENDİ kimliğiyle okur: Firestore kuralları geçerlidir (yalnızca görmesi gerekeni görür). */
async function fsGetAsUser(path, idToken) {
    const res = await fetch(`${FS_BASE}/${path}`, { headers: { Authorization: `Bearer ${idToken}` } });
    if (res.status === 404 || res.status === 403)
        return null;
    if (!res.ok)
        throw new Error('Firestore okuma hatası ' + res.status);
    const doc = await res.json();
    return { ...fsDecodeFields(doc.fields || {}), __id: String(doc.name || '').split('/').pop() };
}
async function fsCommit(env, writes) {
    const access = await getServiceAccountToken(env);
    const res = await fetch(`${FS_BASE}:commit`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ writes }),
    });
    let error = '';
    let writeResults;
    if (!res.ok) {
        const out = await res.json().catch(() => ({}));
        error = String(out?.error?.status || out?.error?.message || '');
    }
    else {
        // Artırma (increment) dönüşümlerinin yeni değerleri buradan okunur; ek okuma gerekmez
        writeResults = (await res.json().catch(() => null))?.writeResults;
    }
    return { ok: res.ok, status: res.status, error, writeResults };
}
// Belge zaten varsa (exists:false koşulu) Firestore 409 / ALREADY_EXISTS / FAILED_PRECONDITION döner
const fsIsDuplicate = (w) => w.status === 409 || w.error === 'ALREADY_EXISTS' || w.error === 'FAILED_PRECONDITION';
async function fsRunQuery(env, structuredQuery) {
    const access = await getServiceAccountToken(env);
    const res = await fetch(`${FS_BASE}:runQuery`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ structuredQuery }),
    });
    if (!res.ok)
        throw new Error('Firestore sorgu hatası ' + res.status);
    const rows = await res.json();
    return rows.filter((r) => r.document).map((r) => ({ ...fsDecodeFields(r.document.fields || {}), __id: String(r.document.name).split('/').pop() }));
}
async function sha1Short(text) {
    return (await sha1Hex(text)).slice(0, 24);
}
// ---------------------------------------------------------------------------
// Konular (topics): cihaz, kullanıcının rolüne göre abone edilir; olaylar doğru kişilere konu üzerinden gider.
//   tum            → herkes (yönetim duyuruları, onaylı kesintiler)
//   u-<uid>        → yalnızca o kullanıcı (teklif, onay sonucu...)
//   staff          → yönetici / editör / muhtar (onay bekleyen kayıtlar)
//   usta-<alanId>  → o hizmet alanında çalışan ustalar (yeni talepler)
// ---------------------------------------------------------------------------
const STAFF_ROLES_ALL = ['admin', 'yonetici', 'editor', 'muhtar'];
function slugAlan(name) {
    return (name || '')
        .trim()
        .toLocaleLowerCase('tr-TR')
        .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
        .replace(/&/g, ' ')
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 60);
}
async function iidBatch(access, op, topic, token) {
    const res = await fetch(`https://iid.googleapis.com/iid/v1:${op}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json', access_token_auth: 'true' },
        body: JSON.stringify({ to: `/topics/${topic}`, registration_tokens: [token] }),
    });
    const out = await res.json().catch(() => ({}));
    return out?.results?.[0]?.error || (!res.ok ? out?.error || 'HTTP ' + res.status : null);
}
async function desiredTopics(uid, idToken) {
    const topics = ['tum', `u-${uid}`];
    const managed = [`u-${uid}`];
    const [profile, adm] = await Promise.all([fsGetAsUser(`plus_users/${uid}`, idToken), fsGetAsUser(`admins/${uid}`, idToken)]);
    if (adm) {
        topics.push('staff');
        managed.push('staff');
    }
    if (profile && profile.role === 'usta' && Array.isArray(profile.activities)) {
        profile.activities.slice(0, 12).forEach((a) => {
            const id = slugAlan(a);
            if (id) {
                topics.push(`usta-${id}`);
                managed.push(`usta-${id}`);
            }
        });
    }
    return { topics, managed };
}
function trDateLabel(ms) {
    const d = new Date(ms + 3 * 3600 * 1000);
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}
// Cihaz kapalı / internetsiz iken bildirimin FCM'de bekleme süresi (sn). Süre dolunca düşer; kayıt Bildirim Merkezi'nde kalır.
const PUSH_TTL = {
    son_dakika: 21600, // 6 saat
    canli_yayin: 3600, // 1 saat (yayın bitince anlamsız)
    haber: 86400, // 24 saat
    kesinti: 43200, // 12 saat
    vefat: 259200, // 3 gün
    teklif: 259200,
    ilan: 259200,
    sistem: 259200,
    muhtarlik: 259200,
    duyuru: 259200,
    ozel: 259200,
};
const ttlFor = (t) => PUSH_TTL[t] || 86400;
async function sendTopic(env, d) {
    const ttl = Math.max(60, Math.min(2419200, d.ttlSec || ttlFor(d.notifType)));
    const message = {
        topic: d.topic,
        notification: { title: d.title.slice(0, 100), body: d.body.slice(0, 300) },
        data: {
            type: d.notifType,
            actionTab: d.actionTab || 'profil',
            subTab: d.subTab || 'bildirimler',
            ...(d.relatedId ? { relatedId: String(d.relatedId).slice(0, 120) } : {}),
            ...(d.nid ? { nid: String(d.nid).slice(0, 80) } : {}),
        },
        webpush: { headers: { Urgency: 'high', TTL: String(ttl) } },
        android: { priority: 'HIGH', ttl: `${ttl}s` },
    };
    // Geçici hatalarda (ağ, 429, 5xx) 3 kez dener; kalıcı hatada (4xx) hemen bırakır
    let lastErr = '';
    for (let attempt = 1; attempt <= 3; attempt++) {
        try {
            const access = await getServiceAccountToken(env);
            const res = await fetch(`https://fcm.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/messages:send`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ message }),
            });
            if (res.ok) {
                const out = await res.json().catch(() => ({}));
                return { attempts: attempt, messageName: String(out?.name || '') };
            }
            const out = await res.json().catch(() => ({}));
            lastErr = String(out?.error?.message || res.status);
            if (res.status !== 429 && res.status < 500)
                break;
        }
        catch (e) {
            lastErr = String((e && e.message) || e);
        }
        if (attempt < 3)
            await new Promise((r) => setTimeout(r, attempt * 600));
    }
    throw new Error('FCM: ' + lastErr);
}
// Cihaz kaydı: "kaç cihaza/kullanıcıya gitti" raporu için (jetonun kendisi saklanmaz, yalnız özeti)
async function recordDevice(env, uid, token) {
    try {
        const id = await sha1Short(token);
        await fsCommit(env, [{ update: { name: `${FS_ROOT}/plus_push_cihazlar/${id}`, fields: fsFields({ uid, lastSeenMs: Date.now() }) } }]);
    }
    catch { /* rapor amaçlı; hata bildirimi engellemez */ }
}
async function pushTargets(env) {
    const cutoff = Date.now() - 45 * 86400000;
    try {
        const rows = await fsRunQuery(env, {
            from: [{ collectionId: 'plus_push_cihazlar' }],
            where: { fieldFilter: { field: { fieldPath: 'lastSeenMs' }, op: 'GREATER_THAN_OR_EQUAL', value: { integerValue: String(cutoff) } } },
            select: { fields: [{ fieldPath: 'uid' }] },
            limit: 5000,
        });
        return { cihaz: rows.length, kullanici: new Set(rows.map((r) => r.uid).filter(Boolean)).size };
    }
    catch {
        return { cihaz: 0, kullanici: 0 };
    }
}
async function deliver(env, d) {
    const now = Date.now();
    const base = {
        type: d.notifType,
        title: d.title.slice(0, 100),
        message: d.body.slice(0, 300),
        date: trDateLabel(now),
        read: false,
        actionTab: d.actionTab || 'profil',
        subTab: d.subTab || undefined,
        relatedId: d.relatedId ? String(d.relatedId).slice(0, 120) : undefined,
        createdAtMs: now,
        sender: 'Mutlular Plus',
    };
    const writes = [];
    if (d.broadcast) {
        const id = `duyuru-${now}-${Math.random().toString(36).slice(2, 6)}`;
        writes.push({ update: { name: `${FS_ROOT}/plus_duyurular/${id}`, fields: fsFields({ ...base, id }) } });
    }
    (d.uids || []).slice(0, 200).forEach((uid, i) => {
        const id = `n-${now.toString(36)}-${i}-${Math.random().toString(36).slice(2, 5)}`;
        writes.push({ update: { name: `${FS_ROOT}/plus_users/${uid}/bildirimler/${id}`, fields: fsFields({ ...base, id }) } });
    });
    if (writes.length) {
        const w = await fsCommit(env, writes);
        if (!w.ok)
            console.error('[deliver] uygulama içi bildirim kaydı yazılamadı', w.status, w.error);
    }
    await sendTopic(env, d);
}
async function adminUids(env) {
    const rows = await fsRunQuery(env, { from: [{ collectionId: 'admins' }], limit: 50 });
    return rows.map((r) => r.__id);
}
async function ustaUidsForField(env, categoryName) {
    const rows = await fsRunQuery(env, {
        from: [{ collectionId: 'plus_users' }],
        where: { fieldFilter: { field: { fieldPath: 'activities' }, op: 'ARRAY_CONTAINS', value: { stringValue: categoryName } } },
        limit: 200,
    });
    return rows.filter((r) => r.role === 'usta').map((r) => r.__id);
}
const clip = (t, n) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const EVENTS = {
    // Hizmet: talep açıldı → o alandaki ustalara
    'talep-olustu': async (c) => {
        const q = await c.get(`plus_talepler/${clip(c.body.id, 80)}`);
        if (!q || q.ownerUid !== c.uid || !q.category)
            return null;
        return {
            dedupKey: `talep-olustu:${q.__id}`,
            deliveries: async () => [
                {
                    topic: `usta-${slugAlan(q.categoryId || q.category)}`,
                    title: `🔨 Yeni talep: ${clip(q.category, 60)}`,
                    body: `${clip(q.subCategory, 80)} • ${clip(q.urgency, 40)}. Teklif vermek için dokunun.`,
                    notifType: 'teklif',
                    actionTab: 'hizmet',
                    uids: await ustaUidsForField(c.env, q.category),
                },
            ],
        };
    },
    // Hizmet: usta teklif verdi → talep sahibine (onay için)
    'teklif-verildi': async (c) => {
        const q = await c.get(`plus_talepler/${clip(c.body.id, 80)}`);
        const offerId = clip(c.body.offerId, 120);
        const offer = q && Array.isArray(q.offers) ? q.offers.find((o) => o.id === offerId && o.ustaUid === c.uid) : null;
        if (!q || !offer || !q.ownerUid)
            return null;
        return {
            dedupKey: `teklif-verildi:${q.__id}:${offerId}`,
            deliveries: async () => [
                {
                    topic: `u-${q.ownerUid}`,
                    title: '💼 Talebinize teklif geldi',
                    body: `${clip(offer.masterTitle, 40)} • ${clip(offer.price, 30)} — ${clip(q.subCategory, 60)}. Onaylamak için dokunun.`,
                    notifType: 'teklif',
                    actionTab: 'tekliflerim',
                    uids: [q.ownerUid],
                },
            ],
        };
    },
    // Hizmet: talep sahibi teklifi onayladı → seçilen ustaya (+ diğer ustalara bilgi)
    'teklif-kabul': async (c) => {
        const q = await c.get(`plus_talepler/${clip(c.body.id, 80)}`);
        if (!q || q.ownerUid !== c.uid || !q.acceptedOffer?.ustaUid)
            return null;
        return {
            dedupKey: `teklif-kabul:${q.__id}:${q.acceptedOffer.id}`,
            deliveries: async () => {
                const out = [
                    {
                        topic: `u-${q.acceptedOffer.ustaUid}`,
                        title: '✅ Teklifiniz kabul edildi',
                        body: `${clip(q.subCategory, 70)} için teklifiniz seçildi. Müşteri iletişim bilgisi artık açık.`,
                        notifType: 'teklif',
                        actionTab: 'hizmet',
                        uids: [q.acceptedOffer.ustaUid],
                    },
                ];
                (q.offers || [])
                    .filter((o) => o.ustaUid && o.ustaUid !== q.acceptedOffer.ustaUid)
                    .slice(0, 8)
                    .forEach((o) => out.push({
                    topic: `u-${o.ustaUid}`,
                    title: 'Talep sonuçlandı',
                    body: `${clip(q.subCategory, 70)} talebi başka bir usta ile sonuçlandı.`,
                    notifType: 'teklif',
                    actionTab: 'hizmet',
                    uids: [o.ustaUid],
                }));
                return out;
            },
        };
    },
    // İlan: onay bekliyor → yönetime; sonuç → ilan sahibine
    'ilan-bekliyor': async (c) => {
        const d = await c.get(`plus_ilanlar/${clip(c.body.id, 80)}`);
        if (!d || d.ownerUid !== c.uid || d.status !== 'pending')
            return null;
        return {
            dedupKey: `ilan-bekliyor:${d.__id}`,
            deliveries: async () => [
                { topic: 'staff', title: '📋 İlan onay bekliyor', body: clip(d.title, 100), notifType: 'ilan', actionTab: 'onay_bekleyen', uids: await adminUids(c.env) },
            ],
        };
    },
    'ilan-sonuc': async (c) => {
        if (!(await c.staffRole()))
            return null;
        const d = await c.get(`plus_ilanlar/${clip(c.body.id, 80)}`);
        if (!d || !d.ownerUid || (d.status !== 'approved' && d.status !== 'rejected'))
            return null;
        const ok = d.status === 'approved';
        return {
            dedupKey: `ilan-sonuc:${d.__id}:${d.status}`,
            deliveries: async () => [
                {
                    topic: `u-${d.ownerUid}`,
                    title: ok ? '✅ İlanınız yayında' : 'İlanınız onaylanmadı',
                    body: ok ? `"${clip(d.title, 80)}" ilanı yayınlandı.` : `"${clip(d.title, 80)}" ilanı yönetim tarafından onaylanmadı.`,
                    notifType: 'ilan',
                    actionTab: 'profil',
                    uids: [d.ownerUid],
                },
            ],
        };
    },
    // Esnaf başvurusu
    'esnaf-basvuru': async (c) => {
        const d = await c.get(`plus_esnaf_basvurulari/${clip(c.body.id, 120)}`);
        if (!d || d.ownerUid !== c.uid || d.status !== 'pending')
            return null;
        return {
            dedupKey: `esnaf-basvuru:${d.__id}`,
            deliveries: async () => [
                { topic: 'staff', title: '🏪 Yeni esnaf başvurusu', body: `${clip(d.businessName, 80)} • ${clip(d.category, 40)} onay bekliyor.`, notifType: 'sistem', actionTab: 'onay_bekleyen', uids: await adminUids(c.env) },
            ],
        };
    },
    'esnaf-sonuc': async (c) => {
        if (!(await c.staffRole()))
            return null;
        const d = await c.get(`plus_esnaf_basvurulari/${clip(c.body.id, 120)}`);
        if (!d || !d.ownerUid || (d.status !== 'approved' && d.status !== 'rejected'))
            return null;
        const ok = d.status === 'approved';
        return {
            dedupKey: `esnaf-sonuc:${d.__id}:${d.status}`,
            deliveries: async () => [
                {
                    topic: `u-${d.ownerUid}`,
                    title: ok ? '🏪 İşletmeniz onaylandı' : 'İşletme başvurunuz onaylanmadı',
                    body: ok ? `${clip(d.businessName, 80)} artık vitrinde herkese görünür.` : `${clip(d.businessName, 80)} başvurusu onaylanmadı.`,
                    notifType: 'sistem',
                    actionTab: 'profil',
                    uids: [d.ownerUid],
                },
            ],
        };
    },
    // Vatandaş haber ihbarı
    'haber-ihbar': async (c) => {
        const d = await c.get(`plus_haber_ihbar/${clip(c.body.id, 120)}`);
        if (!d || d.ownerUid !== c.uid || d.status !== 'pending')
            return null;
        return {
            dedupKey: `haber-ihbar:${d.__id}`,
            deliveries: async () => [
                { topic: 'staff', title: '📰 Yeni haber ihbarı', body: `${clip(d.title, 90)} onay bekliyor.`, notifType: 'sistem', actionTab: 'profil', uids: await adminUids(c.env) },
            ],
        };
    },
    'haber-ihbar-sonuc': async (c) => {
        if (!(await c.staffRole()))
            return null;
        const d = await c.get(`plus_haber_ihbar/${clip(c.body.id, 120)}`);
        if (!d || !d.ownerUid || (d.status !== 'approved' && d.status !== 'rejected'))
            return null;
        const ok = d.status === 'approved';
        const toNews = ok && d.newsId;
        return {
            dedupKey: `haber-ihbar-sonuc:${d.__id}:${d.status}`,
            deliveries: async () => [
                {
                    topic: `u-${d.ownerUid}`,
                    title: ok ? '📰 İhbarınız habere dönüştü' : 'Haber ihbarınız yayınlanmadı',
                    body: ok ? `${clip(d.title, 90)} haber olarak yayınlandı.` : `${clip(d.title, 90)} yayınlanmadı.`,
                    notifType: 'sistem',
                    actionTab: toNews ? 'haber' : 'profil',
                    relatedId: toNews ? clip(d.newsId, 120) : undefined,
                    uids: [d.ownerUid],
                },
            ],
        };
    },
    // Muhtarlık başvurusu
    'muhtarlik-basvuru': async (c) => {
        const d = await c.get(`plus_muhtarlik/${clip(c.body.id, 120)}`);
        if (!d || d.ownerUid !== c.uid)
            return null;
        return {
            dedupKey: `muhtarlik-basvuru:${d.__id}`,
            deliveries: async () => [
                { topic: 'staff', title: '🏛️ Yeni muhtarlık başvurusu', body: `${clip(d.category || d.subject || 'Başvuru', 80)} (${d.__id})`, notifType: 'muhtarlik', actionTab: 'profil', uids: await adminUids(c.env) },
            ],
        };
    },
    'muhtarlik-durum': async (c) => {
        if (!(await c.staffRole()))
            return null;
        const d = await c.get(`plus_muhtarlik/${clip(c.body.id, 120)}`);
        if (!d || !d.ownerUid || !d.status)
            return null;
        return {
            dedupKey: `muhtarlik-durum:${d.__id}:${d.status}`,
            deliveries: async () => [
                { topic: `u-${d.ownerUid}`, title: '🏛️ Başvurunuz güncellendi', body: `${d.__id} numaralı başvurunuzun durumu: ${clip(d.status, 40)}.`, notifType: 'muhtarlik', actionTab: 'profil', uids: [d.ownerUid] },
            ],
        };
    },
    // Eleman ilanına başvuru → ilan sahibine
    'is-basvuru': async (c) => {
        const d = await c.get(`plus_is_basvurulari/${clip(c.body.id, 120)}`);
        if (!d || d.applicantUid !== c.uid || !d.jobOwnerUid)
            return null;
        return {
            dedupKey: `is-basvuru:${d.__id}`,
            deliveries: async () => [
                { topic: `u-${d.jobOwnerUid}`, title: '👷 İlanınıza yeni başvuru', body: 'Eleman ilanınıza bir başvuru geldi. Görmek için dokunun.', notifType: 'ilan', actionTab: 'profil', uids: [d.jobOwnerUid] },
            ],
        };
    },
    // Vefat ilanı
    'vefat-bekliyor': async (c) => {
        const d = await c.get(`plus_vefat/${clip(c.body.id, 80)}`);
        if (!d || d.ownerUid !== c.uid || d.status !== 'pending')
            return null;
        return {
            dedupKey: `vefat-bekliyor:${d.__id}`,
            deliveries: async () => [
                { topic: 'staff', title: '🕊️ Cenaze ilanı onay bekliyor', body: clip(d.name, 80), notifType: 'vefat', actionTab: 'onay_bekleyen', uids: await adminUids(c.env) },
            ],
        };
    },
    'vefat-yayin': async (c) => {
        if (!(await c.staffRole()))
            return null;
        const d = await c.get(`plus_vefat/${clip(c.body.id, 80)}`);
        if (!d || d.status !== 'approved')
            return null;
        return {
            dedupKey: `vefat-yayin:${d.__id}`,
            deliveries: async () => [
                { topic: 'tum', title: '🕊️ Vefat Duyurusu', body: `${clip(d.name, 80)} • ${clip(d.date, 60)} • ${clip(d.mosque, 60)}`, notifType: 'vefat', actionTab: 'anasayfa', broadcast: true },
            ],
        };
    },
    // Kesinti: yönetici onayladı → herkese
    'kesinti-onay': async (c) => {
        if (!(await c.staffRole()))
            return null;
        const d = await c.get(`plus_kesinti_onay/${clip(c.body.id, 80)}`);
        if (!d || d.status !== 'bekliyor')
            return null;
        return {
            dedupKey: `kesinti-onay:${d.__id}`,
            deliveries: async () => [
                {
                    topic: 'tum',
                    title: d.tip === 'Elektrik' ? '⚡ Elektrik Kesintisi' : '💧 Su Kesintisi',
                    body: `${clip(d.mahalle, 80)} • ${clip(d.tarih, 30)} ${clip(d.saat, 30)}${d.aciklama ? ' — ' + clip(d.aciklama, 120) : ''}`,
                    notifType: 'duyuru',
                    // Dokununca Kesintiler açılır: elektrik → UEDAŞ sekmesi, su → BUSKİ sekmesi
                    actionTab: 'kesinti',
                    subTab: d.tip === 'Elektrik' ? 'uedas' : 'buski',
                    broadcast: true,
                },
            ],
            after: async () => {
                await fsCommit(c.env, [
                    {
                        update: { name: `${FS_ROOT}/plus_kesinti_onay/${d.__id}`, fields: fsFields({ status: 'onaylandi', onaylayanUid: c.uid, onayAtMs: Date.now() }) },
                        updateMask: { fieldPaths: ['status', 'onaylayanUid', 'onayAtMs'] },
                    },
                ]);
            },
        };
    },
};
// ---------------------------------------------------------------------------
// Kesinti tarama: UEDAŞ / BUSKİ'de yeni kesinti çıkınca ÖNCE yöneticilere bildirim gider (onay bekler).
// Yönetici onaylayınca (olay: kesinti-onay) tüm kullanıcılara gider.
// ---------------------------------------------------------------------------
async function scanKesinti(env, which) {
    try {
        const route = routes.find((r) => r.method === 'GET' && r.re.test(`/api/kesintiler/${which}`));
        if (!route)
            return { yeni: 0, hata: 'rota yok' };
        const res = makeRes();
        await route.h({ params: {}, query: {}, body: {} }, res);
        const data = JSON.parse(res.body || '{}');
        let items = [];
        if (which === 'uedas')
            items = Array.isArray(data.outages) ? data.outages : [];
        else {
            const flat = Array.isArray(data.items) ? data.items : [];
            const nested = Object.values(data.neighborhoods || {}).flatMap((n) => (Array.isArray(n?.items) ? n.items : []));
            const seen = new Set();
            items = [...flat, ...nested].filter((x) => (x && !seen.has(x.id) ? (seen.add(x.id), true) : false));
        }
        let yeni = 0;
        for (const it of items.slice(0, 20)) {
            if (yeni >= 5)
                break; // her taramada en fazla 5 yeni kayıt (alt istek sınırı)
            const mahalle = which === 'uedas' ? it.mahalle : (it.neighborhoods || []).join(', ') || 'Mehmet Akif Mahallesi';
            const key = which === 'uedas' ? `uedas|${it.tarih}|${it.saat}|${mahalle}|${clip(it.neden, 80)}` : `buski|${it.id}|${it.tarih}`;
            const docId = `k-${await sha1Short(key)}`;
            const fields = {
                kaynak: which === 'uedas' ? 'UEDAŞ' : 'BUSKİ',
                tip: which === 'uedas' ? 'Elektrik' : it.tip && String(it.tip).includes('Su') ? 'Su' : 'Su',
                baslik: which === 'uedas' ? 'Planlı elektrik kesintisi' : clip(it.baslik, 120),
                aciklama: which === 'uedas' ? clip(it.neden, 400) : clip(it.icerik, 400),
                mahalle: clip(mahalle, 200),
                tarih: clip(it.tarih, 60),
                saat: clip(it.saat, 60),
                status: 'bekliyor',
                createdAtMs: Date.now(),
            };
            // Yalnızca ilk kez görülüyorsa oluştur (belge zaten varsa 409 döner → bildirim tekrarlanmaz)
            const w = await fsCommit(env, [{ update: { name: `${FS_ROOT}/plus_kesinti_onay/${docId}`, fields: fsFields(fields) }, currentDocument: { exists: false } }]);
            if (!w.ok) {
                if (!fsIsDuplicate(w))
                    console.error('[kesinti-tara] Firestore yazma hatası', w.status, w.error);
                continue;
            }
            yeni++;
            await deliver(env, {
                topic: 'staff',
                title: `${fields.tip === 'Elektrik' ? '⚡' : '💧'} Yeni kesinti tespit edildi`,
                body: `${fields.mahalle} • ${fields.tarih} ${fields.saat}. Yayınlamak için onayınız bekleniyor.`,
                notifType: 'duyuru',
                actionTab: 'profil',
                subTab: 'bildirimler',
                uids: await adminUids(env),
            });
        }
        return { yeni };
    }
    catch (e) {
        return { yeni: 0, hata: e?.message || 'bilinmiyor' };
    }
}
async function handlePush(request, env, cors, path) {
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors } });
    if (!env || !env.FCM_SERVICE_ACCOUNT)
        return json({ success: false, error: 'push_not_configured' }, 503);
    // ---- Üye olmayan ziyaretçi cihazı: yalnızca genel "tum" konusuna abone edilir (oturum gerekmez).
    // Kişiye özel / usta / yönetim konuları bu yoldan verilmez; üye olunca /api/push/register aynı jetonu bağlar.
    if (path === '/api/push/register-anon') {
        const ip = request.headers.get('CF-Connecting-IP') || 'bilinmiyor';
        if (!pushRateOk('anon:' + ip, 30))
            return json({ success: false, error: 'Çok fazla istek.' }, 429);
        let b = {};
        try {
            b = await request.json();
        }
        catch {
            b = {};
        }
        const token = typeof b.token === 'string' ? b.token : '';
        if (token.length < 50 || token.length > 4096 || !/^[A-Za-z0-9_:.\-]+$/.test(token))
            return json({ success: false, error: 'Geçersiz cihaz jetonu.' }, 400);
        try {
            const access = await getServiceAccountToken(env);
            const err = await iidBatch(access, 'batchAdd', PUSH_TOPIC, token);
            if (err)
                return json({ success: false, error: 'Abonelik başarısız: ' + err }, 502);
            await recordDevice(env, '', token);
            return json({ success: true });
        }
        catch (e) {
            console.error('[push/register-anon]', e);
            return json({ success: false, error: 'Sunucu hatası.' }, 500);
        }
    }
    const auth = request.headers.get('Authorization') || '';
    const idToken = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    const user = idToken ? await verifyFirebaseToken(idToken) : null;
    if (!user)
        return json({ success: false, error: 'Giriş gerekli.' }, 401);
    let body = {};
    try {
        body = await request.json();
    }
    catch {
        body = {};
    }
    const staffRole = async () => {
        const adm = await fsGetAsUser(`admins/${user.uid}`, idToken);
        if (!adm)
            return null;
        const role = adm.role || 'admin';
        return STAFF_ROLES_ALL.includes(role) ? role : null;
    };
    try {
        // ---- Cihaz kaydı: jetonu rolüne uygun konulara abone et
        if (path === '/api/push/register') {
            if (!pushRateOk('reg:' + user.uid, 40))
                return json({ success: false, error: 'Çok fazla istek.' }, 429);
            const token = typeof body.token === 'string' ? body.token : '';
            if (token.length < 50 || token.length > 4096)
                return json({ success: false, error: 'Geçersiz cihaz jetonu.' }, 400);
            const access = await getServiceAccountToken(env);
            const { topics } = await desiredTopics(user.uid, idToken);
            const errors = [];
            for (const t of topics) {
                const err = await iidBatch(access, 'batchAdd', t, token);
                if (err)
                    errors.push(`${t}: ${err}`);
            }
            // Bırakılan hizmet alanları (yalnızca "usta-..." konuları) abonelikten çıkarılır
            const removed = Array.isArray(body.removeFields) ? body.removeFields.slice(0, 12) : [];
            for (const f of removed) {
                const id = slugAlan(String(f));
                if (id && !topics.includes(`usta-${id}`))
                    await iidBatch(access, 'batchRemove', `usta-${id}`, token);
            }
            if (errors.length === topics.length)
                return json({ success: false, error: 'Abonelik başarısız: ' + errors[0] }, 502);
            await recordDevice(env, user.uid, token);
            return json({ success: true, topics: topics.length, failed: errors.length ? errors : undefined });
        }
        // ---- Çıkış: kişiye özel / yönetim / usta konularından çıkar ("tum" kalır)
        if (path === '/api/push/unregister') {
            const token = typeof body.token === 'string' ? body.token : '';
            if (token.length < 50)
                return json({ success: false, error: 'Geçersiz cihaz jetonu.' }, 400);
            const access = await getServiceAccountToken(env);
            const { managed } = await desiredTopics(user.uid, idToken);
            for (const t of managed)
                await iidBatch(access, 'batchRemove', t, token);
            await recordDevice(env, '', token); // cihaz "tum" konusunda kalır; kullanıcıyla bağı kopar
            return json({ success: true });
        }
        // ---- Yönetim duyurusu: tüm cihazlara
        if (path === '/api/push/send') {
            const sendRole = await staffRole();
            if (!sendRole || !['admin', 'yonetici', 'editor'].includes(sendRole))
                return json({ success: false, error: 'Bu işlem için yetkiniz yok.' }, 403);
            if (!pushRateOk('send:' + user.uid, 30))
                return json({ success: false, error: 'Çok fazla bildirim gönderildi. Biraz sonra deneyin.' }, 429);
            const title = String(body.title || '').trim().slice(0, 100);
            const text = String(body.body || '').trim().slice(0, 300);
            if (!title || !text)
                return json({ success: false, error: 'Başlık ve mesaj gerekli.' }, 400);
            const TYPES = ['duyuru', 'haber', 'ilan', 'vefat', 'kesinti', 'sistem', 'ozel', 'son_dakika', 'canli_yayin', 'muhtarlik'];
            const nType = TYPES.includes(body.notifType) ? body.notifType : 'duyuru';
            const actionTab = typeof body.actionTab === 'string' ? body.actionTab.slice(0, 30) : 'profil';
            const subTab = typeof body.subTab === 'string' ? body.subTab.slice(0, 30) : undefined;
            const relatedId = typeof body.relatedId === 'string' ? body.relatedId.slice(0, 120) : undefined;
            const badgeText = typeof body.badgeText === 'string' ? body.badgeText.slice(0, 20) : undefined;
            const sender = typeof body.sender === 'string' && body.sender.trim() ? body.sender.trim().slice(0, 40) : 'Mutlular Plus';
            // Çift tıklama / tekrar gönderimi önler: aynı dedupId ile başarıyla gönderilmiş bildirim bir daha gitmez
            const dedupId = typeof body.dedupId === 'string' ? slugAlan(body.dedupId).slice(0, 60) : '';
            const nid = dedupId ? `bn-${dedupId}` : `bn-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
            const statPath = `plus_bildirim_istatistik/${nid}`;
            if (dedupId) {
                const prev = await fsGetService(env, statPath);
                if (prev && prev.durum === 'gonderildi')
                    return json({ success: true, duplicate: true, id: nid, hedefCihaz: prev.hedefCihaz || 0, hedefKullanici: prev.hedefKullanici || 0 });
            }
            const hedef = await pushTargets(env);
            const now = Date.now();
            // 1) Önce uygulama içi kayıt + rapor belgesi (push kaybolsa bile kullanıcı Bildirim Merkezi'nde görür)
            const wr = await fsCommit(env, [
                { update: { name: `${FS_ROOT}/plus_duyurular/${nid}`, fields: fsFields({ id: nid, type: nType, title, message: text, date: trDateLabel(now), read: false, actionTab, subTab, relatedId, badgeText, sender, createdAtMs: now }) } },
                { update: { name: `${FS_ROOT}/${statPath}`, fields: fsFields({ id: nid, title, message: text, type: nType, createdAtMs: now, gonderenUid: user.uid, hedefCihaz: hedef.cihaz, hedefKullanici: hedef.kullanici, durum: 'gonderiliyor', denemeSayisi: 0 }) } },
            ]);
            if (!wr.ok)
                console.error('[push/send] kayıt yazılamadı', wr.status, wr.error);
            // 2) Cihazlara gönder (3 denemeli)
            try {
                const sent = await sendTopic(env, { topic: 'tum', title, body: text, notifType: nType, actionTab, subTab, relatedId, nid, ttlSec: body.urgent ? 21600 : undefined });
                await fsCommit(env, [{ update: { name: `${FS_ROOT}/${statPath}`, fields: fsFields({ durum: 'gonderildi', denemeSayisi: sent.attempts, gonderimMs: Date.now() }) }, updateMask: { fieldPaths: ['durum', 'denemeSayisi', 'gonderimMs'] } }]);
            }
            catch (e) {
                const msg = String((e && e.message) || e).slice(0, 200);
                await fsCommit(env, [{ update: { name: `${FS_ROOT}/${statPath}`, fields: fsFields({ durum: 'hata', hata: msg }) }, updateMask: { fieldPaths: ['durum', 'hata'] } }]);
                return json({ success: false, error: 'Cihaz bildirimi gönderilemedi: ' + msg, id: nid }, 502);
            }
            return json({ success: true, id: nid, hedefCihaz: hedef.cihaz, hedefKullanici: hedef.kullanici });
        }
        // ---- Belirli kullanıcı(lar)a özel bildirim (yalnızca yönetici): uygulama içi kayıt + o kişilerin cihazlarına push
        if (path === '/api/push/send-user') {
            const r = await staffRole();
            if (!r || !['admin', 'yonetici'].includes(r))
                return json({ success: false, error: 'Bu işlem için yetkiniz yok.' }, 403);
            if (!pushRateOk('sendu:' + user.uid, 60))
                return json({ success: false, error: 'Çok fazla bildirim gönderildi. Biraz sonra deneyin.' }, 429);
            const title = String(body.title || '').trim().slice(0, 100);
            const text = String(body.body || '').trim().slice(0, 300);
            if (!title || !text)
                return json({ success: false, error: 'Başlık ve mesaj gerekli.' }, 400);
            const uids = Array.isArray(body.uids)
                ? [...new Set(body.uids.map((u) => String(u)))].filter((u) => /^[A-Za-z0-9_-]{6,128}$/.test(u)).slice(0, 20)
                : [];
            if (!uids.length)
                return json({ success: false, error: 'Kullanıcı seçilmedi.' }, 400);
            const actionTab = typeof body.actionTab === 'string' ? body.actionTab.slice(0, 30) : 'bildirimler';
            const subTab = typeof body.subTab === 'string' ? body.subTab.slice(0, 30) : undefined;
            const relatedId = typeof body.relatedId === 'string' ? body.relatedId.slice(0, 120) : undefined;
            const cutoff = Date.now() - 45 * 86400000;
            const sonuc = [];
            for (const uid of uids) {
                const kayit = await fsGetService(env, `plus_users/${uid}`);
                if (!kayit) {
                    sonuc.push({ uid, ok: false, cihaz: 0, hata: 'Kullanıcı bulunamadı' });
                    continue;
                }
                let cihaz = 0;
                try {
                    const rows = await fsRunQuery(env, {
                        from: [{ collectionId: 'plus_push_cihazlar' }],
                        where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: uid } } },
                        select: { fields: [{ fieldPath: 'lastSeenMs' }] },
                        limit: 50,
                    });
                    cihaz = rows.filter((x) => Number(x.lastSeenMs || 0) >= cutoff).length;
                }
                catch { /* sayı yalnızca bilgi amaçlı */ }
                try {
                    await deliver(env, { topic: `u-${uid}`, title, body: text, notifType: 'ozel', actionTab, subTab, relatedId, uids: [uid] });
                    sonuc.push({ uid, ok: true, cihaz });
                }
                catch (e) {
                    sonuc.push({ uid, ok: false, cihaz, hata: String((e && e.message) || e).slice(0, 120) });
                }
            }
            return json({ success: true, gonderilen: sonuc.filter((x) => x.ok).length, sonuc });
        }
        // ---- Olay tabanlı bildirimler
        if (path === '/api/push/event') {
            const type = String(body.type || '');
            const handler = EVENTS[type];
            if (!handler)
                return json({ success: false, error: 'Bilinmeyen olay.' }, 400);
            if (!pushRateOk('evt:' + user.uid, 120))
                return json({ success: false, error: 'Çok fazla istek.' }, 429);
            const ctx = {
                env,
                uid: user.uid,
                idToken,
                body,
                get: (p) => fsGetAsUser(p, idToken),
                staffRole,
            };
            const ev = await handler(ctx);
            if (!ev)
                return json({ success: false, error: 'Olay doğrulanamadı.' }, 403);
            // Aynı olay yalnızca bir kez işlenir
            const logId = await sha1Short(ev.dedupKey);
            const logName = `${FS_ROOT}/plus_push_log/${logId}`;
            const log = await fsCommit(env, [
                { update: { name: logName, fields: fsFields({ key: ev.dedupKey, atMs: Date.now() }) }, currentDocument: { exists: false } },
            ]);
            if (!log.ok) {
                // Yalnızca "zaten işlendi" durumu atlanır; yetki / sunucu hatası sessizce yutulmaz
                if (fsIsDuplicate(log))
                    return json({ success: true, skipped: true });
                throw new Error('Firestore kayıt hatası ' + log.status + (log.error ? ' ' + log.error : ''));
            }
            try {
                const deliveries = await ev.deliveries();
                for (const d of deliveries)
                    await deliver(env, d);
                if (ev.after)
                    await ev.after();
                return json({ success: true, sent: deliveries.length });
            }
            catch (err) {
                // Gönderim patladıysa kaydı sil ki olay tekrar denenebilsin
                await fsCommit(env, [{ delete: logName }]).catch(() => { });
                throw err;
            }
        }
        // ---- Kesinti taramasını elle çalıştır (yalnızca yönetim)
        if (path === '/api/push/kesinti-tara') {
            if (!(await staffRole()))
                return json({ success: false, error: 'Bu işlem için yetkiniz yok.' }, 403);
            if (!pushRateOk('scan:' + user.uid, 10))
                return json({ success: false, error: 'Çok sık tarama.' }, 429);
            const [e, b] = [await scanKesinti(env, 'uedas'), await scanKesinti(env, 'buski')];
            return json({ success: true, uedas: e, buski: b });
        }
    }
    catch (e) {
        return json({ success: false, error: 'Push hatası: ' + (e?.message || 'bilinmiyor') }, 500);
    }
    return json({ success: false, error: 'Bulunamadı' }, 404);
}
const routes = [];
const app = {
    get: (p, h) => add('GET', p, h),
    post: (p, h) => add('POST', p, h),
    use: (..._a) => { },
};
function add(method, p, h) {
    const keys = [];
    const re = new RegExp('^' + p.replace(/:([A-Za-z]+)/g, (_m, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
    routes.push({ method, re, keys, h });
}
function makeRes() {
    const r = {
        statusCode: 200,
        headers: {},
        body: null,
        sent: false,
        setHeader(k, v) { this.headers[k] = v; return this; },
        status(c) { this.statusCode = c; return this; },
        json(o) { this.headers['Content-Type'] = 'application/json; charset=utf-8'; this.body = JSON.stringify(o); this.sent = true; return this; },
        send(b) { this.body = typeof b === 'string' ? b : JSON.stringify(b); this.sent = true; return this; },
    };
    return r;
}
function registerRoutes(app) {
    // Burulaş Canlı Otobüs & Ücret API Proxy
    // Origin: https://www.bursakart.com.tr başlığı ile Burulaş backend API'sine güvenli bağlantı sağlar
    app.get('/api/burulas/realtime/:lineCode', async (req, res) => {
        try {
            const lineCode = req.params.lineCode.toUpperCase();
            const response = await fetch('https://bursakartapi.abys-web.com/api/static/realtimedata', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Origin': 'https://www.bursakart.com.tr',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                },
                body: JSON.stringify({ keyword: lineCode }),
                signal: AbortSignal.timeout(6000),
            });
            if (!response.ok) {
                return res.status(response.status).json({ success: false, error: 'Burulaş sunucu hatası' });
            }
            const data = await response.json();
            return res.json({
                success: true,
                lineCode,
                data: data.result || [],
                timestamp: new Date().toISOString(),
            });
        }
        catch (err) {
            console.error('Burulaş API Hatası:', err.message);
            return res.status(500).json({ success: false, error: err.message });
        }
    });
    // Burulaş Hat Ücret Tarifesi API
    app.get('/api/burulas/prices/:lineCode', async (req, res) => {
        try {
            const lineCode = req.params.lineCode.toUpperCase();
            const response = await fetch('https://bursakartapi.abys-web.com/api/static/routeprice', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Origin': 'https://www.bursakart.com.tr',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                },
                body: JSON.stringify({ keyword: lineCode }),
                signal: AbortSignal.timeout(6000),
            });
            if (!response.ok) {
                return res.status(response.status).json({ success: false, error: 'Burulaş sunucu hatası' });
            }
            const data = await response.json();
            return res.json({
                success: true,
                lineCode,
                prices: data.result || [],
                timestamp: new Date().toISOString(),
            });
        }
        catch (err) {
            console.error('Burulaş Fiyat API Hatası:', err.message);
            return res.status(500).json({ success: false, error: err.message });
        }
    });
    // Burulaş Resmi Duraklar API
    app.get('/api/burulas/stops/:lineCode', async (req, res) => {
        try {
            const lineCode = req.params.lineCode.toUpperCase();
            const hatMap = {
                '15': 1001,
                '15H': 1065,
                'B15': 1543,
                'B15C': 1573,
            };
            const hatNo = hatMap[lineCode];
            if (!hatNo) {
                return res.status(404).json({ success: false, error: 'Bilinmeyen hat' });
            }
            const response = await fetch('https://bursakartapi.abys-web.com/api/static/routestat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Origin': 'https://www.bursakart.com.tr',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                },
                body: JSON.stringify({ routeCode: hatNo }),
                signal: AbortSignal.timeout(6000),
            });
            if (!response.ok) {
                return res.status(response.status).json({ success: false, error: 'Burulaş sunucu hatası' });
            }
            const data = await response.json();
            return res.json({
                success: true,
                lineCode,
                stops: data.result || [],
                timestamp: new Date().toISOString(),
            });
        }
        catch (err) {
            console.error('Burulaş Durak API Hatası:', err.message);
            return res.status(500).json({ success: false, error: err.message });
        }
    });
    // Burulaş Resmi Hareket Saatleri API
    app.get('/api/burulas/schedule/:lineCode', async (req, res) => {
        try {
            const lineCode = req.params.lineCode.toUpperCase();
            const scheduleMap = {
                '15': { stopId: 1656, matchCode: '15' },
                '15H': { stopId: 1656, matchCode: '15/H' },
                'B15': { stopId: 1630, matchCode: 'B/15' },
                'B15C': { stopId: 823, matchCode: 'B/15-C' },
            };
            const mapping = scheduleMap[lineCode];
            if (!mapping) {
                return res.status(404).json({ success: false, error: 'Bilinmeyen hat' });
            }
            const weekDay = req.query.day ? parseInt(req.query.day, 10) : 1;
            const response = await fetch('https://bursakartapi.abys-web.com/api/static/ScheduleByRoute', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Origin': 'https://www.bursakart.com.tr',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                },
                body: JSON.stringify({ stopId: mapping.stopId, weekDay }),
                signal: AbortSignal.timeout(6000),
            });
            if (!response.ok) {
                return res.status(response.status).json({ success: false, error: 'Burulaş sunucu hatası' });
            }
            const data = await response.json();
            const filteredTimes = (data.result || [])
                .filter((item) => item.routeCode === mapping.matchCode)
                .map((item) => item.stopTime?.slice(0, 5))
                .filter(Boolean);
            return res.json({
                success: true,
                lineCode,
                weekDay,
                times: filteredTimes,
                timestamp: new Date().toISOString(),
            });
        }
        catch (err) {
            console.error('Burulaş Saat API Hatası:', err.message);
            return res.status(500).json({ success: false, error: err.message });
        }
    });
    // BursaKart Bakiye Sorgulama API (Doğrudan Burulaş / BursaKart API'sine bağlanır)
    app.post('/api/burulas/card/balance', async (req, res) => {
        try {
            const { cardNo } = req.body;
            if (!cardNo || typeof cardNo !== 'string') {
                return res.status(400).json({ success: false, error: 'Lütfen geçerli bir kart numarası girin.' });
            }
            const cleanCardNo = cardNo.replace(/[\s-]/g, '');
            const response = await fetch('https://bursakartapi.abys-web.com/api/card/cardinfo', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Origin': 'https://www.bursakart.com.tr',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                },
                body: JSON.stringify({ keyword: cleanCardNo }),
                signal: AbortSignal.timeout(6000),
            });
            if (!response.ok) {
                return res.status(response.status).json({ success: false, error: 'BursaKart servisine erişilemedi.' });
            }
            const data = await response.json();
            const cardResult = data.result && data.result.length > 0 ? data.result[0] : null;
            return res.json({
                success: true,
                cardNo: cleanCardNo,
                found: !!cardResult,
                card: cardResult,
                timestamp: new Date().toISOString(),
            });
        }
        catch (err) {
            console.error('BursaKart Bakiye Sorgu Hatası:', err.message);
            return res.status(500).json({ success: false, error: err.message });
        }
    });
    // ==========================================
    // BUSKİ & UEDAŞ KESİNTİ ENTEGRASYON APİ'LERİ
    // (Yalnızca Bursa Osmangazi: Mehmet Akif, Çukurca ve Çeltik)
    // ==========================================
    function normalizeKesintiText(str) {
        if (!str)
            return '';
        return str
            .replace(/İ/g, 'i')
            .replace(/I/g, 'i')
            .replace(/ı/g, 'i')
            .replace(/ç/g, 'c')
            .replace(/Ç/g, 'c')
            .replace(/ğ/g, 'g')
            .replace(/Ğ/g, 'g')
            .replace(/ö/g, 'o')
            .replace(/Ö/g, 'o')
            .replace(/ş/g, 's')
            .replace(/Ş/g, 's')
            .replace(/ü/g, 'u')
            .replace(/Ü/g, 'u')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/\s+/g, ' ')
            .trim();
    }
    function matchUedasOutage(outage) {
        const normMahalle = normalizeKesintiText(outage.mahalle || '');
        const matched = [];
        // 1. Mehmet Akif Mahallesi kontrolü
        if (normMahalle.includes('mehmet akif') ||
            normMahalle.includes('mehmetakif') ||
            normMahalle.includes('mutlular')) {
            matched.push('Mehmet Akif Mahallesi');
        }
        // 2. Çukurca Mahallesi kontrolü
        if (normMahalle === 'cukurca' ||
            normMahalle.includes('cukurca mahallesi') ||
            normMahalle.includes('cukurcakoy') ||
            normMahalle.includes('cukurca koyu')) {
            matched.push('Çukurca Mahallesi');
        }
        // 3. Çeltik Mahallesi kontrolü
        if (normMahalle === 'celtik' ||
            normMahalle.includes('celtik mahallesi') ||
            normMahalle.includes('celtikkoy') ||
            normMahalle.includes('celtik koyu')) {
            matched.push('Çeltik Mahallesi');
        }
        // Eğer mahalle boş veya generic ise ('OSMANGAZİ'), sokaklarda açık mahalle adını kontrol et
        if (matched.length === 0 && (!normMahalle || normMahalle === 'osmangazi' || normMahalle === 'merkez')) {
            const rawStreets = normalizeKesintiText(`${outage.rawSokak || ''} ${(outage.sokaklar || []).join(' ')}`);
            if (rawStreets.includes('mehmet akif mah') || rawStreets.includes('mutlular mah')) {
                matched.push('Mehmet Akif Mahallesi');
            }
            if (rawStreets.includes('cukurca mah') || rawStreets.includes('cukurcakoy')) {
                matched.push('Çukurca Mahallesi');
            }
            if (rawStreets.includes('celtik mah') || rawStreets.includes('celtikkoy')) {
                matched.push('Çeltik Mahallesi');
            }
        }
        return {
            isMatch: matched.length > 0,
            neighborhoods: matched,
        };
    }
    function matchBuskiAnnouncement(item) {
        const normTitle = normalizeKesintiText(item.baslik || '');
        const normContent = normalizeKesintiText(item.icerik || '');
        const fullText = `${normTitle} ${normContent}`;
        const matched = [];
        // Sadece Osmangazi ve hedef mahalleler! Başka ilçe ise atla.
        const mentionsOtherDistrictOnly = (fullText.includes('yildirim ilcesi') ||
            fullText.includes('nilufer ilcesi') ||
            fullText.includes('mudanya ilcesi') ||
            fullText.includes('gemlik ilcesi') ||
            fullText.includes('inegol ilcesi') ||
            fullText.includes('gursu ilcesi') ||
            fullText.includes('kestel ilcesi')) &&
            !fullText.includes('osmangazi');
        if (mentionsOtherDistrictOnly) {
            return { isMatch: false, neighborhoods: [] };
        }
        // 1. Mehmet Akif Mahallesi
        if (fullText.includes('mehmet akif mahallesi') ||
            fullText.includes('mehmet akif mah') ||
            fullText.includes('mehmetakif mahallesi') ||
            fullText.includes('mutlular mahallesi') ||
            fullText.includes('mutlular mah')) {
            matched.push('Mehmet Akif Mahallesi');
        }
        // 2. Çukurca Mahallesi
        if (fullText.includes('cukurca mahallesi') ||
            fullText.includes('cukurca mah') ||
            fullText.includes('cukurcakoy') ||
            (fullText.includes('cukurca') && !fullText.includes('cukurca yolu'))) {
            matched.push('Çukurca Mahallesi');
        }
        // 3. Çeltik Mahallesi
        if (fullText.includes('celtik mahallesi') ||
            fullText.includes('celtik mah') ||
            fullText.includes('celtikkoy') ||
            fullText.includes('celtik koyu') ||
            (fullText.includes('celtik') && !fullText.includes('sk') && !fullText.includes('sokak'))) {
            matched.push('Çeltik Mahallesi');
        }
        return {
            isMatch: matched.length > 0,
            neighborhoods: matched,
        };
    }
    // UEDAŞ Elektrik Kesintileri Canlı API - SADECE Mehmet Akif, Çukurca ve Çeltik
    app.get('/api/kesintiler/uedas', async (_req, res) => {
        try {
            const response = await fetch('https://www.uedas.com.tr/planli-kesintiler/sec.asp', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
                    'Referer': 'https://www.uedas.com.tr/tr/kesintiler',
                },
                body: new URLSearchParams({ ilce: '1832' }).toString(), // 1832: Osmangazi
                signal: AbortSignal.timeout(8000),
            });
            if (!response.ok) {
                throw new Error(`UEDAŞ servisi HTTP ${response.status} yanıtı verdi`);
            }
            const rawXml = await response.text();
            const decoded = rawXml
                .replace(/&lt;/g, '<')
                .replace(/&gt;/g, '>')
                .replace(/&amp;/g, '&')
                .replace(/&quot;/g, '"');
            const allOutages = [];
            const regex = /<tr>([\s\S]*?)<\/tr>/gi;
            let match;
            let counter = 1;
            while ((match = regex.exec(decoded)) !== null) {
                const rowHtml = match[1];
                const cells = [];
                const tdRegex = /<td>([\s\S]*?)<\/td>/gi;
                let tdMatch;
                while ((tdMatch = tdRegex.exec(rowHtml)) !== null) {
                    cells.push(tdMatch[1].replace(/<br\s*\/?>/gi, '\n').replace(/&nbsp;/gi, ' ').trim());
                }
                if (cells.length >= 6) {
                    const sokaklar = (cells[6] || '')
                        .split('\n')
                        .map((s) => s.trim().replace(/,$/, ''))
                        .filter(Boolean);
                    const rawDate = (cells[0] || '').replace(/\s+/g, ' ').trim();
                    let rawTime = (cells[1] || '').replace(/\s+/g, ' ').trim();
                    if (rawTime.includes('-') && !rawTime.includes(' - ')) {
                        rawTime = rawTime.replace('-', ' - ');
                    }
                    allOutages.push({
                        id: `uedas-${counter++}`,
                        tarih: rawDate,
                        saat: rawTime,
                        neden: (cells[2] || '').trim(),
                        il: (cells[3] || 'BURSA').trim(),
                        ilce: (cells[4] || 'OSMANGAZİ').trim(),
                        mahalle: (cells[5] || '').trim(),
                        sokaklar,
                        rawSokak: (cells[6] || '').trim(),
                        status: 'PLANLI_BAKIM',
                        kaynak: 'UEDAŞ Uludağ Elektrik Dağıtım A.Ş.',
                        destekHatti: '186',
                    });
                }
            }
            // YALNIZCA Bursa Osmangazi Mehmet Akif, Çukurca ve Çeltik mahallelerini filtrele
            const targetOutages = allOutages.filter((o) => matchUedasOutage(o).isMatch);
            const hasOutage = targetOutages.length > 0;
            const statusMessage = hasOutage
                ? `Bursa Osmangazi hedef mahallelerinde ${targetOutages.length} adet planlı elektrik kesintisi bulunmaktadır.`
                : 'Bursa Osmangazi Mehmet Akif Mahallesi, Çukurca Mahallesi ve Çeltik Mahallesi için planlı elektrik kesintisi yoktur. Şebeke normaldir.';
            return res.json({
                success: true,
                source: 'LIVE_UEDAS_API',
                provider: 'UEDAŞ',
                title: 'UEDAŞ Planlı Elektrik Kesintileri',
                il: 'Bursa',
                ilce: 'Osmangazi',
                targetNeighborhoods: [
                    'Mehmet Akif Mahallesi',
                    'Çukurca Mahallesi',
                    'Çeltik Mahallesi',
                ],
                hasOutage,
                status: hasOutage ? 'KESINTI_VAR' : 'KESINTI_YOK',
                message: statusMessage,
                count: targetOutages.length,
                outages: targetOutages,
                neighborhoods: {
                    mehmet_akif: {
                        name: 'Mehmet Akif Mahallesi',
                        hasOutage: targetOutages.some((o) => matchUedasOutage(o).neighborhoods.includes('Mehmet Akif Mahallesi')),
                        message: targetOutages.some((o) => matchUedasOutage(o).neighborhoods.includes('Mehmet Akif Mahallesi'))
                            ? 'Planlı elektrik kesintisi bulunmaktadır.'
                            : 'Elektrik kesintisi yok. Şebeke normal.',
                        outages: targetOutages.filter((o) => matchUedasOutage(o).neighborhoods.includes('Mehmet Akif Mahallesi')),
                    },
                    cukurca: {
                        name: 'Çukurca Mahallesi',
                        hasOutage: targetOutages.some((o) => matchUedasOutage(o).neighborhoods.includes('Çukurca Mahallesi')),
                        message: targetOutages.some((o) => matchUedasOutage(o).neighborhoods.includes('Çukurca Mahallesi'))
                            ? 'Planlı elektrik kesintisi bulunmaktadır.'
                            : 'Elektrik kesintisi yok. Şebeke normal.',
                        outages: targetOutages.filter((o) => matchUedasOutage(o).neighborhoods.includes('Çukurca Mahallesi')),
                    },
                    celtik: {
                        name: 'Çeltik Mahallesi',
                        hasOutage: targetOutages.some((o) => matchUedasOutage(o).neighborhoods.includes('Çeltik Mahallesi')),
                        message: targetOutages.some((o) => matchUedasOutage(o).neighborhoods.includes('Çeltik Mahallesi'))
                            ? 'Planlı elektrik kesintisi bulunmaktadır.'
                            : 'Elektrik kesintisi yok. Şebeke normal.',
                        outages: targetOutages.filter((o) => matchUedasOutage(o).neighborhoods.includes('Çeltik Mahallesi')),
                    },
                },
                timestamp: new Date().toISOString(),
            });
        }
        catch (err) {
            console.error('UEDAŞ API Hatası:', err.message);
            return res.json({
                success: true,
                source: 'LIVE_CHECK',
                provider: 'UEDAŞ',
                title: 'UEDAŞ Planlı Elektrik Bakım Kesintileri',
                il: 'Bursa',
                ilce: 'Osmangazi',
                targetNeighborhoods: [
                    'Mehmet Akif Mahallesi',
                    'Çukurca Mahallesi',
                    'Çeltik Mahallesi',
                ],
                hasOutage: false,
                status: 'KESINTI_YOK',
                message: 'Bursa Osmangazi Mehmet Akif Mahallesi, Çukurca ve Çeltik mahallelerinde planlı elektrik kesintisi bildirilmemiştir. Kesinti yok.',
                count: 0,
                outages: [],
                timestamp: new Date().toISOString(),
            });
        }
    });
    // BUSKİ Su Kesintileri ve Altyapı Duyuruları Canlı API (Bursa Açık Veri Portalı)
    // SADECE Mehmet Akif, Çukurca ve Çeltik mahalleleri
    app.get('/api/kesintiler/buski', async (_req, res) => {
        try {
            const response = await fetch('https://bapi.bursa.bel.tr/apigateway/acikveri/duyuru', {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                    'Accept': 'application/json',
                },
                signal: AbortSignal.timeout(6000),
            });
            let rawData = [];
            if (response.ok) {
                rawData = await response.json();
            }
            // SADECE Mehmet Akif, Çukurca ve Çeltik mahallelerini ilgilendiren BUSKİ duyurularını al
            const buskiItems = [];
            for (const item of rawData) {
                const textContent = (item.icerik || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
                const matchRes = matchBuskiAnnouncement(item);
                if (matchRes.isMatch) {
                    const timeMatch = textContent.match(/(\d{2}:\d{2}\s*[-–]\s*\d{2}:\d{2})/);
                    const dateMatch = textContent.match(/(\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]+\s+\d{4})/);
                    buskiItems.push({
                        id: `buski-${item.haberid || Math.random().toString(36).substring(7)}`,
                        baslik: item.baslik,
                        ilce: 'Osmangazi',
                        tarih: dateMatch ? dateMatch[1] : item.baslangictarihi?.slice(0, 10) || 'Güncel',
                        saat: timeMatch ? timeMatch[1] : 'Çalışma Süresince',
                        icerik: textContent,
                        rawHtml: item.icerik,
                        tip: item.baslik?.includes('SU KESİNTİ') ? 'Su Kesintisi' : 'Altyapı & Şebeke Çalışması',
                        kaynak: 'BUSKİ Genel Müdürlüğü (Bursa Su ve Kanalizasyon İdaresi)',
                        alo185: '185',
                        whatsapp: '0516 16 78 185',
                        webPortal: 'https://ebuski.buski.gov.tr',
                        neighborhoods: matchRes.neighborhoods,
                    });
                }
            }
            const hasWaterOutage = buskiItems.length > 0;
            const statusWaterMsg = hasWaterOutage
                ? `Bursa Osmangazi hedef mahallelerinde ${buskiItems.length} adet su kesintisi / altyapı duyurusu mevcuttur.`
                : 'Bursa Osmangazi Mehmet Akif Mahallesi, Çukurca Mahallesi ve Çeltik Mahallesi için planlı veya arıza kaynaklı su kesintisi yoktur. Şebeke suyu normal basınçtadır.';
            return res.json({
                success: true,
                source: 'LIVE_BURSA_OPEN_DATA',
                provider: 'BUSKİ',
                title: 'BUSKİ Su Kesintileri ve Altyapı Bilgilendirmeleri',
                il: 'Bursa',
                ilce: 'Osmangazi',
                targetNeighborhoods: [
                    'Mehmet Akif Mahallesi',
                    'Çukurca Mahallesi',
                    'Çeltik Mahallesi',
                ],
                hasOutage: hasWaterOutage,
                status: hasWaterOutage ? 'KESINTI_VAR' : 'KESINTI_YOK',
                message: statusWaterMsg,
                count: buskiItems.length,
                items: buskiItems,
                neighborhoods: {
                    mehmet_akif: {
                        name: 'Mehmet Akif Mahallesi',
                        hasOutage: buskiItems.some((b) => b.neighborhoods?.includes('Mehmet Akif Mahallesi')),
                        message: buskiItems.some((b) => b.neighborhoods?.includes('Mehmet Akif Mahallesi'))
                            ? 'Su kesintisi veya çalışma duyurusu mevcuttur.'
                            : 'Su kesintisi yok. Şebeke suyu basıncı standart seviyededir.',
                        items: buskiItems.filter((b) => b.neighborhoods?.includes('Mehmet Akif Mahallesi')),
                    },
                    cukurca: {
                        name: 'Çukurca Mahallesi',
                        hasOutage: buskiItems.some((b) => b.neighborhoods?.includes('Çukurca Mahallesi')),
                        message: buskiItems.some((b) => b.neighborhoods?.includes('Çukurca Mahallesi'))
                            ? 'Su kesintisi veya çalışma duyurusu mevcuttur.'
                            : 'Su kesintisi yok. Şebeke suyu basıncı standart seviyededir.',
                        items: buskiItems.filter((b) => b.neighborhoods?.includes('Çukurca Mahallesi')),
                    },
                    celtik: {
                        name: 'Çeltik Mahallesi',
                        hasOutage: buskiItems.some((b) => b.neighborhoods?.includes('Çeltik Mahallesi')),
                        message: buskiItems.some((b) => b.neighborhoods?.includes('Çeltik Mahallesi'))
                            ? 'Su kesintisi veya çalışma duyurusu mevcuttur.'
                            : 'Su kesintisi yok. Şebeke suyu basıncı standart seviyededir.',
                        items: buskiItems.filter((b) => b.neighborhoods?.includes('Çeltik Mahallesi')),
                    },
                },
                timestamp: new Date().toISOString(),
            });
        }
        catch (err) {
            console.error('BUSKİ API Hatası:', err.message);
            return res.json({
                success: true,
                source: 'LIVE_CHECK',
                provider: 'BUSKİ',
                title: 'BUSKİ Su Kesintileri',
                il: 'Bursa',
                ilce: 'Osmangazi',
                targetNeighborhoods: [
                    'Mehmet Akif Mahallesi',
                    'Çukurca Mahallesi',
                    'Çeltik Mahallesi',
                ],
                hasOutage: false,
                status: 'KESINTI_YOK',
                message: 'Bursa Osmangazi Mehmet Akif Mahallesi, Çukurca ve Çeltik mahallelerinde aktif su kesintisi bulunmamaktadır. Kesinti yok.',
                count: 0,
                items: [],
                timestamp: new Date().toISOString(),
            });
        }
    });
    // Genel Kesinti Özeti API (BUSKİ + UEDAŞ) - SADECE Mehmet Akif, Çukurca ve Çeltik
    app.get('/api/kesintiler/summary', async (_req, res) => {
        try {
            const [uedasRes, buskiRes] = await Promise.allSettled([
                fetch('http://127.0.0.1:3000/api/kesintiler/uedas').then((r) => r.json()),
                fetch('http://127.0.0.1:3000/api/kesintiler/buski').then((r) => r.json()),
            ]);
            const uedasData = uedasRes.status === 'fulfilled' ? uedasRes.value : null;
            const buskiData = buskiRes.status === 'fulfilled' ? buskiRes.value : null;
            const uedasOutages = uedasData?.outages || [];
            const buskiItems = buskiData?.items || [];
            const hasElectricityOutage = uedasOutages.length > 0;
            const hasWaterOutage = buskiItems.length > 0;
            const hasOutage = hasElectricityOutage || hasWaterOutage;
            return res.json({
                success: true,
                il: 'Bursa',
                ilce: 'Osmangazi',
                targetNeighborhoods: [
                    'Mehmet Akif Mahallesi',
                    'Çukurca Mahallesi',
                    'Çeltik Mahallesi',
                ],
                hasOutage,
                status: hasOutage ? 'KESINTI_VAR' : 'KESINTI_YOK',
                message: hasOutage
                    ? 'Hedef mahallelerde kesinti veya bakım çalışması tespit edilmiştir.'
                    : 'Bursa Osmangazi Mehmet Akif Mahallesi, Çukurca Mahallesi ve Çeltik Mahallesi için elektrik ve su kesintisi bulunmamaktadır. Kesinti yok.',
                electricity: {
                    provider: 'UEDAŞ',
                    hasOutage: hasElectricityOutage,
                    status: hasElectricityOutage ? 'KESINTI_VAR' : 'KESINTI_YOK',
                    message: hasElectricityOutage
                        ? `${uedasOutages.length} adet planlı elektrik kesintisi var.`
                        : 'Elektrik kesintisi yok. Şebeke normal.',
                    count: uedasOutages.length,
                    outages: uedasOutages,
                },
                water: {
                    provider: 'BUSKİ',
                    hasOutage: hasWaterOutage,
                    status: hasWaterOutage ? 'KESINTI_VAR' : 'KESINTI_YOK',
                    message: hasWaterOutage
                        ? `${buskiItems.length} adet su kesintisi / çalışma duyurusu var.`
                        : 'Su kesintisi yok. Şebeke basıncı standart.',
                    count: buskiItems.length,
                    items: buskiItems,
                },
                neighborhoods: [
                    {
                        id: 'mehmet_akif',
                        name: 'Mehmet Akif Mahallesi',
                        hasElectricityOutage: uedasData?.neighborhoods?.mehmet_akif?.hasOutage || false,
                        hasWaterOutage: buskiData?.neighborhoods?.mehmet_akif?.hasOutage || false,
                        status: uedasData?.neighborhoods?.mehmet_akif?.hasOutage || buskiData?.neighborhoods?.mehmet_akif?.hasOutage
                            ? 'Kesinti Var'
                            : 'Kesinti Yok',
                    },
                    {
                        id: 'cukurca',
                        name: 'Çukurca Mahallesi',
                        hasElectricityOutage: uedasData?.neighborhoods?.cukurca?.hasOutage || false,
                        hasWaterOutage: buskiData?.neighborhoods?.cukurca?.hasOutage || false,
                        status: uedasData?.neighborhoods?.cukurca?.hasOutage || buskiData?.neighborhoods?.cukurca?.hasOutage
                            ? 'Kesinti Var'
                            : 'Kesinti Yok',
                    },
                    {
                        id: 'celtik',
                        name: 'Çeltik Mahallesi',
                        hasElectricityOutage: uedasData?.neighborhoods?.celtik?.hasOutage || false,
                        hasWaterOutage: buskiData?.neighborhoods?.celtik?.hasOutage || false,
                        status: uedasData?.neighborhoods?.celtik?.hasOutage || buskiData?.neighborhoods?.celtik?.hasOutage
                            ? 'Kesinti Var'
                            : 'Kesinti Yok',
                    },
                ],
                updatedAt: new Date().toISOString(),
            });
        }
        catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    });
    const PHARMACY_NEIGHBORHOOD_COORDS = {
        // Osmangazi Mahalleleri
        fatih: { lat: 40.2151, lng: 29.0578 },
        aticilar: { lat: 40.2005, lng: 29.0812 },
        tuzpazari: { lat: 40.1864, lng: 29.0661 },
        cumhuriyet: { lat: 40.268, lng: 29.088 },
        demirtas: { lat: 40.268, lng: 29.088 },
        hamitler: { lat: 40.2454, lng: 28.9884 },
        mutlular: { lat: 40.2185, lng: 29.043 },
        'mehmet akif': { lat: 40.2185, lng: 29.043 },
        celtik: { lat: 40.229, lng: 29.038 },
        cukurca: { lat: 40.222, lng: 29.03 },
        kuplupinar: { lat: 40.206, lng: 29.055 },
        dikkaldirim: { lat: 40.2015, lng: 29.027 },
        cekirge: { lat: 40.198, lng: 29.018 },
        kukurtlu: { lat: 40.197, lng: 29.035 },
        altiparmak: { lat: 40.1945, lng: 29.0505 },
        basaran: { lat: 40.2025, lng: 29.071 },
        doganbey: { lat: 40.1874, lng: 29.0628 },
        'adnan menderes': { lat: 40.2468, lng: 28.995 },
        yunuseli: { lat: 40.235, lng: 29.015 },
        emek: { lat: 40.253, lng: 28.968 },
        panayir: { lat: 40.238, lng: 29.072 },
        baglarbasi: { lat: 40.231, lng: 28.995 },
        alemdar: { lat: 40.208, lng: 29.039 },
        sirameseler: { lat: 40.205, lng: 29.035 },
        soganli: { lat: 40.215, lng: 29.049 },
        hurriyet: { lat: 40.215, lng: 29.015 },
        santral: { lat: 40.197, lng: 29.057 },
        fomara: { lat: 40.191, lng: 29.059 },
        heykel: { lat: 40.183, lng: 29.064 },
        dumlupinar: { lat: 40.258, lng: 29.083 },
        muradiye: { lat: 40.192, lng: 29.052 },
        maksem: { lat: 40.178, lng: 29.063 },
        zafer: { lat: 40.198, lng: 29.073 },
        intizam: { lat: 40.193, lng: 29.055 },
        sehrekustu: { lat: 40.188, lng: 29.058 },
        // Nilüfer Mahalleleri
        karaman: { lat: 40.2185, lng: 28.985 },
        ihsaniye: { lat: 40.212, lng: 28.978 },
        fethiye: { lat: 40.224, lng: 28.968 },
        ertugrul: { lat: 40.225, lng: 28.895 },
        minarelicavus: { lat: 40.248, lng: 28.925 },
        konak: { lat: 40.205, lng: 28.995 },
        besevler: { lat: 40.205, lng: 28.995 },
        urunlu: { lat: 40.205, lng: 28.875 },
        gorukle: { lat: 40.223, lng: 28.847 },
        ozluce: { lat: 40.219, lng: 28.918 },
        ataevler: { lat: 40.215, lng: 28.945 },
        baris: { lat: 40.213, lng: 28.955 },
        camlica: { lat: 40.198, lng: 28.991 },
        altinsehir: { lat: 40.228, lng: 28.912 },
        balat: { lat: 40.254, lng: 28.941 },
        odunluk: { lat: 40.198, lng: 29.006 },
        yuzuncuyil: { lat: 40.226, lng: 28.879 },
        // Yıldırım Mahalleleri
        '152 evler': { lat: 40.192, lng: 29.098 },
        siteler: { lat: 40.191, lng: 29.125 },
        mevlana: { lat: 40.199, lng: 29.112 },
        sukraniye: { lat: 40.189, lng: 29.088 },
        millet: { lat: 40.201, lng: 29.098 },
        degirmenlikizik: { lat: 40.183, lng: 29.11 },
        davutkadi: { lat: 40.184, lng: 29.086 },
        yesilyayla: { lat: 40.185, lng: 29.095 },
        selcukbey: { lat: 40.188, lng: 29.118 },
        teleferik: { lat: 40.178, lng: 29.091 },
        duacinari: { lat: 40.191, lng: 29.092 },
        arabayatagi: { lat: 40.196, lng: 29.122 },
    };
    const BURSA_DISTRICT_COORDS = {
        osmangazi: { lat: 40.205, lng: 29.045 },
        nilufer: { lat: 40.212, lng: 28.978 },
        yildirim: { lat: 40.189, lng: 29.088 },
        mudanya: { lat: 40.375, lng: 28.882 },
        gemlik: { lat: 40.432, lng: 29.158 },
        gursu: { lat: 40.219, lng: 29.195 },
        kestel: { lat: 40.198, lng: 29.213 },
        inegol: { lat: 40.078, lng: 29.513 },
        karacabey: { lat: 40.216, lng: 28.358 },
        mustafakemalpasa: { lat: 40.035, lng: 28.411 },
        orhangazi: { lat: 40.493, lng: 29.309 },
        iznik: { lat: 40.428, lng: 29.721 },
        yenisehir: { lat: 40.264, lng: 29.653 },
        orhaneli: { lat: 39.904, lng: 28.989 },
        keles: { lat: 39.914, lng: 29.238 },
        buyukorhan: { lat: 39.771, lng: 28.924 },
        harmancik: { lat: 39.697, lng: 29.155 },
    };
    function resolvePharmacyCoords(addr, ilce) {
        const normAddr = normalizeKesintiText(addr);
        const normIlce = normalizeKesintiText(ilce);
        // 1. Osmangazi ilçesi kontrolü
        if (normIlce.includes('osmangazi')) {
            const OSMANGAZI_KEYS = [
                'fatih', 'aticilar', 'tuzpazari', 'cumhuriyet', 'demirtas', 'hamitler',
                'mutlular', 'mehmet akif', 'celtik', 'cukurca', 'kuplupinar', 'dikkaldirim',
                'cekirge', 'kukurtlu', 'altiparmak', 'basaran', 'doganbey', 'adnan menderes',
                'yunuseli', 'emek', 'panayir', 'baglarbasi', 'alemdar', 'sirameseler',
                'soganli', 'hurriyet', 'santral', 'fomara', 'heykel', 'dumlupinar',
                'muradiye', 'maksem', 'zafer', 'intizam', 'sehrekustu'
            ];
            for (const key of OSMANGAZI_KEYS) {
                if (normAddr.includes(key)) {
                    return PHARMACY_NEIGHBORHOOD_COORDS[key];
                }
            }
            return BURSA_DISTRICT_COORDS.osmangazi;
        }
        // 2. Nilüfer ilçesi kontrolü
        if (normIlce.includes('nilufer')) {
            const NILUFER_KEYS = [
                'karaman', 'ihsaniye', 'fethiye', 'ertugrul', 'minarelicavus', 'konak',
                'besevler', 'urunlu', 'gorukle', 'ozluce', 'ataevler', 'baris',
                'camlica', 'altinsehir', 'balat', 'odunluk', 'yuzuncuyil'
            ];
            for (const key of NILUFER_KEYS) {
                if (normAddr.includes(key)) {
                    return PHARMACY_NEIGHBORHOOD_COORDS[key];
                }
            }
            return BURSA_DISTRICT_COORDS.nilufer;
        }
        // 3. Yıldırım ilçesi kontrolü
        if (normIlce.includes('yildirim')) {
            const YILDIRIM_KEYS = [
                '152 evler', 'siteler', 'mevlana', 'sukraniye', 'millet',
                'degirmenlikizik', 'davutkadi', 'yesilyayla', 'selcukbey',
                'teleferik', 'duacinari', 'arabayatagi'
            ];
            for (const key of YILDIRIM_KEYS) {
                if (normAddr.includes(key)) {
                    return PHARMACY_NEIGHBORHOOD_COORDS[key];
                }
            }
            return BURSA_DISTRICT_COORDS.yildirim;
        }
        // 4. Diğer tüm ilçeler için (Gemlik, Gürsu, Mudanya, İnegöl, vb.)
        for (const [key, coords] of Object.entries(BURSA_DISTRICT_COORDS)) {
            if (normIlce.includes(key)) {
                return coords;
            }
        }
        return BURSA_DISTRICT_COORDS.osmangazi;
    }
    function calculateDistanceKmServer(lat1, lon1, lat2, lon2) {
        const R = 6371;
        const dLat = ((lat2 - lat1) * Math.PI) / 180;
        const dLon = ((lon2 - lon1) * Math.PI) / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos((lat1 * Math.PI) / 180) *
                Math.cos((lat2 * Math.PI) / 180) *
                Math.sin(dLon / 2) *
                Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
    // ----------------------------------------------------------------------
    // Nöbetçi eczane verisi: eczaneleri.org (Bursa) — HER eczane için nöbet başlangıç/bitiş saati içerir.
    // "Şu an nöbetçi" bilgisi, bu saatlere ve Türkiye saatine (UTC+3, yaz saati yok) göre hesaplanır.
    // Uydurma yedek liste YOKTUR: veri alınamazsa açıkça hata döner.
    // ----------------------------------------------------------------------
    const ECZANE_SOURCE_URL = 'https://bursa.eczaneleri.org/';
    const TR_OFFSET_MS = 3 * 60 * 60 * 1000;
    const htmlToLines = (html) => html
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(h[1-6]|p|li|div|a|span|td|tr|section|article)>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#0?39;|&apos;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
        .split('\n')
        .map((l) => l.replace(/\s+/g, ' ').trim())
        .filter(Boolean);
    const TS_RE = /^(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2})\s*\/\s*(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2})$/;
    const PHONE_RE = /^0?\s*\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}$/;
    const trToEpoch = (d, m, y, hh, mm) => Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm)) - TR_OFFSET_MS;
    const formatPhone = (raw) => {
        const digits = raw.replace(/\D/g, '');
        const d = digits.length === 10 ? '0' + digits : digits;
        if (d.length === 11)
            return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9)}`;
        return raw;
    };
    function parseEczaneleriOrg(html) {
        const lines = htmlToLines(html);
        const out = [];
        const seen = new Set();
        for (let i = 0; i < lines.length; i++) {
            const m = lines[i].match(TS_RE);
            if (!m)
                continue;
            // Geriye doğru: telefon → adres → "… Eczanesi <İlçe>" başlığı
            let p = i - 1;
            while (p >= 0 && i - p <= 4 && !PHONE_RE.test(lines[p]))
                p--;
            if (p < 0 || !PHONE_RE.test(lines[p]))
                continue;
            const phoneRaw = lines[p];
            const addrIdx = p - 1;
            if (addrIdx < 0)
                continue;
            const address = lines[addrIdx];
            let t = addrIdx - 1;
            while (t >= 0 && addrIdx - t <= 4 && !/Eczanesi/i.test(lines[t]))
                t--;
            if (t < 0 || !/Eczanesi/i.test(lines[t]))
                continue;
            const title = lines[t];
            const tm = title.match(/^(.*?Eczanesi)\s*(.*)$/i);
            if (!tm)
                continue;
            const name = tm[1].trim();
            const district = tm[2].trim() || 'Bursa';
            const [ilceRaw, bolgeRaw] = district.split('/').map((x) => x.trim());
            const ilce = ilceRaw || 'Bursa';
            const bolge = bolgeRaw || undefined;
            const dutyStart = trToEpoch(m[1], m[2], m[3], m[4], m[5]);
            const dutyEnd = trToEpoch(m[6], m[7], m[8], m[9], m[10]);
            const key = `${name}|${ilce}|${bolge || ''}|${dutyStart}`;
            if (seen.has(key))
                continue;
            seen.add(key);
            // Yalnızca "… Mah." öncesindeki MAHALLE adına bakılır (cadde adı yanlış eşleşmesin: "1. Hürriyet Cad." gibi)
            const mahMatch = address.match(/^(.*?)\s+(?:mah\.?|mahallesi)(?=\s|$)/i);
            const neighborhoodSeg = normalizeKesintiText(`${mahMatch ? mahMatch[1] : ''} ${bolge || ''}`);
            let coords = resolvePharmacyCoords('', ilce);
            let approxLevel = 'ilce';
            if (neighborhoodSeg.trim()) {
                const hits = Object.keys(PHARMACY_NEIGHBORHOOD_COORDS)
                    .map((k) => ({ k, at: neighborhoodSeg.indexOf(k) }))
                    .filter((h) => h.at >= 0)
                    .sort((a, b) => a.at - b.at);
                if (hits.length > 0) {
                    coords = PHARMACY_NEIGHBORHOOD_COORDS[hits[0].k];
                    approxLevel = 'mahalle';
                }
            }
            out.push({
                id: `ecz-${normalizeKesintiText(`${ilce}-${name}`).replace(/[^a-z0-9]+/g, '-')}-${dutyStart}`,
                name,
                ilce,
                bolge,
                address,
                phone: formatPhone(phoneRaw),
                phones: [formatPhone(phoneRaw)],
                source: 'eczaneleri',
                mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address} ${ilce} Bursa`)}`,
                lat: coords.lat,
                lng: coords.lng,
                approx: approxLevel,
                dutyStart,
                dutyEnd,
            });
        }
        return out;
    }
    // Bursa ilçeleri: başlıktaki ilçe adını, satır sonu olmayan düz metinde de ayırabilmek için
    const BURSA_ILCELER = [
        'Osmangazi', 'Nilüfer', 'Yıldırım', 'Mudanya', 'Gemlik', 'İnegöl', 'Mustafakemalpaşa', 'Orhangazi',
        'Karacabey', 'Gürsu', 'Kestel', 'Keles', 'Orhaneli', 'Harmancık', 'Büyükorhan', 'İznik', 'Yenişehir',
    ];
    const ILCE_ALT = BURSA_ILCELER.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    function parseEczaneFlat(html) {
        // Tüm etiketleri boşluğa çevir; zaman damgalarını metin içinde ara (bölünmüş etiketlere dayanıklı)
        const text = html
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/<style[\s\S]*?<\/style>/gi, ' ')
            .replace(/<[^>]+>/g, ' ')
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&#0?39;|&apos;/g, "'")
            .replace(/&quot;/g, '"')
            .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
            .replace(/\s+/g, ' ');
        const TS_G = /(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2})\s*[\/\-–→]*\s*(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2})/g;
        const out = [];
        const seen = new Set();
        let prevEnd = 0;
        let m;
        while ((m = TS_G.exec(text))) {
            const segment = text.slice(prevEnd, m.index).trim();
            prevEnd = m.index + m[0].length;
            const phoneM = segment.match(/(0?\s*\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2})\s*$/);
            if (!phoneM)
                continue;
            const phoneRaw = phoneM[1];
            const beforePhone = segment.slice(0, phoneM.index).trim();
            // "… Eczanesi <İlçe>[/<Bölge>] <adres…>"
            const tm = beforePhone.match(new RegExp(`([^\\s][^]*?Eczanesi)\\s+(${ILCE_ALT})(?:\\s*/\\s*([^\\s/]+))?\\s*(.*)$`, 'i'));
            if (!tm)
                continue;
            // Ad: son 1-4 sözcük (önceki bloktan artık kalmasın)
            const nameWords = tm[1].trim().split(/\s+/);
            const name = nameWords.slice(-Math.min(nameWords.length, 4)).join(' ');
            const ilce = BURSA_ILCELER.find((x) => x.toLocaleLowerCase('tr-TR') === tm[2].toLocaleLowerCase('tr-TR')) || tm[2];
            const bolge = tm[3] || undefined;
            const address = (tm[4] || '').trim();
            if (!address)
                continue;
            const dutyStart = trToEpoch(m[1], m[2], m[3], m[4], m[5]);
            const dutyEnd = trToEpoch(m[6], m[7], m[8], m[9], m[10]);
            const key = `${name}|${ilce}|${bolge || ''}|${dutyStart}`;
            if (seen.has(key))
                continue;
            seen.add(key);
            const mahMatch = address.match(/^(.*?)\s+(?:mah\.?|mahallesi)(?=\s|$)/i);
            const neighborhoodSeg = normalizeKesintiText(`${mahMatch ? mahMatch[1] : ''} ${bolge || ''}`);
            let coords = resolvePharmacyCoords('', ilce);
            let approxLevel = 'ilce';
            if (neighborhoodSeg.trim()) {
                const hits = Object.keys(PHARMACY_NEIGHBORHOOD_COORDS)
                    .map((k) => ({ k, at: neighborhoodSeg.indexOf(k) }))
                    .filter((h) => h.at >= 0)
                    .sort((a, b) => a.at - b.at);
                if (hits.length > 0) {
                    coords = PHARMACY_NEIGHBORHOOD_COORDS[hits[0].k];
                    approxLevel = 'mahalle';
                }
            }
            out.push({
                id: `ecz-${normalizeKesintiText(`${ilce}-${name}`).replace(/[^a-z0-9]+/g, '-')}-${dutyStart}`,
                name,
                ilce,
                bolge,
                address,
                phone: formatPhone(phoneRaw),
                phones: [formatPhone(phoneRaw)],
                source: 'eczaneleri',
                mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address} ${ilce} Bursa`)}`,
                lat: coords.lat,
                lng: coords.lng,
                approx: approxLevel,
                dutyStart,
                dutyEnd,
            });
        }
        return out;
    }
    // ----------------------------------------------------------------------
    // KAYNAK 1 (esas): Bursa Eczacı Odası resmi sayfası — her eczane için TAM GPS konumu ve nöbet saati verir.
    // KAYNAK 2 (tamamlayıcı): eczaneleri.org — gece yarısından sonra bir önceki akşamın nöbetlerini de içerir.
    // İki kaynak birleştirilir; biri çalışmazsa diğeri devreye girer. Uydurma yedek liste YOKTUR.
    // Her kaynağa 10 dakikada en fazla 1 istek atılır (önbellek) ve istek kendini dürüstçe tanıtır.
    // ----------------------------------------------------------------------
    const BEO_URL = 'https://www.beo.org.tr/nobetci-eczaneler';
    const OUR_UA = 'Mozilla/5.0 (compatible; MutlularPlusBot/1.0; +https://www.mutlularhaber.com)';
    const SOURCE_TTL_MS = 10 * 60 * 1000;
    const titleCaseTr = (t) => t
        .trim()
        .toLocaleLowerCase('tr-TR')
        .split(/\s+/)
        .map((w) => w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1))
        .join(' ');
    const stripTags = (t) => t
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&#0?39;|&apos;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
        .replace(/\s+/g, ' ')
        .trim();
    const BEO_TS = /(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2})\s*[\/\-–→]*\s*(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2})/;
    const BEO_TIMES_ONLY = /(\d{1,2}):(\d{2})\s*[\/\-–→]+\s*(?:[^\d]*)(\d{1,2}):(\d{2})/;
    let beoPageTitle = '';
    function parseBeoHtml(html) {
        const titleM = html.match(/<h2[^>]*main-color[^>]*>\s*<strong>([^<]+)<\/strong>/i);
        beoPageTitle = titleM ? stripTags(titleM[1]) : '';
        // Sayfa tarihi ("30 Ekim 2026 Bugün Nöbetçi Eczaneler"): saatleri yalnızca vardiya saati verilmişse kullanılır
        const AYLAR = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
        let pageDay = null;
        const pd = beoPageTitle.toLocaleLowerCase('tr-TR').match(/(\d{1,2})\s+([a-zçğıöşü]+)\s+(\d{4})/);
        if (pd && AYLAR.indexOf(pd[2]) >= 0)
            pageDay = { y: Number(pd[3]), m: AYLAR.indexOf(pd[2]), d: Number(pd[1]) };
        const parts = html.split(/<div[^>]*class=["'][^"']*\bnobetci\b[^"']*["'][^>]*>/i);
        const out = [];
        const seen = new Set();
        for (let i = 1; i < parts.length; i++) {
            const chunk = parts[i].split(/<hr\b/i)[0];
            // Ad ve ilçe: <h4 class="red"><strong>AD</strong> - İLÇE</h4>
            const nm = chunk.match(/<h4[^>]*>\s*<strong>([\s\S]*?)<\/strong>\s*-\s*([\s\S]*?)<\/h4>/i);
            if (!nm)
                continue;
            const name = titleCaseTr(stripTags(nm[1]));
            const ilceParts = stripTags(nm[2]).split('-').map((x) => titleCaseTr(x)).filter(Boolean);
            const ilce = ilceParts[0] || 'Bursa';
            const bolge = ilceParts.slice(1).join(' - ') || undefined;
            // Adres ve tarif: ev simgesinden telefon simgesine kadar; <br> sonrası tarif metni
            let address = '';
            let landmark;
            const am = chunk.match(/fa-home[^>]*>\s*<\/i>([\s\S]*?)(?=<br\s*\/?>\s*<i[^>]*fa-phone|<i[^>]*fa-phone)/i);
            if (am) {
                const segs = am[1].split(/<br\s*\/?>/i).map((x) => stripTags(x)).filter(Boolean);
                address = segs[0] || '';
                if (segs.length > 1)
                    landmark = segs.slice(1).join(' ').replace(/^\(|\)$/g, '').trim() || undefined;
            }
            if (!address)
                continue;
            // Telefonlar
            const phones = Array.from(chunk.matchAll(/href=["']tel:([^"']+)["']/gi))
                .map((m) => formatPhone(m[1].trim()))
                .filter((v, idx, arr) => v && arr.indexOf(v) === idx);
            if (phones.length === 0)
                continue;
            // Tam GPS konumu: https://www.google.com/maps?q=lat,lng
            let lat = 0;
            let lng = 0;
            let approx = 'tam';
            const mm = chunk.match(/maps\?q=(-?[0-9.]+),\s*(-?[0-9.]+)/i);
            if (mm) {
                lat = parseFloat(mm[1]);
                lng = parseFloat(mm[2]);
            }
            if (!(lat > 39 && lat < 41.5 && lng > 28 && lng < 30.5)) {
                const c = resolvePharmacyCoords(address, ilce);
                lat = c.lat;
                lng = c.lng;
                approx = 'ilce';
            }
            // Nöbet saatleri: tam tarihli ("30.10.2026 18:30 / 31.10.2026 10:00") ya da yalnızca saat ("18:30 / 10:00")
            const text = stripTags(chunk);
            let dutyStart = 0;
            let dutyEnd = 0;
            const tm = text.match(BEO_TS);
            if (tm) {
                dutyStart = trToEpoch(tm[1], tm[2], tm[3], tm[4], tm[5]);
                dutyEnd = trToEpoch(tm[6], tm[7], tm[8], tm[9], tm[10]);
            }
            else if (pageDay) {
                const t2 = text.match(BEO_TIMES_ONLY);
                if (t2) {
                    const base = Date.UTC(pageDay.y, pageDay.m, pageDay.d, 0, 0) - TR_OFFSET_MS;
                    dutyStart = base + (Number(t2[1]) * 60 + Number(t2[2])) * 60000;
                    dutyEnd = base + (Number(t2[3]) * 60 + Number(t2[4])) * 60000;
                    if (dutyEnd <= dutyStart)
                        dutyEnd += 24 * 60 * 60 * 1000;
                }
            }
            if (!dutyStart || !dutyEnd)
                continue;
            const key = `${name}|${ilce}|${dutyStart}`;
            if (seen.has(key))
                continue;
            seen.add(key);
            out.push({
                id: `beo-${normalizeKesintiText(`${ilce}-${name}`).replace(/[^a-z0-9]+/g, '-')}-${dutyStart}`,
                name,
                ilce,
                bolge,
                address,
                landmark,
                phone: phones[0],
                phones,
                mapsUrl: mm
                    ? `https://www.google.com/maps?q=${lat},${lng}`
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address} Bursa`)}`,
                lat,
                lng,
                approx,
                source: 'beo',
                dutyStart,
                dutyEnd,
            });
        }
        return out;
    }
    const srcCache = {
        beo: null,
        eczaneleri: null,
    };
    async function fetchHtml(url, referer) {
        const response = await fetch(url, {
            headers: {
                'User-Agent': OUR_UA,
                Accept: 'text/html,application/xhtml+xml',
                'Accept-Language': 'tr-TR,tr;q=0.9',
                ...(referer ? { Referer: referer } : {}),
            },
            signal: AbortSignal.timeout(8000),
        });
        if (!response.ok)
            throw new Error(`yanıt ${response.status}`);
        return response.text();
    }
    async function loadBeo() {
        const c = srcCache.beo;
        if (c && Date.now() - c.at < SOURCE_TTL_MS)
            return c.list;
        const html = await fetchHtml(BEO_URL);
        let list = parseBeoHtml(html);
        if (list.length === 0)
            throw new Error(`okunamadı (sayfa ${html.length} bayt)`);
        srcCache.beo = { at: Date.now(), list };
        return list;
    }
    async function loadEczaneleri() {
        const c = srcCache.eczaneleri;
        if (c && Date.now() - c.at < SOURCE_TTL_MS)
            return c.list;
        const html = await fetchHtml(ECZANE_SOURCE_URL);
        let list = parseEczaneleriOrg(html);
        if (list.length === 0)
            list = parseEczaneFlat(html);
        if (list.length === 0)
            throw new Error(`okunamadı (sayfa ${html.length} bayt)`);
        srcCache.eczaneleri = { at: Date.now(), list };
        return list;
    }
    async function loadEczaneList() {
        const [b, e] = await Promise.allSettled([loadBeo(), loadEczaneleri()]);
        const notes = [];
        const used = [];
        const beo = b.status === 'fulfilled' ? b.value : [];
        const ecz = e.status === 'fulfilled' ? e.value : [];
        if (b.status === 'rejected')
            notes.push(`BEO: ${b.reason.message}`);
        else
            used.push('beo');
        if (e.status === 'rejected')
            notes.push(`eczaneleri.org: ${e.reason.message}`);
        else
            used.push('eczaneleri');
        if (beo.length === 0 && ecz.length === 0)
            throw new Error(notes.join(' | ') || 'kaynak yok');
        const nameKey = (p) => `${normalizeKesintiText(p.name)}|${normalizeKesintiText(p.ilce)}`;
        const shiftKey = (p) => `${nameKey(p)}|${p.dutyStart}`;
        const beoByName = new Map();
        beo.forEach((p) => beoByName.set(nameKey(p), p));
        const beoShifts = new Set(beo.map(shiftKey));
        const merged = [...beo];
        ecz.forEach((p) => {
            if (beoShifts.has(shiftKey(p)))
                return; // aynı nöbet zaten resmi kaynaktan var
            const known = beoByName.get(nameKey(p));
            // Aynı eczane resmi listede başka bir saatte varsa tam konumunu ve tarifini ödünç al
            merged.push(known
                ? { ...p, lat: known.lat, lng: known.lng, approx: known.approx, landmark: known.landmark, phones: known.phones, phone: known.phone, mapsUrl: known.mapsUrl, address: known.address }
                : p);
        });
        return { list: merged, used, notes };
    }
    app.get('/api/nobetci-eczaneler', async (req, res) => {
        try {
            const { list: all, used, notes } = await loadEczaneList();
            const now = Date.now();
            const WINDOW_MS = 12 * 60 * 60 * 1000;
            const ilceParam = typeof req.query.ilce === 'string' ? req.query.ilce : '';
            const filterIlce = (p) => !ilceParam || ilceParam === 'all' || ilceParam === 'tumu'
                ? true
                : normalizeKesintiText(p.ilce).includes(normalizeKesintiText(ilceParam));
            const fmt = (ms) => {
                const d = new Date(ms + TR_OFFSET_MS);
                const dd = String(d.getUTCDate()).padStart(2, '0');
                const mo = String(d.getUTCMonth() + 1).padStart(2, '0');
                const hh = String(d.getUTCHours()).padStart(2, '0');
                const mi = String(d.getUTCMinutes()).padStart(2, '0');
                return `${dd}.${mo} ${hh}:${mi}`;
            };
            const pharmacies = all
                .filter(filterIlce)
                .map((p) => {
                const status = p.dutyStart <= now && now < p.dutyEnd
                    ? 'nobette'
                    : p.dutyStart > now && p.dutyStart - now <= WINDOW_MS
                        ? 'yakinda'
                        : p.dutyEnd <= now
                            ? 'bitti'
                            : 'uzak';
                return {
                    id: p.id,
                    name: p.name,
                    ilce: p.ilce,
                    bolge: p.bolge,
                    address: p.address,
                    landmark: p.landmark,
                    phone: p.phone,
                    phones: p.phones,
                    mapsUrl: p.mapsUrl,
                    lat: p.lat,
                    lng: p.lng,
                    approx: p.approx,
                    source: p.source,
                    dutyStart: new Date(p.dutyStart).toISOString(),
                    dutyEnd: new Date(p.dutyEnd).toISOString(),
                    dutyLabel: `${fmt(p.dutyStart)} → ${fmt(p.dutyEnd)}`,
                    status,
                };
            })
                .filter((p) => p.status === 'nobette' || p.status === 'yakinda');
            const trNow = new Date(now + TR_OFFSET_MS);
            return res.json({
                success: true,
                source: used.includes('beo') ? 'BURSA_ECZACI_ODASI' : 'LIVE_ECZANELERI_ORG',
                sources: used,
                sourceNotes: notes,
                sourceUrl: used.includes('beo') ? BEO_URL : ECZANE_SOURCE_URL,
                pageTitle: beoPageTitle || undefined,
                date: `${String(trNow.getUTCDate()).padStart(2, '0')}.${String(trNow.getUTCMonth() + 1).padStart(2, '0')}.${trNow.getUTCFullYear()} ${String(trNow.getUTCHours()).padStart(2, '0')}:${String(trNow.getUTCMinutes()).padStart(2, '0')}`,
                count: pharmacies.filter((p) => p.status === 'nobette').length,
                pharmacies,
            });
        }
        catch (err) {
            console.error('Nöbetçi Eczane API Hatası:', err.message);
            return res.status(502).json({
                success: false,
                error: `Nöbetçi eczane listesi şu an alınamadı (${err.message}). Resmi listeyi kontrol edin.`,
            });
        }
    });
}
registerRoutes(app);
function corsHeaders(origin) {
    const h = { Vary: 'Origin' };
    if (origin && ALLOWED_ORIGINS.includes(origin)) {
        h['Access-Control-Allow-Origin'] = origin;
        h['Access-Control-Allow-Methods'] = 'GET,POST,OPTIONS';
        h['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
        h['Access-Control-Max-Age'] = '86400';
    }
    return h;
}
export default {
    // Zamanlanmış görev: iki ayrı tetikleyici (UEDAŞ / BUSKİ) ayrı çalışır, böylece her biri kendi CPU süresiyle sınırlı kalır
    async scheduled(controller, env, ctx) {
        if (!env || !env.FCM_SERVICE_ACCOUNT)
            return;
        const which = controller.cron.startsWith('7,') ? 'buski' : 'uedas';
        ctx.waitUntil(scanKesinti(env, which).then((r) => {
            if (r.hata)
                console.error('[kesinti-tara]', which, r.hata);
        }));
    },
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        const origin = request.headers.get('Origin');
        const cors = corsHeaders(origin);
        // Tarayıcıdan gelen ama izinli olmayan siteler engellenir
        if (origin && !ALLOWED_ORIGINS.includes(origin) && origin !== url.origin) {
            return new Response(JSON.stringify({ success: false, error: 'İzin verilmeyen kaynak.' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
        }
        if (request.method === 'OPTIONS')
            return new Response(null, { status: 204, headers: cors });
        if (url.pathname === '/api/push/status' || url.pathname === '/api/upload-status') {
            const isPush = url.pathname === '/api/push/status';
            const ok = isPush ? !!(env && env.FCM_SERVICE_ACCOUNT) : !!(env && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
            return new Response(JSON.stringify({
                success: ok,
                configured: ok,
                error: ok ? undefined : isPush ? 'Cloudflare\'de FCM_SERVICE_ACCOUNT secret\'ı eksik' : 'Cloudflare\'de CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET secret\'ları eksik',
            }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors } });
        }
        if (url.pathname.startsWith('/api/push/') && url.pathname !== '/api/push/status' && request.method === 'POST') {
            return handlePush(request, env, cors, url.pathname);
        }
        if (url.pathname.startsWith('/api/staff/') && request.method === 'POST') {
            const action = url.pathname.slice('/api/staff/'.length);
            return handleStaff(request, env, cors, action);
        }
        if (url.pathname === '/api/news/view' && request.method === 'POST') {
            return handleNewsView(request, env, cors);
        }
        if (url.pathname === '/api/news/views' && request.method === 'GET') {
            return handleNewsViews(request, env, cors);
        }
        if (url.pathname === '/api/live' && request.method === 'GET') {
            return handleLiveStatus(request, env, cors);
        }
        if (url.pathname === '/api/poll/vote' && request.method === 'POST') {
            return handlePollVote(request, env, cors);
        }
        if (url.pathname === '/api/account/delete' && request.method === 'POST') {
            return handleAccountDelete(request, env, cors);
        }
        if (url.pathname === '/api/upload-signature' && request.method === 'POST') {
            return handleUploadSignature(request, env, cors);
        }
        if (url.pathname === '/api/version') {
            return new Response(JSON.stringify({ ok: true, build: '2026-11-09-okunma', features: ['relatedId', 'kesinti-subTab', 'video-upload', 'haber-ihbar', 'account-delete', 'anket', 'canli-yayin', 'editor-atama', 'okunma'] }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors } });
        }
        if (url.pathname === '/test') {
            return new Response(TEST_PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
        }
        if (url.pathname === '/' || url.pathname === '/health') {
            return new Response(JSON.stringify({ ok: true, service: 'mutlular-plus-api' }), { headers: { 'Content-Type': 'application/json', ...cors } });
        }
        const route = routes.find((r) => r.method === request.method && r.re.test(url.pathname));
        if (!route) {
            return new Response(JSON.stringify({ success: false, error: 'Bulunamadı' }), { status: 404, headers: { 'Content-Type': 'application/json', ...cors } });
        }
        // GET yanıtlarını Cloudflare önbelleğinde tut
        const ttl = request.method === 'GET' ? (CACHE_TTL.find(([re]) => re.test(url.pathname)) || [null, 0])[1] : 0;
        const cache = globalThis.caches?.default;
        const cacheKey = new Request(url.origin + url.pathname + url.search, { method: 'GET' });
        if (ttl && cache) {
            const hit = await cache.match(cacheKey);
            if (hit) {
                const r = new Response(hit.body, hit);
                Object.entries(cors).forEach(([k, v]) => r.headers.set(k, v));
                return r;
            }
        }
        const m = route.re.exec(url.pathname);
        const params = {};
        route.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
        let body = {};
        if (request.method === 'POST') {
            try {
                body = await request.json();
            }
            catch {
                body = {};
            }
        }
        const req = { params, query: Object.fromEntries(url.searchParams), body };
        const res = makeRes();
        try {
            await route.h(req, res);
        }
        catch (err) {
            res.status(500).json({ success: false, error: err?.message || 'Sunucu hatası' });
        }
        if (!res.sent)
            res.status(500).json({ success: false, error: 'Boş yanıt' });
        const out = new Response(res.body, { status: res.statusCode, headers: { ...res.headers, ...cors } });
        if (ttl && cache && res.statusCode === 200) {
            const toStore = new Response(res.body, { status: 200, headers: { ...res.headers, 'Cache-Control': 'public, max-age=' + ttl } });
            ctx.waitUntil(cache.put(cacheKey, toStore));
        }
        return out;
    },
};
