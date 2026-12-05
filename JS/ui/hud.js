import { GAME_CONFIG } from '../config.js';

class HealthBar {
    #div;

    constructor(div) {
        this.#div = div;
        this.setAmount(100);
    }

    setAmount(value, maxValue = 100) {
        const percent = maxValue > 0 ? (value / maxValue) * 100 : 0;
        const clamped = Math.max(0, Math.min(100, percent));
        this.#div.style.width = `${clamped}%`;
        const red = Math.round(255 - clamped * 2.55);
        const green = Math.round(clamped * 2.55);
        this.#div.style.backgroundColor = `rgb(${red}, ${green}, 0)`;
    }
}

function renderCoordinateAxes(step = 50) {
    const axisX = document.getElementById('arena-axis-x');
    const axisY = document.getElementById('arena-axis-y');
    if (!axisX || !axisY) return;

    axisX.innerHTML = '';
    axisY.innerHTML = '';

    for (let x = 0; x <= GAME_CONFIG.ARENA_WIDTH; x += step) {
        const tick = document.createElement('span');
        tick.className = 'arena-tick-x';
        tick.style.left = `${x}px`;
        tick.textContent = String(x);
        axisX.appendChild(tick);
    }

    for (let y = 0; y <= GAME_CONFIG.ARENA_HEIGHT; y += step) {
        const tick = document.createElement('span');
        tick.className = 'arena-tick-y';
        tick.style.top = `${GAME_CONFIG.ARENA_HEIGHT - y}px`;
        tick.textContent = String(y);
        axisY.appendChild(tick);
    }
}

export function createHud() {
    const healthBarsContainer = document.getElementById('health-bars');
    const playerHealthBar = new HealthBar(document.getElementById('health-bar1'));
    const enemyHealthBar = new HealthBar(document.getElementById('health-bar2'));

    const statusBanner = document.getElementById('status-banner');
    const statusText = document.getElementById('status-banner-text');
    const statusClose = document.getElementById('status-banner-close');

    renderCoordinateAxes();

    function clearStatus() {
        statusBanner.hidden = true;
        statusBanner.className = 'status-banner';
        statusText.textContent = '';
    }

    function showStatus(variant, message) {
        statusBanner.className = `status-banner is-${variant}`;
        statusText.textContent = message;
        statusBanner.hidden = false;
    }

    statusClose.addEventListener('click', clearStatus);

    return {
        setHealth(side, value, maxValue = 100) {
            if (side === 'player') {
                playerHealthBar.setAmount(value, maxValue);
            } else if (side === 'enemy') {
                enemyHealthBar.setAmount(value, maxValue);
            }
        },
        setEnemyVisible(visible) {
            healthBarsContainer.hidden = !visible;
        },
        showSuccess(message) {
            showStatus('success', message);
        },
        showFail(message) {
            showStatus('fail', message);
        },
        showError(message) {
            showStatus('error', message);
        },
        clearStatus
    };
}
