const clockEl = document.getElementById('clock');
const alarmTimeInput = document.getElementById('alarm-time');
const setBtn = document.getElementById('set-btn');
const alarmsList = document.getElementById('alarms-list');

let alarms = JSON.parse(localStorage.getItem('alarms') || '[]');
let audioCtx = null;
let ringingNodes = {};

function getAudioContext() {
  if (!audioCtx) audioCtx = new AudioContext();
  return audioCtx;
}

function playBeep(id) {
  if (ringingNodes[id]) return;
  const ctx = getAudioContext();
  const nodes = [];

  function beepOnce() {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.4);
    nodes.push(osc);
  }

  beepOnce();
  const interval = setInterval(beepOnce, 800);
  ringingNodes[id] = interval;
}

function stopBeep(id) {
  if (ringingNodes[id]) {
    clearInterval(ringingNodes[id]);
    delete ringingNodes[id];
  }
}

function saveAlarms() {
  localStorage.setItem('alarms', JSON.stringify(alarms));
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function updateClock() {
  const now = new Date();
  clockEl.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function checkAlarms() {
  const now = new Date();
  const hms = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

  alarms.forEach(alarm => {
    if (alarm.enabled && alarm.time + ':00' === hms && !alarm.ringing) {
      alarm.ringing = true;
      saveAlarms();
      renderAlarms();
      playBeep(alarm.id);
    }
  });
}

function renderAlarms() {
  alarmsList.innerHTML = '';
  alarms.forEach(alarm => {
    const item = document.createElement('div');
    item.className = 'alarm-item' + (alarm.enabled ? ' active' : '') + (alarm.ringing ? ' ringing' : '');

    item.innerHTML = `
      <span class="alarm-time-label">${alarm.time}</span>
      <div class="alarm-controls">
        <label class="toggle">
          <input type="checkbox" ${alarm.enabled ? 'checked' : ''} data-id="${alarm.id}">
          <span class="slider"></span>
        </label>
        <button class="delete-btn" data-id="${alarm.id}" title="削除">✕</button>
      </div>
    `;

    if (alarm.ringing) {
      const dismissBtn = document.createElement('button');
      dismissBtn.className = 'dismiss-btn';
      dismissBtn.textContent = 'アラームを止める';
      dismissBtn.addEventListener('click', () => {
        alarm.ringing = false;
        stopBeep(alarm.id);
        saveAlarms();
        renderAlarms();
      });
      item.appendChild(dismissBtn);
    }

    item.querySelector('.toggle input').addEventListener('change', e => {
      alarm.enabled = e.target.checked;
      alarm.ringing = false;
      stopBeep(alarm.id);
      saveAlarms();
      renderAlarms();
    });

    item.querySelector('.delete-btn').addEventListener('click', () => {
      stopBeep(alarm.id);
      alarms = alarms.filter(a => a.id !== alarm.id);
      saveAlarms();
      renderAlarms();
    });

    alarmsList.appendChild(item);
  });
}

setBtn.addEventListener('click', () => {
  const time = alarmTimeInput.value;
  if (!time) return;

  const alarm = { id: Date.now(), time, enabled: true, ringing: false };
  alarms.push(alarm);
  saveAlarms();
  renderAlarms();
  alarmTimeInput.value = '';
});

updateClock();
renderAlarms();
setInterval(() => { updateClock(); checkAlarms(); }, 1000);
