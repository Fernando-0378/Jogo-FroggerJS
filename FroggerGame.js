// --- CONFIGURAÇÃO INICIAL E VARIÁVEIS ---
const canvas = document.getElementById('gameCanvas');
if (!canvas) {
    console.error("Erro: Elemento canvas com ID 'gameCanvas' não encontrado.");
}
const ctx = canvas.getContext('2d');
const GRID_SIZE = 25; 

let frog;
let cars = [];
let logs = [];
let gameLoopId;
let score = 0;
let highestY = 0;

// Posição inicial do sapo
const frogStartX = canvas.width / 2 - GRID_SIZE / 2;
const frogStartY = canvas.height - GRID_SIZE * 2; 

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

function loadAssets() {
    // Verifique se os caminhos estão corretos!
    assets.frog.src = 'imagens/sapo.png';
    assets.car_red.src = 'imagens/carro_vermelho.png';
    assets.car_blue.src = 'imagens/carro_azul.png'; 
    assets.car_yellow.src = 'imagens/carro_amarelo.png'; 
    assets.car_purple.src = 'imagens/carro_roxo.png'; 
    assets.log_brown.src = 'imagens/tronco.png';

    for (const key in assets) {
        assets[key].onload = () => {
            assetsLoaded++;
            if (assetsLoaded === totalAssets) {
                console.log("Todos os assets carregados. Iniciando jogo.");
                initGame(); 
            }
        };
        assets[key].onerror = () => {
            console.error(`Falha ao carregar imagem: ${assets[key].src}. Verifique o caminho e o nome do arquivo.`);
        };
    }
}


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
        if (assets.frog.complete) {
            this.ctx.drawImage(assets.frog, this.x, this.y, this.size, this.size);
        } else {
            // Desenha um quadrado de backup se a imagem falhar
            this.ctx.fillStyle = 'lime';
            this.ctx.fillRect(this.x, this.y, this.size, this.size);
        }
    }

    move(direction, step) {
        if (!this.isAlive) return;
        // Lógica de movimento...
        switch (direction) {
            case 'up': this.y -= step; break;
            case 'down': this.y += step; break;
            case 'left': this.x -= step; break;
            case 'right': this.x += step; break;
        }
        if (this.x < 0) this.x = 0;
        if (this.x > this.ctx.canvas.width - this.size) this.x = this.ctx.canvas.width - this.size;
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
        // Mapeia a cor para a imagem
        switch (this.color) {
            case '#FF0000': imageToDraw = assets.car_red; break;
            case '#0000FF': imageToDraw = assets.car_blue; break;
            case '#FFFF00': imageToDraw = assets.car_yellow; break;
            case '#800080': imageToDraw = assets.car_purple; break;
            default: imageToDraw = null; 
        }

        if (imageToDraw && imageToDraw.complete) {
            this.ctx.drawImage(imageToDraw, this.x, this.y, this.width, this.height);
        } else {
            // Desenha um quadrado de backup se a imagem falhar
            this.ctx.fillStyle = this.color;
            this.ctx.fillRect(this.x, this.y, this.width, this.height);
        }
    }

    update() {
        this.x += this.speed;
        if (this.speed > 0 && this.x > this.ctx.canvas.width) {
            this.x = -this.width; 
        } else if (this.speed < 0 && this.x < -this.width) {
            this.x = this.ctx.canvas.width; 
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
        if (assets.log_brown.complete) {
            this.ctx.drawImage(assets.log_brown, this.x, this.y, this.width, this.height);
        } else {
            // Desenha um quadrado de backup se a imagem falhar
            this.ctx.fillStyle = this.color;
            this.ctx.fillRect(this.x, this.y, this.width, this.height);
        }
    }

    update() {
        this.x += this.speed;
        if (this.speed > 0 && this.x > this.ctx.canvas.width) {
            this.x = -this.width;
        } else if (this.speed < 0 && this.x < -this.width) {
            this.x = this.ctx.canvas.width;
        }
    }
}

// --- LÓGICA E CENÁRIO (Permanece igual) ---

const roadLanes = [
    { y: canvas.height - GRID_SIZE * 3, speed: 2.5, color: '#FF0000' }, 
    { y: canvas.height - GRID_SIZE * 4, speed: -1.5, color: '#0000FF' }, 
    { y: canvas.height - GRID_SIZE * 5, speed: 3.0, color: '#FFFF00' }, 
    { y: canvas.height - GRID_SIZE * 6, speed: -2.0, color: '#800080' }, 
];

const riverLanes = [
    { y: GRID_SIZE * 2, speed: 1.0, color: '#A0522D', logWidth: GRID_SIZE * 3 }, 
    { y: GRID_SIZE * 3, speed: -1.5, color: '#B8860B', logWidth: GRID_SIZE * 2 }, 
    { y: GRID_SIZE * 4, speed: 2.0, color: '#A0522D', logWidth: GRID_SIZE * 4 },
    { y: GRID_SIZE * 5, speed: -1.0, color: '#B8860B', logWidth: GRID_SIZE * 3 },
    { y: GRID_SIZE * 6, speed: 1.5, color: '#A0522D', logWidth: GRID_SIZE * 2 },
];

function initGame() {
    frog = new Frog(frogStartX, frogStartY, GRID_SIZE, ctx);
    cars = [];
    logs = [];
    score = 0;
    highestY = frogStartY;

    roadLanes.forEach(lane => {
        for (let i = 0; i < 3; i++) {
            const carWidth = GRID_SIZE * 2;
            const startX = i * (canvas.width / 3) + Math.random() * GRID_SIZE; 
            cars.push(new Car(startX, lane.y, carWidth, GRID_SIZE, lane.speed, lane.color, ctx));
        }
    });

    riverLanes.forEach(lane => {
        for (let i = 0; i < 3; i++) { 
            const startX = i * (canvas.width / 3) + Math.random() * GRID_SIZE;
            logs.push(new Log(startX, lane.y, lane.logWidth, GRID_SIZE, lane.speed, lane.color, ctx));
        }
    });
    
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
            if (frog.x < 0 - frog.size || frog.x > canvas.width) {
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

function handleCollision() {
    frog.lives--;

    frog.x = frogStartX;
    frog.y = frogStartY;
    highestY = frogStartY; 

    if (frog.lives <= 0) {
        clearInterval(gameLoopId);
        frog.isAlive = false;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'red';
        ctx.font = '30px Arial';
        ctx.fillText('GAME OVER', canvas.width / 2 - 100, canvas.height / 2);
        ctx.fillStyle = 'white';
        ctx.font = '20px Arial';
        ctx.fillText(`PONTUAÇÃO FINAL: ${score}`, canvas.width / 2 - 120, canvas.height / 2 + 40);
        ctx.fillText('Pressione R para Reiniciar', canvas.width / 2 - 125, canvas.height / 2 + 70);
    }
}

function handleRestartGame() {
    score = 0;
    safeSpots.forEach(spot => spot.occupied = false); 
    if (gameLoopId) {
        clearInterval(gameLoopId);
    }
    loadAssets(); // Recarrega os assets
}

function drawRoadLines() {
    ctx.fillStyle = 'white';
    for (const lane of roadLanes) {
        for (let x = 0; x < canvas.width; x += 30) {
            ctx.fillRect(x, lane.y, 15, 2); 
            ctx.fillRect(x, lane.y + GRID_SIZE - 2, 15, 2); 
        }
    }
}

// --- LOOP PRINCIPAL DO JOGO ---

function gameLoop() {
    // 1. Desenhar Seções (Fundo)
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#105010'; // Grama (Topo, Meio e Base)
    ctx.fillRect(0, 0, canvas.width, GRID_SIZE * 2);
    ctx.fillRect(0, GRID_SIZE * 7, canvas.width, GRID_SIZE);
    ctx.fillRect(0, canvas.height - GRID_SIZE * 2, canvas.width, GRID_SIZE * 2);


    ctx.fillStyle = '#003366'; // Água (Rio)
    ctx.fillRect(0, GRID_SIZE * 2, canvas.width, GRID_SIZE * 5); 

    ctx.fillStyle = '#555'; // Estrada
    roadLanes.forEach(lane => {
        ctx.fillRect(0, lane.y, canvas.width, GRID_SIZE);
    });
    
    drawRoadLines(); 
    
    // Desenhar os "Buracos" (Destino Final)
    ctx.fillStyle = '#000'; 
    safeSpots.forEach(spot => {
        ctx.fillRect(spot.x, spot.y, GRID_SIZE, GRID_SIZE);
        if (spot.occupied) {
            const tempFrog = new Frog(spot.x, spot.y, GRID_SIZE, ctx);
            tempFrog.draw();
        }
    });
    
    // 2. Atualizar e Desenhar Carros
    cars.forEach(car => {
        car.update();
        car.draw(); 
        if (checkCollision(frog, car)) {
            handleCollision();
        }
    });

    // 3. Atualizar e Desenhar Troncos
    logs.forEach(log => {
        log.update();
        log.draw(); 
    });
    
    // 4. Checar Colisão na Água
    checkWaterCollision();

    // 5. Checar se alcançou o Destino
    handleGoal();

    // 6. Desenhar Sapo
    frog.draw();

    // 7. Desenhar Informações do Jogo
    ctx.fillStyle = 'white';
    ctx.font = '20px Arial';
    ctx.fillText(`PONTOS: ${score}`, 10, 20); 
    ctx.fillText(`VIDAS: ${frog.lives}`, canvas.width - 100, 20);
}

// --- CONTROLE DE INPUT ---

document.addEventListener('keydown', (event) => {
    if (event.code === 'KeyR' || event.key === 'r') {
        event.preventDefault(); 
        handleRestartGame(); 
        return; 
    }
    
    if (!frog || !frog.isAlive) return;

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault(); 
        
        switch (event.key) {
            case 'ArrowUp':
                frog.move('up', GRID_SIZE);
                break;
            case 'ArrowDown':
                frog.move('down', GRID_SIZE);
                break;
            case 'ArrowLeft':
                frog.move('left', GRID_SIZE);
                break;
            case 'ArrowRight':
                frog.move('right', GRID_SIZE);
                break;
        }
    }
});


// INICIA O CARREGAMENTO DOS ASSETS
loadAssets();