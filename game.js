const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const CENTER_X = WIDTH / 2;
const CENTER_Y = HEIGHT / 2;

// Game state
const game = {
    score: 0,
    radarAngle: 0,
    radarSpeed: 0.02,
    enemies: [],
    targets: [],
    missiles: [],
    lastRadarSweep: 0,
    radarInterval: 1500, // Radar sweeps every 1.5 seconds
    mouseX: null,
    mouseY: null,
};

// Enemy ship class
class Enemy {
    constructor() {
        this.width = 20;
        this.height = 40;
        this.opacity = 0;
        this.lastSeenX = 0;
        this.lastSeenY = 0;
        this.isHit = false;
        this.hitBlinkTime = 0;
        this.blinkDuration = 150; // Each blink lasts 150ms

        // Randomly spawn from edges
        const side = Math.floor(Math.random() * 4);
        if (side === 0) { // top
            this.x = Math.random() * WIDTH;
            this.y = -50;
            this.vx = 0;
            this.vy = 0.5 + Math.random() * 1;
        } else if (side === 1) { // right
            this.x = WIDTH + 50;
            this.y = Math.random() * HEIGHT;
            this.vx = -(0.5 + Math.random() * 1);
            this.vy = 0;
        } else if (side === 2) { // bottom
            this.x = Math.random() * WIDTH;
            this.y = HEIGHT + 50;
            this.vx = 0;
            this.vy = -(0.5 + Math.random() * 1);
        } else { // left
            this.x = -50;
            this.y = Math.random() * HEIGHT;
            this.vx = 0.5 + Math.random() * 1;
            this.vy = 0;
        }
    }

    update(deltaTime) {
        if (!this.isHit) {
            this.x += this.vx;
            this.y += this.vy;

            // Fade out over time (faster fade)
            this.opacity = Math.max(0, this.opacity - deltaTime * 0.001);
        } else {
            // Update blink timer when hit
            this.hitBlinkTime += deltaTime;
        }
    }

    markAsHit() {
        this.isHit = true;
        this.hitBlinkTime = 0;
        this.opacity = 1; // Make sure it's visible for blinking
        this.lastSeenX = this.x;
        this.lastSeenY = this.y;
    }

    isBlinkComplete() {
        // 4 blinks = 8 half-blinks (on/off/on/off/on/off/on/off)
        return this.isHit && this.hitBlinkTime > this.blinkDuration * 8;
    }

    isOffScreen() {
        return this.x < -100 || this.x > WIDTH + 100 ||
               this.y < -100 || this.y > HEIGHT + 100;
    }

    reveal() {
        this.opacity = 1;
        this.lastSeenX = this.x;
        this.lastSeenY = this.y;
    }

    draw() {
        // Don't draw if faded out
        if (this.opacity <= 0 && !this.isHit) return;

        // Handle blink effect when hit
        if (this.isHit) {
            const blinkPhase = Math.floor(this.hitBlinkTime / this.blinkDuration);
            const isVisible = blinkPhase % 2 === 0;
            if (!isVisible) return;
        }

        ctx.save();
        ctx.translate(this.lastSeenX, this.lastSeenY);

        // Rotate based on movement direction
        const angle = Math.atan2(this.vy, this.vx);
        ctx.rotate(angle);

        ctx.fillStyle = `rgba(0, 255, 0, ${this.isHit ? 1 : this.opacity})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, this.height / 2, this.width / 2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

// Target marker class
class Target {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.blinkTime = 0;
        this.size = 20;
    }

    update(deltaTime) {
        this.blinkTime += deltaTime;
    }

    draw() {
        const visible = Math.floor(this.blinkTime / 100) % 2 === 0;
        if (visible) {
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;

            // Draw crosshair
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(this.x - this.size - 5, this.y);
            ctx.lineTo(this.x + this.size + 5, this.y);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(this.x, this.y - this.size - 5);
            ctx.lineTo(this.x, this.y + this.size + 5);
            ctx.stroke();
        }
    }
}

// Missile class
class Missile {
    constructor(startX, startY, targetX, targetY) {
        this.x = startX;
        this.y = startY;
        this.targetX = targetX;
        this.targetY = targetY;

        const dx = targetX - startX;
        const dy = targetY - startY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const speed = 3;

        this.vx = (dx / dist) * speed;
        this.vy = (dy / dist) * speed;
        this.distanceToTravel = dist;
        this.distanceTraveled = 0;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.distanceTraveled += Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    }

    hasReachedTarget() {
        return this.distanceTraveled >= this.distanceToTravel;
    }

    draw() {
        ctx.fillStyle = '#ff0';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Initialize game
function init() {
    game.lastRadarSweep = Date.now();
    spawnEnemy();
    spawnEnemy();
    gameLoop();
}

function spawnEnemy() {
    game.enemies.push(new Enemy());
}

// Handle mouse movement
canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    game.mouseX = e.clientX - rect.left;
    game.mouseY = e.clientY - rect.top;
});

// Handle mouse leaving canvas
canvas.addEventListener('mouseleave', () => {
    game.mouseX = null;
    game.mouseY = null;
});

// Handle clicks
canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Create target marker
    const target = new Target(x, y);
    game.targets.push(target);

    // Launch missile
    const missile = new Missile(CENTER_X, CENTER_Y, x, y);
    game.missiles.push(missile);
});

let lastTime = Date.now();

function gameLoop() {
    const currentTime = Date.now();
    const deltaTime = currentTime - lastTime;
    lastTime = currentTime;

    update(deltaTime);
    render();
    requestAnimationFrame(gameLoop);
}

function update(deltaTime) {
    const currentTime = Date.now();

    // Update radar angle
    game.radarAngle += game.radarSpeed;
    if (game.radarAngle > Math.PI * 2) {
        game.radarAngle -= Math.PI * 2;
    }

    // Radar sweep - reveal enemies periodically
    if (currentTime - game.lastRadarSweep > game.radarInterval) {
        game.lastRadarSweep = currentTime;
        game.enemies.forEach(enemy => enemy.reveal());
    }

    // Update enemies
    game.enemies = game.enemies.filter(enemy => {
        enemy.update(deltaTime);
        return !enemy.isOffScreen() && !enemy.isBlinkComplete();
    });

    // Spawn new enemies occasionally
    if (Math.random() < 0.01 && game.enemies.length < 6) {
        spawnEnemy();
    }

    // Update targets
    game.targets.forEach(target => target.update(deltaTime));

    // Update missiles
    game.missiles.forEach(missile => missile.update());

    // Check missile collisions
    game.missiles = game.missiles.filter(missile => {
        if (missile.hasReachedTarget()) {
            // Check if hit any enemy
            game.enemies.forEach(enemy => {
                if (!enemy.isHit) {
                    const dx = enemy.x - missile.targetX;
                    const dy = enemy.y - missile.targetY;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist < 30) {
                        enemy.markAsHit();
                        game.score++;
                    }
                }
            });

            // Remove target
            game.targets = game.targets.filter(target =>
                target.x !== missile.targetX || target.y !== missile.targetY
            );

            return false; // Remove missile
        }
        return true;
    });
}

function render() {
    // Clear canvas with black background
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw radar circles
    ctx.strokeStyle = 'rgba(0, 255, 0, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.arc(CENTER_X, CENTER_Y, (WIDTH / 2) * (i / 4), 0, Math.PI * 2);
        ctx.stroke();
    }

    // Draw radar sweep line
    ctx.strokeStyle = 'rgba(0, 255, 0, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(CENTER_X, CENTER_Y);
    const radarLength = Math.max(WIDTH, HEIGHT);
    ctx.lineTo(
        CENTER_X + Math.cos(game.radarAngle) * radarLength,
        CENTER_Y + Math.sin(game.radarAngle) * radarLength
    );
    ctx.stroke();

    // Draw enemies
    game.enemies.forEach(enemy => enemy.draw());

    // Draw player ship (white in center)
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(CENTER_X, CENTER_Y, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Draw missiles
    game.missiles.forEach(missile => missile.draw());

    // Draw targets
    game.targets.forEach(target => target.draw());

    // Draw mouse crosshair
    if (game.mouseX !== null && game.mouseY !== null) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 1;

        // Vertical line
        ctx.beginPath();
        ctx.moveTo(game.mouseX, -10);
        ctx.lineTo(game.mouseX, HEIGHT + 10);
        ctx.stroke();

        // Horizontal line
        ctx.beginPath();
        ctx.moveTo(-10, game.mouseY);
        ctx.lineTo(WIDTH + 10, game.mouseY);
        ctx.stroke();
    }

    // Draw score
    ctx.fillStyle = '#0f0';
    ctx.font = '24px "Courier New", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`Score: ${game.score}`, WIDTH - 20, 40);
}

// Start game
init();
