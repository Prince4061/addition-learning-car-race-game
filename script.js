const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const gameContainer = document.getElementById('game-container');
const playerCar = document.getElementById('player-car');
const scoreDisplay = document.getElementById('score-display');
const levelDisplay = document.getElementById('level-display');
const questionBox = document.getElementById('question-box');
const livesDisplay = document.getElementById('lives-display');
const obstaclesContainer = document.getElementById('obstacles-container');
const bulletsContainer = document.getElementById('bullets-container');
const effectsContainer = document.getElementById('effects-container');
const overlay = document.getElementById('overlay');
const levelText = document.getElementById('level-text');

let score = 0, lives = 3, level = 1, currentLane = 1, gameActive = false, gameSpeed = 4;
let currentQuestion = { ans: 0 }, obstacles = [], bullets = [], roadLines = [];

function playSound(freq, type, duration, vol = 0.1) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

function initRoad() {
    for(let i=0; i<15; i++) {
        const l1 = document.createElement('div'); l1.className = 'road-line';
        const l2 = document.createElement('div'); l2.className = 'road-line road-line-2';
        l1.style.top = (i * 80) + 'px'; l2.style.top = (i * 80) + 'px';
        gameContainer.appendChild(l1); gameContainer.appendChild(l2);
        roadLines.push(l1, l2);
    }
}

function moveCar(dir) {
    if(!gameActive) return;
    if(dir === 0 && currentLane > 0) currentLane--;
    if(dir === 1 && currentLane < 2) currentLane++;
    const laneWidth = gameContainer.offsetWidth / 3;
    playerCar.style.left = (laneWidth * currentLane) + (laneWidth / 2) - 30 + 'px';
}

function generateQuestion() {
    const a = Math.floor(Math.random() * (5 + level * 2)) + 1;
    const b = Math.floor(Math.random() * (5 + level * 2)) + 1;
    currentQuestion = { a, b, ans: a + b };
    questionBox.innerText = `${a} + ${b}`;
}

function spawnObstacles() {
    generateQuestion();
    const correctLane = Math.floor(Math.random() * 3);
    const laneWidth = gameContainer.offsetWidth / 3;
    for (let i = 0; i < 3; i++) {
        const obs = document.createElement('div');
        obs.className = 'obstacle';
        let val = (i === correctLane) ? currentQuestion.ans : currentQuestion.ans + (Math.random() > 0.5 ? 2 : -2);
        obs.innerText = val;
        obs.style.left = (laneWidth * i) + (laneWidth / 2) - 40 + 'px';
        obs.style.top = '-100px';
        obstaclesContainer.appendChild(obs);
        obstacles.push({ element: obs, lane: i, isCorrect: i === correctLane, hit: false });
    }
}

function fireBullet() {
    if(!gameActive) return;
    const laneWidth = gameContainer.offsetWidth / 3;
    const b = document.createElement('div');
    b.className = 'bullet';
    b.style.left = (laneWidth * currentLane) + (laneWidth / 2) - 5 + 'px';
    b.style.bottom = '220px';
    bulletsContainer.appendChild(b);
    bullets.push({ element: b, lane: currentLane, bottom: 220 });
    playSound(800, 'square', 0.1, 0.05);
}

function createBlast(x, y, color) {
    for (let i = 0; i < 15; i++) {
        const p = document.createElement('div');
        p.className = 'blast-particle';
        p.style.backgroundColor = color;
        p.style.left = x + 'px'; p.style.top = y + 'px';
        p.style.setProperty('--tx', (Math.random() - 0.5) * 200 + 'px');
        p.style.setProperty('--ty', (Math.random() - 0.5) * 200 + 'px');
        effectsContainer.appendChild(p);
        setTimeout(() => p.remove(), 600);
    }
    playSound(100, 'sawtooth', 0.2, 0.2);
}

function startGame() {
    score = 0; lives = 3; level = 1; gameSpeed = 5;
    obstacles = []; bullets = [];
    obstaclesContainer.innerHTML = ''; bulletsContainer.innerHTML = '';
    scoreDisplay.innerText = score; levelDisplay.innerText = level;
    livesDisplay.innerText = "❤️❤️❤️"; overlay.style.display = 'none';
    gameActive = true; currentLane = 1; spawnObstacles();
    requestAnimationFrame(gameLoop);
}

function gameLoop() {
    if (!gameActive) return;

    roadLines.forEach(l => {
        let t = parseFloat(l.style.top) + gameSpeed;
        l.style.top = (t > gameContainer.offsetHeight ? -80 : t) + 'px';
    });

    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].bottom += 12;
        bullets[i].element.style.bottom = bullets[i].bottom + 'px';
        if(bullets[i].bottom > gameContainer.offsetHeight) {
            bullets[i].element.remove(); bullets.splice(i, 1);
        }
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
        const obs = obstacles[i];
        let top = parseFloat(obs.element.style.top) + gameSpeed;
        obs.element.style.top = top + 'px';

        const obsX = parseFloat(obs.element.style.left) + 40;
        const obsY = top + 40;

        if (!obs.hit && obs.lane === currentLane && top > gameContainer.offsetHeight - 220 && top < gameContainer.offsetHeight - 100) {
            createBlast(obsX, obsY, '#ef4444'); takeDamage(); obs.hit = true; obs.element.style.visibility = 'hidden';
        }

        bullets.forEach((b, bi) => {
            const bY = gameContainer.offsetHeight - b.bottom;
            if(b.lane === obs.lane && bY < top + 80 && bY > top && !obs.hit) {
                obs.hit = true; b.element.remove(); bullets.splice(bi, 1);
                if(obs.isCorrect) {
                    score++; scoreDisplay.innerText = score;
                    createBlast(obsX, obsY, '#22c55e');
                    if(score % 5 === 0) { level++; gameSpeed += 0.8; levelDisplay.innerText = level; }
                } else {
                    createBlast(obsX, obsY, '#ef4444'); takeDamage();
                }
                obs.element.style.visibility = 'hidden';
            }
        });

        if (top > gameContainer.offsetHeight) {
            obs.element.remove(); obstacles.splice(i, 1);
            if (obstacles.length === 0) spawnObstacles();
        }
    }
    requestAnimationFrame(gameLoop);
}

function takeDamage() {
    lives--; livesDisplay.innerText = "❤️".repeat(lives) + "🖤".repeat(3-lives);
    if(lives <= 0) {
        gameActive = false; overlay.style.display = 'flex';
        document.getElementById('overlay-title').innerText = "GAME OVER";
    }
}

window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') moveCar(0);
    if (e.key === 'ArrowRight') moveCar(1);
    if (e.key === ' ') fireBullet();
});

initRoad();