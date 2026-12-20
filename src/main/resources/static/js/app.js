// ===== Theme: dark / light =====
const THEME_KEY='netsecure.theme';

function systemTheme(){
  return window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
}
function savedTheme(){
  try{const t=localStorage.getItem(THEME_KEY);return t==='dark'||t==='light'?t:null}catch{return null}
}
function applyTheme(theme){
  document.documentElement.setAttribute('data-theme',theme);
  const button=document.getElementById('themeToggle');
  if(button){
    button.textContent=theme==='dark'?'\u2600 Light':'\u263E Dark';
    button.setAttribute('aria-label','Switch to '+(theme==='dark'?'light':'dark')+' theme');
  }
}
function toggleTheme(){
  const next=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';
  try{localStorage.setItem(THEME_KEY,next)}catch{}
  applyTheme(next);
}

(function injectThemeStyles(){
  const dark=[
    ['.breadcrumb strong','color:#e8ecf7'],
    ['.breadcrumb','color:#97a3bd'],
    ['.breadcrumb span','color:#4a5572'],
    ['.status-pill','color:#97a3bd'],
    ['.user-chip','background:#121a33;color:#c9d2e8;border-color:var(--line)'],
    ['.secondary-button','background:#121a33;color:#c9d2e8;border-color:var(--line)'],
    ['.secondary-button:hover','border-color:#5b4bb5;color:#b9afff'],
    ['.stat-top','color:#97a3bd'],
    ['.stat-card>small','color:#7f8aa6'],
    ['.purple','background:#2a2459;color:#b9afff'],
    ['.green','background:#12332b;color:#3ed8a4'],
    ['.blue','background:#16294a;color:#7fb0ff'],
    ['.orange','background:#40301f;color:#f0b06b'],
    ['.empty-state','color:#7f8aa6'],
    ['.empty-state strong','color:#c9d2e8'],
    ['.empty-icon','background:#2a2459;color:#b9afff'],
    ['.quick-action','border-top-color:#232c47'],
    ['.quick-action small','color:#7f8aa6'],
    ['.quick-action b','color:#5d6988'],
    ['.tag','background:#2a2459;color:#b9afff'],
    ['label','color:#b8c2da'],
    ['input,select,textarea','background:#0b1020;border-color:#2a3453;color:#e8ecf7'],
    ['input::placeholder','color:#6b7794'],
    ['.field-hint','color:#7f8aa6'],
    ['.scan-info','background:#1a1840;border-color:#2c2763;color:#b9afff'],
    ['.scan-info strong','color:#d5ceff'],
    ['.scan-info p','color:#97a3bd'],
    ['.side-illustration','background:linear-gradient(135deg,#2a2459,#1b2a55);color:#b9afff'],
    ['.steps li','color:#97a3bd'],
    ['.steps li span','background:#2a2459;color:#b9afff'],
    ['.result-status','background:#12332b;color:#3ed8a4'],
    ['.result-stat','background:#0b1020'],
    ['.result-stat small','color:#7f8aa6'],
    ['.scan-output','background:#060a14;border:1px solid #232c47'],
    ['.download-intro','background:linear-gradient(105deg,#1b1a40,#151f3d)'],
    ['.download-symbol','background:#121a33;color:#b9afff;box-shadow:none'],
    ['.download-intro p','color:#97a3bd'],
    ['.report-row','border-top-color:#232c47'],
    ['.report-file','background:#3b1f26;color:#ff8d84'],
    ['.report-details small','color:#7f8aa6'],
    ['.footer','color:#6b7794'],
    ['.mobile-menu','color:#c9d2e8'],
    ['.avatar','background:#2a2459;color:#b9afff']
  ];
  const rules=dark.map(([selectors,body])=>
    selectors.split(',').map(s=>'html[data-theme="dark"] '+s.trim()).join(',')+'{'+body+'}'
  ).join('\n');
  const style=document.createElement('style');
  // Screen only, so printed reports stay light
  style.textContent='@media screen{\nhtml[data-theme="dark"]{--bg:#0b1020;--panel:#121a33;--ink:#e8ecf7;--muted:#97a3bd;--line:#232c47;--nav:#070b17;--shadow:0 8px 28px rgba(0,0,0,.35);color-scheme:dark}\n'+rules+'\n}';
  document.head.appendChild(style);
  applyTheme(savedTheme()||systemTheme());
})();

function initTheme(){
  const button=document.createElement('button');
  button.type='button';
  button.id='themeToggle';
  button.className='user-chip';
  button.addEventListener('click',toggleTheme);
  const actions=document.querySelector('.topbar-actions');
  if(actions)actions.insertBefore(button,$('signInButton'));
  applyTheme(document.documentElement.getAttribute('data-theme')||'light');
}

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'netsecure.scanHistory.v2';
const USER_KEY = 'netsecure.user.v1';
const API_BASE = '';
const API_URL = API_BASE + '/api/scans';
let historyItems = loadHistory();
let latestScan = historyItems[0] || null;

function historyKey(){const u=getUser();return STORAGE_KEY+'.'+(u&&u.email?u.email.toLowerCase():'guest')}
function loadHistory(){ try{return JSON.parse(localStorage.getItem(historyKey()) || '[]')}catch{return []} }
function saveHistory(){ try{localStorage.setItem(historyKey(), JSON.stringify(historyItems.slice(0,30)))}catch{showToast('Could not save scan history in this browser.')} }
function showToast(message){const el=$('toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600)}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function parseOpenPorts(output){const matches=[...String(output||'').matchAll(/^\s*(\d+)\/tcp\s+open\b/gm)];return matches.map(m=>m[1])}
function navigate(){const page=(location.hash||'#overview').slice(1);const allowed=['overview','new-scan','history','downloads'];const current=allowed.includes(page)?page:'overview';document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+current));document.querySelectorAll('.nav-link').forEach(a=>a.classList.toggle('active',a.dataset.page===current));$('breadcrumbCurrent').textContent=({overview:'Overview','new-scan':'New scan',history:'Scan history',downloads:'Downloads'})[current];$('sidebar').classList.remove('open');if(current==='overview')renderOverview();if(current==='history')renderHistory();if(current==='downloads')renderDownloads()}
function scanRecord(target,status,output,duration){return{id:Date.now()+Math.random(),target,status,output,duration,createdAt:new Date().toISOString()}}
function renderOverview(){const completed=historyItems.filter(x=>x.status==='COMPLETED');$('statScans').textContent=historyItems.length;$('statCompleted').textContent=completed.length;$('statPorts').textContent=latestScan?parseOpenPorts(latestScan.output).length:'\u2014';$('statDuration').textContent=latestScan?latestScan.duration:'\u2014';const host=$('recentScans');if(!historyItems.length){host.className='empty-state';host.innerHTML='<span class="empty-icon">\u2315</span><strong>No scans yet</strong><p>Your completed scans will appear here.</p><a href="#new-scan" class="text-link">Start your first scan \u2192</a>';return}host.className='';host.innerHTML=historyItems.slice(0,4).map(x=>`<div class="report-row"><div class="report-file">N</div><div class="report-details"><strong>${escapeHtml(x.target)}</strong><small>${new Date(x.createdAt).toLocaleString()} \u00B7 ${escapeHtml(x.status)}</small></div><button class="secondary-button" data-open="${x.id}">View</button></div>`).join('');host.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>showSavedResult(b.dataset.open)))}
function renderHistory(){const host=$('historyList');if(!historyItems.length){host.className='empty-state';host.innerHTML='<span class="empty-icon">\u25F7</span><strong>No scan history</strong><p>Run a scan to see it listed here.</p>';return}host.className='';host.innerHTML=historyItems.map(x=>`<div class="report-row"><div class="report-file">N</div><div class="report-details"><strong>${escapeHtml(x.target)}</strong><small>${new Date(x.createdAt).toLocaleString()} \u00B7 ${escapeHtml(x.status)} \u00B7 ${x.duration} ms</small></div><div class="report-buttons"><button class="secondary-button" data-open="${x.id}">View</button><button class="secondary-button" data-txt="${x.id}">TXT</button><button class="secondary-button" data-pdf="${x.id}">PDF</button><button class="secondary-button" data-del="${x.id}" style="color:#ff8a98">Delete</button></div></div>`).join('');host.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>{location.hash='new-scan';showSavedResult(b.dataset.open)}));host.querySelectorAll('[data-txt]').forEach(b=>b.addEventListener('click',()=>downloadTxt(findScan(b.dataset.txt))));host.querySelectorAll('[data-pdf]').forEach(b=>b.addEventListener('click',()=>printReport(findScan(b.dataset.pdf))));bindDelete(host)}
function renderDownloads(){const host=$('downloadList');if(!historyItems.length){host.className='empty-state';host.innerHTML='<span class="empty-icon">\u21E9</span><strong>No reports available</strong><p>Complete a scan first. Its report will appear here.</p><a href="#new-scan" class="text-link">Start a scan \u2192</a>';return}host.className='';host.innerHTML=historyItems.map(x=>`<div class="report-row"><div class="report-file">PDF</div><div class="report-details"><strong>NetSecure report \u2014 ${escapeHtml(x.target)}</strong><small>${new Date(x.createdAt).toLocaleString()} \u00B7 ${x.duration} ms \u00B7 ${escapeHtml(x.status)}</small></div><div class="report-buttons"><button class="secondary-button" data-txt="${x.id}">\u21E9 TXT</button><button class="secondary-button" data-pdf="${x.id}">\u21E9 PDF</button><button class="secondary-button" data-del="${x.id}" style="color:#ff8a98">Delete</button></div></div>`).join('');host.querySelectorAll('[data-txt]').forEach(b=>b.addEventListener('click',()=>downloadTxt(findScan(b.dataset.txt))));host.querySelectorAll('[data-pdf]').forEach(b=>b.addEventListener('click',()=>printReport(findScan(b.dataset.pdf))));bindDelete(host)}
function findScan(id){return historyItems.find(x=>String(x.id)===String(id))}
function bindDelete(host){host.querySelectorAll('[data-del]').forEach(b=>b.addEventListener('click',()=>deleteScan(b.dataset.del)))}
function deleteScan(id){
  const item=findScan(id);
  if(!item)return;
  if(!confirm('Delete the scan of '+item.target+'?'))return;
  historyItems=historyItems.filter(x=>String(x.id)!==String(id));
  if(latestScan&&String(latestScan.id)===String(id)){latestScan=historyItems[0]||null;$('latestResultPanel').classList.add('hidden')}
  saveHistory();
  navigate();
  showToast('Scan deleted');
}
function showSavedResult(id){const item=findScan(id);if(!item)return;latestScan=item;displayResult(item);document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='page-new-scan'))}
function displayResult(item){$('latestResultPanel').classList.remove('hidden');$('resultMeta').textContent=`${item.target} \u00B7 ${new Date(item.createdAt).toLocaleString()} \u00B7 ${item.duration} ms`;$('resultStatus').textContent=item.status;$('resultStats').innerHTML=`<div class="result-stat"><small>Target</small><strong>${escapeHtml(item.target)}</strong></div><div class="result-stat"><small>Open TCP ports</small><strong>${parseOpenPorts(item.output).length}</strong></div><div class="result-stat"><small>Duration</small><strong>${item.duration} ms</strong></div>`;$('scanOutput').textContent=item.output||'No output returned.'}
function downloadTxt(item){if(!item)return;const content=`NETSECURE SCAN REPORT\nTarget: ${item.target}\nStatus: ${item.status}\nDate: ${new Date(item.createdAt).toLocaleString()}\nDuration: ${item.duration} ms\n\nNMAP OUTPUT\n${item.output}`;downloadBlob(content,`netsecure-${safeName(item.target)}.txt`,'text/plain');showToast('TXT report downloaded')}
function printReport(item){if(!item)return;latestScan=item;displayResult(item);document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='page-new-scan'));setTimeout(()=>window.print(),100)}
function downloadBlob(content,name,type){const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url)}
function safeName(s){return String(s).replace(/[^a-z0-9.-]+/gi,'_').slice(0,60)||'scan'}

async function runScan(event){
  event.preventDefault();
  const target=$('targetInput').value.trim();
  const error=$('scanError');
  error.textContent='';
  if(!target){error.textContent='Please enter a target.';return}

  const scanType=$('scanType').value;
  const ports=$('portsInput').value.trim();
  if(scanType==='ports'&&!ports){error.textContent='Please enter the ports to scan.';return}

  const button=$('startScanButton');
  button.disabled=true;
  button.textContent='Running Nmap\u2026';

  try{
    const response=await fetch(API_URL,{
      method:'POST',
      credentials:'include',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({target,scanType,ports})
    });
    if(response.status===401){signOut();setAuthError('Your session expired. Please sign in again.');return}
    const raw=await response.text();
    let data;
    try{data=JSON.parse(raw)}catch{data={message:raw}}
    if(!response.ok)throw new Error(data.message||data.error||raw||`Request failed (${response.status})`);

    const item=scanRecord(data.target||target,data.status||'COMPLETED',data.output||'',Number(data.durationMs||0));
    historyItems.unshift(item);
    historyItems=historyItems.slice(0,30);
    latestScan=item;
    saveHistory();
    displayResult(item);
    showToast('Scan completed. Report is ready.');
  }catch(e){
    error.textContent=e.message||'Could not reach the NetSecure API.';
  }finally{
    button.disabled=false;
    button.innerHTML='<span>\u2315</span> Start Nmap scan';
  }
}

// Scan options, added under the target box
const scanOptions=document.createElement('div');
scanOptions.style.cssText='width:100%;flex-basis:100%;grid-column:1/-1;margin-top:12px';
scanOptions.innerHTML=`<label for="scanType">Scan type</label>
<select id="scanType" style="display:block;width:100%;padding:10px;margin-top:6px">
<option value="default">Basic scan (top 20 ports)</option>
<option value="quick">Quick scan (top 100 ports)</option>
<option value="service">Service and version detection</option>
<option value="ports">Specific ports</option>
<option value="allports">All TCP ports</option>
<option value="ping">Host up check</option>
<option value="scripts">Default scripts</option>
<option disabled>OS detection (not set up yet)</option>
<option disabled>SYN scan (not set up yet)</option>
<option disabled>UDP scan (not set up yet)</option>
<option disabled>Aggressive scan (not set up yet)</option>
</select>
<input id="portsInput" type="text" placeholder="Example: 22,80,443 or 1-1000" style="display:none;width:100%;padding:10px;margin-top:8px">`;
$('scanForm').appendChild(scanOptions);
$('scanType').addEventListener('change',()=>{$('portsInput').style.display=$('scanType').value==='ports'?'block':'none'});

$('scanForm').addEventListener('submit',runScan);
$('downloadTxt').addEventListener('click',()=>downloadTxt(latestScan));
$('downloadPdf').addEventListener('click',()=>printReport(latestScan));
$('mobileMenu').addEventListener('click',()=>$('sidebar').classList.toggle('open'));
$('signInButton').addEventListener('click',()=>{if(getUser())signOut()});
$('profileButton').addEventListener('click',()=>{const u=getUser();showToast(u?'Signed in as '+u.email:'You are not signed in.')});
window.addEventListener('hashchange',navigate);
window.addEventListener('afterprint',()=>{if(location.hash==='#downloads')renderDownloads()});
navigate();

// ===== Continue with Google: sign in / create account =====
const AUTH_API=API_BASE+'/api/auth';
const GOOGLE_CLIENT_ID='1009362227852-qm0dpngskeqmjm9iroo8cc49cepmo0n9.apps.googleusercontent.com';

function getUser(){try{return JSON.parse(sessionStorage.getItem(USER_KEY)||'null')}catch{return null}}

function injectAuthStyles(){
  const style=document.createElement('style');
  style.textContent=`
#authScreen{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto;background:#0b1020;color:#e8ecf7;font-family:inherit}
#authScreen[hidden],#authScreen [hidden]{display:none!important}
#authScreen .auth-bg{position:absolute;inset:0;overflow:hidden;pointer-events:none}
#authScreen .auth-grid{position:absolute;inset:0;background-image:linear-gradient(rgba(124,92,255,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(124,92,255,.09) 1px,transparent 1px);background-size:48px 48px;animation:authGrid 16s linear infinite;-webkit-mask-image:radial-gradient(circle at 50% 45%,#000 0%,transparent 70%);mask-image:radial-gradient(circle at 50% 45%,#000 0%,transparent 70%)}
@keyframes authGrid{to{background-position:48px 48px,48px 48px}}
#authScreen .blob{position:absolute;border-radius:50%;filter:blur(80px);opacity:.5;animation:authDrift 18s ease-in-out infinite alternate}
#authScreen .b1{width:380px;height:380px;background:#7c5cff;top:-90px;left:-70px}
#authScreen .b2{width:340px;height:340px;background:#2f7bff;bottom:-100px;right:-50px;animation-delay:-6s}
#authScreen .b3{width:260px;height:260px;background:#19d3a2;top:48%;left:58%;opacity:.25;animation-delay:-11s}
@keyframes authDrift{to{transform:translate(60px,40px) scale(1.15)}}
#authScreen .ring{position:absolute;left:50%;top:50%;border:1px solid rgba(124,92,255,.28);border-radius:50%;animation:authSpin 40s linear infinite}
#authScreen .ring::after{content:"";position:absolute;top:-4px;left:50%;width:8px;height:8px;border-radius:50%;background:#7c5cff;box-shadow:0 0 14px #7c5cff}
#authScreen .r1{width:520px;height:520px;margin:-260px 0 0 -260px}
#authScreen .r2{width:760px;height:760px;margin:-380px 0 0 -380px;animation-duration:62s;animation-direction:reverse;border-color:rgba(47,123,255,.22)}
#authScreen .r2::after{background:#2f7bff;box-shadow:0 0 14px #2f7bff}
#authScreen .r3{width:1000px;height:1000px;margin:-500px 0 0 -500px;animation-duration:90s;border-color:rgba(25,211,162,.16)}
#authScreen .r3::after{background:#19d3a2;box-shadow:0 0 14px #19d3a2}
@keyframes authSpin{to{transform:rotate(360deg)}}
#authScreen .dot{position:absolute;bottom:-10px;width:4px;height:4px;border-radius:50%;background:rgba(255,255,255,.6);animation:authRise 12s linear infinite}
#authScreen .d1{left:10%;animation-delay:0s}#authScreen .d2{left:24%;animation-delay:-4s;animation-duration:15s}#authScreen .d3{left:38%;animation-delay:-8s}
#authScreen .d4{left:62%;animation-delay:-2s;animation-duration:14s}#authScreen .d5{left:78%;animation-delay:-6s}#authScreen .d6{left:90%;animation-delay:-10s;animation-duration:16s}
@keyframes authRise{from{transform:translateY(0);opacity:0}15%{opacity:1}to{transform:translateY(-105vh);opacity:0}}
#authScreen .auth-card{position:relative;width:min(440px,100%);padding:36px 32px 26px;text-align:center;border-radius:22px;background:rgba(18,26,51,.78);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.1);box-shadow:0 24px 70px rgba(0,0,0,.5);animation:authCardIn .7s cubic-bezier(.2,.8,.2,1) both}
@keyframes authCardIn{from{opacity:0;transform:translateY(26px) scale(.97)}to{opacity:1;transform:none}}
#authScreen .auth-shield{position:relative;width:68px;height:68px;margin:0 auto 14px;border-radius:20px;background:linear-gradient(135deg,#7c5cff,#2f7bff);display:grid;place-items:center;font-size:30px;color:#fff;box-shadow:0 10px 30px rgba(124,92,255,.5);animation:authFloat 4s ease-in-out infinite}
#authScreen .auth-shield::after{content:"";position:absolute;inset:0;border-radius:inherit;border:2px solid #7c5cff;animation:authPulse 2.4s ease-out infinite}
@keyframes authFloat{50%{transform:translateY(-6px)}}
@keyframes authPulse{from{transform:scale(1);opacity:.7}to{transform:scale(1.6);opacity:0}}
#authScreen .auth-brand{font-size:20px;font-weight:700;margin-bottom:20px}
#authScreen .auth-brand b{color:#9b82ff;font-weight:700}
#authScreen .auth-switch{position:relative;display:grid;grid-template-columns:1fr 1fr;padding:4px;margin-bottom:22px;border-radius:12px;background:rgba(11,16,32,.85)}
#authScreen .auth-pill{position:absolute;top:4px;bottom:4px;left:4px;width:calc(50% - 4px);border-radius:9px;background:linear-gradient(135deg,#7c5cff,#5b7bff);transition:transform .35s cubic-bezier(.4,.2,.2,1)}
#authScreen .auth-switch.register .auth-pill{transform:translateX(100%)}
#authScreen .auth-switch button{position:relative;z-index:1;border:0;background:transparent;color:#aab3cf;padding:10px;font:inherit;font-weight:600;cursor:pointer;transition:color .25s}
#authScreen .auth-switch button.active{color:#fff}
#authScreen .auth-view{animation:authFade .45s ease both}
@keyframes authFade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
#authScreen h1{margin:0 0 8px;font-size:26px;line-height:1.2;color:#fff}
#authScreen .auth-view p{margin:0 0 16px;font-size:14px;line-height:1.55;color:#aab3cf}
#authScreen .auth-points{list-style:none;margin:0 auto 18px;padding:0;max-width:300px;text-align:left;font-size:14px;color:#cdd4ea}
#authScreen .auth-points li{padding:4px 0 4px 26px;position:relative}
#authScreen .auth-points li::before{content:"\\2713";position:absolute;left:0;color:#19d3a2;font-weight:700}
#authScreen .google-slot{display:flex;justify-content:center;min-height:44px;margin:6px 0 10px}
#authScreen .google-slot:empty::before{content:"";width:320px;max-width:100%;height:44px;border-radius:22px;background:linear-gradient(90deg,rgba(255,255,255,.06),rgba(255,255,255,.16),rgba(255,255,255,.06));background-size:200% 100%;animation:authShimmer 1.4s linear infinite}
@keyframes authShimmer{to{background-position:-200% 0}}
#authScreen .auth-busy{display:flex;align-items:center;justify-content:center;gap:10px;margin:14px 0;font-size:14px;color:#aab3cf}
#authScreen .spinner{width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.2);border-top-color:#7c5cff;animation:authSpinFast .8s linear infinite}
@keyframes authSpinFast{to{transform:rotate(360deg)}}
#authScreen #authError{min-height:20px;margin-top:4px;font-size:13px;color:#ff8a98}
#authScreen .auth-switch-text{margin:14px 0 4px;font-size:14px;color:#aab3cf}
#authScreen .link-btn{padding:0;border:0;background:none;color:#9b82ff;font:inherit;font-weight:600;cursor:pointer}
#authScreen .link-btn:hover{text-decoration:underline}
#authScreen .auth-note{margin:14px 0 0;font-size:12px;color:#7f89a8}
@media (max-width:480px){#authScreen .auth-card{padding:28px 20px 22px}#authScreen .ring{display:none}}
@media (prefers-reduced-motion:reduce){#authScreen *,#authScreen *::before,#authScreen *::after{animation:none!important;transition:none!important}}
`;
  document.head.appendChild(style);
}

function setAuthError(message){$('authError').textContent=message||''}
function friendlyError(e){
  const m=(e&&e.message)||'';
  if(m==='Failed to fetch'||m.includes('NetworkError'))return 'Could not reach the NetSecure API. Make sure the SSH tunnel and the AWS app are running.';
  return m||'Something went wrong. Please try again.';
}
async function postAuth(path,body){
  const response=await fetch(AUTH_API+path,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const raw=await response.text();
  let data;
  try{data=JSON.parse(raw)}catch{data={message:raw}}
  if(!response.ok)throw new Error(data.message||data.error||raw||`Request failed (${response.status})`);
  return data;
}

function setAuthMode(mode){
  const register=mode==='register';
  $('authSwitch').classList.toggle('register',register);
  $('tabLogin').classList.toggle('active',!register);
  $('tabRegister').classList.toggle('active',register);
  $('viewLogin').hidden=register;
  $('viewRegister').hidden=!register;
  $('authSwitchText').innerHTML=register
    ?'Already have an account? <button type="button" class="link-btn">Sign in</button>'
    :'New to NetSecure? <button type="button" class="link-btn">Create an account</button>';
  setAuthError('');
}

function buildAuthScreen(){
  const screen=document.createElement('div');
  screen.id='authScreen';
  screen.hidden=true;
  screen.innerHTML=`<div class="auth-bg" aria-hidden="true">
<div class="auth-grid"></div>
<span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span>
<div class="ring r1"></div><div class="ring r2"></div><div class="ring r3"></div>
<span class="dot d1"></span><span class="dot d2"></span><span class="dot d3"></span><span class="dot d4"></span><span class="dot d5"></span><span class="dot d6"></span>
</div>
<div class="auth-card">
<div class="auth-shield">\u2713</div>
<div class="auth-brand">Net<b>Secure</b></div>
<div class="auth-switch" id="authSwitch"><span class="auth-pill"></span>
<button type="button" id="tabLogin" class="active">Sign in</button>
<button type="button" id="tabRegister">Create account</button></div>
<div class="auth-view" id="viewLogin"><h1>Welcome back</h1><p>Sign in with your Google account to open your security workspace.</p></div>
<div class="auth-view" id="viewRegister" hidden><h1>Create your workspace</h1><p>Join NetSecure with your Google account. There is no password to remember.</p>
<ul class="auth-points"><li>Run Nmap scans on authorized targets</li><li>Review your scan history and results</li><li>Export TXT and PDF reports</li></ul></div>
<div id="googleSlot" class="google-slot"></div>
<div class="auth-busy" id="authBusy" hidden><span class="spinner"></span><span>Signing you in\u2026</span></div>
<div id="authError" role="alert"></div>
<p class="auth-switch-text" id="authSwitchText"></p>
<p class="auth-note">For authorized security testing only. NetSecure receives only your name and email from Google.</p>
</div>`;
  document.body.appendChild(screen);

  $('tabLogin').addEventListener('click',()=>setAuthMode('login'));
  $('tabRegister').addEventListener('click',()=>setAuthMode('register'));
  $('authSwitchText').addEventListener('click',(event)=>{
    if(event.target.closest('.link-btn'))setAuthMode($('authSwitch').classList.contains('register')?'login':'register');
  });
  setAuthMode('login');
}

async function onGoogleCredential(response){
  setAuthError('');
  $('googleSlot').hidden=true;
  $('authBusy').hidden=false;
  try{
    signIn(await postAuth('/google',{credential:response.credential}));
  }catch(e){
    setAuthError(friendlyError(e));
  }finally{
    $('authBusy').hidden=true;
    $('googleSlot').hidden=false;
  }
}

function initGoogleButton(){
  if(!window.google||!google.accounts||!google.accounts.id){setAuthError('Google sign-in is not available right now.');return}
  google.accounts.id.initialize({client_id:GOOGLE_CLIENT_ID,callback:onGoogleCredential});
  const width=Math.max(200,Math.min(320,Math.floor($('googleSlot').clientWidth)||320));
  google.accounts.id.renderButton($('googleSlot'),{theme:'filled_black',size:'large',shape:'pill',text:'continue_with',width});
}

function loadGoogleScript(){
  const script=document.createElement('script');
  script.src='https://accounts.google.com/gsi/client';
  script.async=true;
  script.defer=true;
  script.onload=initGoogleButton;
  script.onerror=()=>setAuthError('Could not load Google sign-in. Check your internet connection.');
  document.head.appendChild(script);
}

function updateUserUi(user){
  const strong=document.querySelector('#profileButton strong');
  const small=document.querySelector('#profileButton small');
  const avatar=document.querySelector('#profileButton .avatar');
  if(user){
    const name=user.username||user.email;
    const initial=name.charAt(0).toUpperCase();
    strong.textContent=name;
    small.textContent=user.email;
    avatar.textContent=initial;
    $('signInButton').innerHTML=`<span class="avatar small">${escapeHtml(initial)}</span> Sign out`;
  }else{
    strong.textContent='Guest workspace';
    small.textContent='Not signed in';
    avatar.textContent='G';
    $('signInButton').innerHTML='<span class="avatar small">G</span> Sign in';
  }
}

function signIn(user,silent){
  sessionStorage.setItem(USER_KEY,JSON.stringify({id:user.id,username:user.username,email:user.email,role:user.role}));
  historyItems=loadHistory();
  latestScan=historyItems[0]||null;
  $('latestResultPanel').classList.add('hidden');
  $('authScreen').hidden=true;
  updateUserUi(user);
  navigate();
  if(!silent)showToast('Signed in as '+(user.username||user.email));
}

function signOut(){
  fetch(AUTH_API+'/logout',{method:'POST',credentials:'include'}).catch(()=>{});
  sessionStorage.removeItem(USER_KEY);
  historyItems=[];
  latestScan=null;
  $('latestResultPanel').classList.add('hidden');
  if(window.google&&google.accounts&&google.accounts.id)google.accounts.id.disableAutoSelect();
  setAuthMode('login');
  updateUserUi(null);
  $('authScreen').hidden=false;
  navigate();
}

// The server decides who is signed in. The page stays locked until it confirms.
async function checkSession(){
  try{
    const response=await fetch(AUTH_API+'/me',{credentials:'include'});
    if(response.ok){signIn(await response.json(),true);return}
    sessionStorage.removeItem(USER_KEY);
    historyItems=[];
    latestScan=null;
    updateUserUi(null);
  }catch(e){
    setAuthError(friendlyError(e));
  }
}

function initAuth(){
  injectAuthStyles();
  buildAuthScreen();
  updateUserUi(null);
  $('authScreen').hidden=false;
  loadGoogleScript();
  checkSession();
}
initTheme();
initAuth();
