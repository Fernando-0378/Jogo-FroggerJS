// --- CONFIGURAÇÃO INICIAL E VARIÁVEIS ---
const canvas = document.getElementById('gameCanvas');
if (!canvas) {
    console.error("Erro: Elemento canvas com ID 'gameCanvas' não encontrado.");
}
const ctx = canvas.getContext('2d');
const GRID_SIZE = 25;

// Dimensões internas fixas para preservar a grade e os limites do jogo
const GAME_WIDTH = canvas.width || 500;
const GAME_HEIGHT = canvas.height || 500;
canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

let frog;
let cars = [];
let logs = [];
let gameLoopId;
let score = 0;
let highestY = 0;
let isGameOver = false;

// Posição inicial do sapo
const frogStartX = GAME_WIDTH / 2 - GRID_SIZE / 2;
const frogStartY = GAME_HEIGHT - GRID_SIZE * 2;

// Posições da Zona de Destino Final
const safeSpots = [
    { x: GRID_SIZE * 0, y: 0, occupied: false },
    { x: GRID_SIZE * 4, y: 0, occupied: false },
    { x: GRID_SIZE * 8, y: 0, occupied: false },
    { x: GRID_SIZE * 12, y: 0, occupied: false },
    { x: GRID_SIZE * 16, y: 0, occupied: false },
];

// --- CONFIGURAÇÃO DE SPRITES (IMAGENS) E CARREGAMENTO ---
const assets = {
    frog: new Image(),
    car_red: new Image(),
    car_blue: new Image(),
    car_yellow: new Image(),
    car_purple: new Image(),
    log_brown: new Image(),
};

let assetsLoaded = 0;
const totalAssets = Object.keys(assets).length;
let gameStarted = false;

function startOnce() {
    if (!gameStarted) {
        gameStarted = true;
        initGame();
    }
}

function loadAssets() {
    assetsLoaded = 0;
    assets.frog.src = 'imagens/sapo.png';
    assets.car_red.src = 'imagens/carro_vermelho.png';
    assets.car_blue.src = 'imagens/carro_azul.png';
    assets.car_yellow.src = 'imagens/carro_amarelo.png';
    assets.car_purple.src = 'imagens/carro_roxo.png';
    assets.log_brown.src = 'imagens/tronco.png';

    for (const key in assets) {
        assets[key].onload = () => {
            assetsLoaded++;
            if (assetsLoaded >= totalAssets) {
                startOnce();
            }
        };
        assets[key].onerror = () => {
            console.error(`Falha ao carregar imagem: ${assets[key].src}. Verifique o caminho e o nome do arquivo.`);
            assetsLoaded++;
            if (assetsLoaded >= totalAssets) {
                startOnce();
            }
        };
    }

    // Garante que o jogo inicie mesmo se alguma imagem demorar no celular
    setTimeout(startOnce, 1500);
}

// --- AJUSTE DE TELA CHEIA RESPONSIVA (SEM DISTORCER A GRADE) ---
function resizeCanvasToFullScreen() {
    const isMobile = window.innerWidth <= 768 || ('ontouchstart' in window && window.innerWidth < 1024);
    const controlsHeight = isMobile ? 135 : 0;
    const availableWidth = Math.max(200, window.innerWidth - 16);
    const availableHeight = Math.max(200, window.innerHeight - controlsHeight - 16);

    const scale = Math.min(availableWidth / GAME_WIDTH, availableHeight / GAME_HEIGHT);

    canvas.style.width = `${Math.floor(GAME_WIDTH * scale)}px`;
    canvas.style.height = `${Math.floor(GAME_HEIGHT * scale)}px`;
    canvas.style.display = 'block';
    canvas.style.margin = '0 auto';
}

window.addEventListener('resize', resizeCanvasToFullScreen);
window.addEventListener('orientationchange', () => setTimeout(resizeCanvasToFullScreen, 150));

// --- CLASSES USANDO DRAWIMAGE ---

class Frog {
    constructor(x, y, size, ctx) {
        this.x = x;
        this.y = y;
        this.size = size;
        this.ctx = ctx;
        this.lives = 5;
        this.isAlive = true;
    }

    draw() {
        if (assets.frog.complete && assets.frog.naturalWidth > 0) {
            this.ctx.drawImage(assets.frog, this.x, this.y, this.size, this.size);
        } else {
            this.ctx.fillStyle = 'lime';
            this.ctx.fillRect(this.x, this.y, this.size, this.size);
        }
    }

    move(direction, step) {
        if (!this.isAlive) return;
        switch (direction) {
            case 'up': this.y -= step; break;
            case 'down': this.y += step; break;
            case 'left': this.x -= step; break;
            case 'right': this.x += step; break;
        }
        if (this.x < 0) this.x = 0;
        if (this.x > GAME_WIDTH - this.size) this.x = GAME_WIDTH - this.size;
        if (this.y > GAME_HEIGHT - this.size) this.y = GAME_HEIGHT - this.size;
        if (this.y < 0) this.y = 0;
    }
}

class Car {
    constructor(x, y, width, height, speed, color, ctx) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.speed = speed;
        this.color = color;
        this.ctx = ctx;
    }

    draw() {
        let imageToDraw;
        switch (this.color) {
            case '#FF0000': imageToDraw = assets.car_red; break;
            case '#0000FF': imageToDraw = assets.car_blue; break;
            case '#FFFF00': imageToDraw = assets.car_yellow; break;
            case '#800080': imageToDraw = assets.car_purple; break;
            default: imageToDraw = null;
        }

        if (imageToDraw && imageToDraw.complete && imageToDraw.naturalWidth > 0) {
            this.ctx.drawImage(imageToDraw, this.x, this.y, this.width, this.height);
        } else {
            this.ctx.fillStyle = this.color;
            this.ctx.fillRect(this.x, this.y, this.width, this.height);
        }
    }

    update() {
        this.x += this.speed;
        if (this.speed > 0 && this.x > GAME_WIDTH) {
            this.x = -this.width;
        } else if (this.speed < 0 && this.x < -this.width) {
            this.x = GAME_WIDTH;
        }
    }
}

class Log {
    constructor(x, y, width, height, speed, color, ctx) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.speed = speed;
        this.color = color;
        this.ctx = ctx;
    }

    draw() {
        if (assets.log_brown.complete && assets.log_brown.naturalWidth > 0) {
            this.ctx.drawImage(assets.log_brown, this.x, this.y, this.width, this.height);
        } else {
            this.ctx.fillStyle = this.color;
            this.ctx.fillRect(this.x, this.y, this.width, this.height);
        }
    }

    update() {
        this.x += this.speed;
        if (this.speed > 0 && this.x > GAME_WIDTH) {
            this.x = -this.width;
        } else if (this.speed < 0 && this.x < -this.width) {
            this.x = GAME_WIDTH;
        }
    }
}

// --- LÓGICA E CENÁRIO ---

const roadLanes = [
    { y: GAME_HEIGHT - GRID_SIZE * 3, speed: 2.5, color: '#FF0000' },
    { y: GAME_HEIGHT - GRID_SIZE * 4, speed: -1.5, color: '#0000FF' },
    { y: GAME_HEIGHT - GRID_SIZE * 5, speed: 3.0, color: '#FFFF00' },
    { y: GAME_HEIGHT - GRID_SIZE * 6, speed: -2.0, color: '#800080' },
];

const riverLanes = [
    { y: GRID_SIZE * 2, speed: 1.0, color: '#A0522D', logWidth: GRID_SIZE * 3 },
    { y: GRID_SIZE * 3, speed: -1.5, color: '#B8860B', logWidth: GRID_SIZE * 2 },
    { y: GRID_SIZE * 4, speed: 2.0, color: '#A0522D', logWidth: GRID_SIZE * 4 },
    { y: GRID_SIZE * 5, speed: -1.0, color: '#B8860B', logWidth: GRID_SIZE * 3 },
    { y: GRID_SIZE * 6, speed: 1.5, color: '#A0522D', logWidth: GRID_SIZE * 2 },
];

function initGame() {
    isGameOver = false;
    frog = new Frog(frogStartX, frogStartY, GRID_SIZE, ctx);
    cars = [];
    logs = [];
    score = 0;
    highestY = frogStartY;

    roadLanes.forEach(lane => {
        for (let i = 0; i < 3; i++) {
            const carWidth = GRID_SIZE * 2;
            const startX = i * (GAME_WIDTH / 3) + Math.random() * GRID_SIZE;
            cars.push(new Car(startX, lane.y, carWidth, GRID_SIZE, lane.speed, lane.color, ctx));
        }
    });

    riverLanes.forEach(lane => {
        for (let i = 0; i < 3; i++) {
            const startX = i * (GAME_WIDTH / 3) + Math.random() * GRID_SIZE;
            logs.push(new Log(startX, lane.y, lane.logWidth, GRID_SIZE, lane.speed, lane.color, ctx));
        }
    });

    resizeCanvasToFullScreen();

    if (gameLoopId) {
        clearInterval(gameLoopId);
    }
    gameLoopId = setInterval(gameLoop, 1000 / 60);
}

function checkCollision(rect1, rect2) {
    return (
        rect1.x < rect2.x + rect2.width &&
        rect1.x + rect1.size > rect2.x &&
        rect1.y < rect2.y + rect2.height &&
        rect1.y + rect1.size > rect2.y
    );
}

function checkWaterCollision() {
    const inRiverArea = frog.y >= GRID_SIZE * 2 && frog.y < GRID_SIZE * 7;

    if (inRiverArea) {
        let onPlatform = false;
        let platformSpeed = 0;

        logs.forEach(log => {
            if (checkCollision(frog, log)) {
                onPlatform = true;
                platformSpeed = log.speed;
            }
        });

        if (onPlatform) {
            frog.x += platformSpeed;
            if (frog.x < 0 - frog.size || frog.x > GAME_WIDTH) {
                handleCollision();
            }
        } else {
            handleCollision();
        }
    }
}

function handleGoal() {
    if (frog.y < highestY) {
        score += 10;
        highestY = frog.y;
    }

    if (frog.y < GRID_SIZE * 2) {
        let reachedGoal = false;

        safeSpots.forEach(spot => {
            if (frog.x >= spot.x && frog.x < spot.x + GRID_SIZE) {
                if (!spot.occupied) {
                    spot.occupied = true;
                    reachedGoal = true;
                    score += 50;

                    frog.x = spot.x;
                    frog.y = spot.y;

                    setTimeout(() => {
                        frog.x = frogStartX;
                        frog.y = frogStartY;
                        highestY = frogStartY;
                    }, 100);
                } else {
                    handleCollision();
                    reachedGoal = true;
                }
            }
        });

        if (!reachedGoal) {
            handleCollision();
        }

        if (safeSpots.every(spot => spot.occupied)) {
            score += 1000;
            alert(`Fase Completa! Pontuação Total: ${score}`);
            safeSpots.forEach(spot => spot.occupied = false);
            initGame();
        }
    }
}

function drawGameOverScreen() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    ctx.fillStyle = 'red';
    ctx.font = '30px Arial';
    ctx.fillText('GAME OVER', GAME_WIDTH / 2 - 100, GAME_HEIGHT / 2);
    ctx.fillStyle = 'white';
    ctx.font = '20px Arial';
    ctx.fillText(`PONTUAÇÃO FINAL: ${score}`, GAME_WIDTH / 2 - 120, GAME_HEIGHT / 2 + 40);
    ctx.fillText('Pressione R ou Toque p/ Reiniciar', GAME_WIDTH / 2 - 150, GAME_HEIGHT / 2 + 70);
}

function handleCollision() {
    frog.lives--;

    frog.x = frogStartX;
    frog.y = frogStartY;
    highestY = frogStartY;

    if (frog.lives <= 0) {
        clearInterval(gameLoopId);
        frog.isAlive = false;
        isGameOver = true;
        drawGameOverScreen();
    }
}

function handleRestartGame() {
    score = 0;
    isGameOver = false;
    safeSpots.forEach(spot => spot.occupied = false);
    if (gameLoopId) {
        clearInterval(gameLoopId);
    }
    initGame();
}

function drawRoadLines() {
    ctx.fillStyle = 'white';
    for (const lane of roadLanes) {
        for (let x = 0; x < GAME_WIDTH; x += 30) {
            ctx.fillRect(x, lane.y, 15, 2);
            ctx.fillRect(x, lane.y + GRID_SIZE - 2, 15, 2);
        }
    }
}

// --- LOOP PRINCIPAL DO JOGO ---

function gameLoop() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.fillStyle = '#105010';
    ctx.fillRect(0, 0, GAME_WIDTH, GRID_SIZE * 2);
    ctx.fillRect(0, GRID_SIZE * 7, GAME_WIDTH, GRID_SIZE);
    ctx.fillRect(0, GAME_HEIGHT - GRID_SIZE * 2, GAME_WIDTH, GRID_SIZE * 2);

    ctx.fillStyle = '#003366';
    ctx.fillRect(0, GRID_SIZE * 2, GAME_WIDTH, GRID_SIZE * 5);

    ctx.fillStyle = '#555';
    roadLanes.forEach(lane => {
        ctx.fillRect(0, lane.y, GAME_WIDTH, GRID_SIZE);
    });

    drawRoadLines();

    ctx.fillStyle = '#000';
    safeSpots.forEach(spot => {
        ctx.fillRect(spot.x, spot.y, GRID_SIZE, GRID_SIZE);
        if (spot.occupied) {
            const tempFrog = new Frog(spot.x, spot.y, GRID_SIZE, ctx);
            tempFrog.draw();
        }
    });

    cars.forEach(car => {
        car.update();
        car.draw();
        if (checkCollision(frog, car)) {
            handleCollision();
        }
    });

    logs.forEach(log => {
        log.update();
        log.draw();
    });

    checkWaterCollision();
    handleGoal();
    frog.draw();

    ctx.fillStyle = 'white';
    ctx.font = '20px Arial';
    ctx.fillText(`PONTOS: ${score}`, 10, 20);
    ctx.fillText(`VIDAS: ${frog.lives}`, GAME_WIDTH - 100, 20);
}

// --- CONTROLE DE INPUT (TECLADO, DESLIZE E BOTÕES NA TELA) ---

function triggerDirection(direction) {
    if (isGameOver) {
        handleRestartGame();
        return;
    }
    if (!frog || !frog.isAlive) return;
    frog.move(direction, GRID_SIZE);
}

document.addEventListener('keydown', (event) => {
    if (event.code === 'KeyR' || event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        handleRestartGame();
        return;
    }

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
        if (event.key === 'ArrowUp') triggerDirection('up');
        if (event.key === 'ArrowDown') triggerDirection('down');
        if (event.key === 'ArrowLeft') triggerDirection('left');
        if (event.key === 'ArrowRight') triggerDirection('right');
    }
});

let touchStartX = 0;
let touchStartY = 0;

if (canvas) {
    canvas.addEventListener('touchstart', (e) => {
        if (e.touches.length > 0) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }
        if (isGameOver) {
            e.preventDefault();
            handleRestartGame();
        }
    }, { passive: false });

    canvas.addEventListener('touchend', (e) => {
        if (e.changedTouches.length === 0 || isGameOver) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        const minSwipe = 20;

        if (Math.abs(dx) > Math.abs(dy)) {
            if (Math.abs(dx) > minSwipe) {
                triggerDirection(dx > 0 ? 'right' : 'left');
            }
        } else {
            if (Math.abs(dy) > minSwipe) {
                triggerDirection(dy > 0 ? 'down' : 'up');
            }
        }
    }, { passive: true });
}

function bindTouchButtons() {
    const map = [
        { id: 'btn-up', dir: 'up' },
        { id: 'btn-down', dir: 'down' },
        { id: 'btn-left', dir: 'left' },
        { id: 'btn-right', dir: 'right' },
    ];

    map.forEach(({ id, dir }) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            triggerDirection(dir);
        }, { passive: false });
        btn.addEventListener('click', () => triggerDirection(dir));
    });
}

bindTouchButtons();
resizeCanvasToFullScreen();
loadAssets();
