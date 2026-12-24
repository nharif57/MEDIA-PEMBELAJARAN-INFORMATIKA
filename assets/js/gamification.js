import {setServerGamificationProfile} from './util.js';
// KELAS PAK ARIF - Gamification UI (server-authoritative)
const API = '/api/student-gamification';
const LEVELS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
let lastProfile = null;
let requestInFlight = null;

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function levelProgress(xp, level) {
  const currentFloor = LEVELS[Math.max(0, Math.min(9, level - 1))] ?? 0;
  const nextFloor = LEVELS[level] ?? currentFloor;
  if (level >= 10) return { percent: 100, remaining: 0, next: null };
  const span = Math.max(1, nextFloor - currentFloor);
  return {
    percent: Math.max(0, Math.min(100, Math.round((xp - currentFloor) / span * 100))),
    remaining: Math.max(0, nextFloor - xp),
    next: nextFloor
  };
}

function paintChip(profile) {
  const chip = document.querySelector('#xpChip');
  if (!chip || !profile) return;
  chip.textContent = `Lv ${Number(profile.level) || 1} · ${Number(profile.xp_total) || 0} XP`;
  chip.title = 'XP dan level resmi dari server';
  chip.dataset.source = 'server';
}

function paintCard(data) {
  const host = document.querySelector('#gamificationSummary');
  if (!host) return;
  const profile = data.profile || { xp_total: 0, level: 1 };
  const xp = Math.max(0, Number(profile.xp_total) || 0);
  const level = Math.max(1, Number(profile.level) || 1);
  const progress = levelProgress(xp, level);
  const badges = Array.isArray(data.badges) ? data.badges : [];
  const rewards = Array.isArray(data.recent_rewards) ? data.recent_rewards : [];
  host.innerHTML = `
    <section class="card kpa-gamification-card" aria-labelledby="kpa-gamification-title">
      <div class="kpa-gamification-head">
        <div><p class="mut" style="margin:0">PERJALANAN PENCAPAIAN</p><h2 id="kpa-gamification-title" style="margin:.2rem 0">Level ${level} · ${xp} XP</h2></div>
        <span class="kpa-level-mark" aria-hidden="true">★</span>
      </div>
      <div class="kpa-xp-track" role="progressbar" aria-label="Progres menuju level berikutnya" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress.percent}"><i style="width:${progress.percent}%"></i></div>
      <p class="mut kpa-xp-caption">${progress.next === null ? 'Level maksimum tercapai. Terus kembangkan kompetensimu!' : `${progress.remaining} XP lagi menuju Level ${level + 1}.`}</p>
      <div class="kpa-gamification-section"><h3>Lencana yang diperoleh</h3>
        ${badges.length ? `<div class="kpa-badge-list">${badges.map(b => `<span class="kpa-badge" title="${esc(b.description || '')}">🏅 ${esc(b.badge_name || b.badge_code || 'Lencana')}</span>`).join('')}</div>` : '<p class="mut">Belum ada lencana. Selesaikan asesmen untuk membuka pencapaian pertamamu.</p>'}
      </div>
      <div class="kpa-gamification-section"><h3>Penghargaan terbaru</h3>
        ${rewards.length ? `<ul class="kpa-reward-list">${rewards.slice(0,4).map(r => `<li><span>${esc(String(r.chapter_id || '').toUpperCase())} · ${esc(r.assessment_type || 'Asesmen')}</span><strong>+${Number(r.xp_awarded) || 0} XP</strong></li>`).join('')}</ul>` : '<p class="mut">Riwayat penghargaan akan muncul setelah asesmen tervalidasi.</p>'}
      </div>
      <p class="kpa-server-note">Data XP dan lencana dimuat dari server, bukan dari penyimpanan perangkat.</p>
    </section>`;
}

export async function refreshGamification() {
  const host = document.querySelector('#gamificationSummary');
  if (!document.querySelector('#xpChip') && !host) return null;
  if (requestInFlight) return requestInFlight;
  requestInFlight = (async () => {
    try {
      const response = await fetch(API, { method: 'GET', credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
      lastProfile = data.profile || { xp_total: 0, level: 1 };
      setServerGamificationProfile(lastProfile);
      paintChip(lastProfile);
      paintCard(data);
      document.documentElement.dataset.gamificationSync = 'ok';
      return data;
    } catch (error) {
      document.documentElement.dataset.gamificationSync = 'error';
      if (host) host.innerHTML = '<section class="card"><h2>Perjalanan pencapaian</h2><p class="mut">Data penghargaan belum dapat dimuat. Progres belajar tetap aman. Coba muat ulang halaman.</p></section>';
      console.warn('[Gamification]', error.message);
      return null;
    } finally {
      requestInFlight = null;
    }
  })();
  return requestInFlight;
}

export const getGamificationProfile = () => lastProfile;
