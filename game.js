// --- DOM Elements ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const restartButton = document.getElementById('restartButton');

// --- Game Constants ---
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

// --- Helper Classes ---
class InputHandler {
    constructor(game) {
        this.game = game;
        this.keys = {
            ArrowLeft: false,
            ArrowRight: false,
            ArrowUp: false,
            ArrowDown: false,
        };
        window.addEventListener('keydown', e => {
            if (e.code in this.keys) this.keys[e.code] = true;
            else if (e.code === 'Space' && !this.game.gameOver && !this.game.gameClear) this.game.player.shoot();
        });
        window.addEventListener('keyup', e => {
            if (e.code in this.keys) this.keys[e.code] = false;
        });
    }
}

class Player {
    constructor(game) {
        this.game = game;
        this.width = 50;
        this.height = 30;
        this.x = this.game.width / 2 - this.width / 2;
        this.y = this.game.height - this.height - 20;
        this.speed = 5;
        this.color = 'white';
        this.shootCooldown = 0;
        
        // Power-ups
        this.barrierActive = false;
        this.barrierTimer = 0;
        this.barrierDuration = 10000; // 10 seconds

        this.multiShotActive = false;
        this.multiShotTimer = 0;
        this.multiShotDuration = 10000; // 10 seconds
    }

    update(input, deltaTime) {
        if (this.shootCooldown > 0) this.shootCooldown -= deltaTime;
        
        if (this.barrierTimer > 0) {
            this.barrierTimer -= deltaTime;
            if (this.barrierTimer <= 0) this.barrierActive = false;
        }
        
        if (this.multiShotTimer > 0) {
            this.multiShotTimer -= deltaTime;
            if (this.multiShotTimer <= 0) this.multiShotActive = false;
        }

        if (input.keys.ArrowLeft && this.x > 0) this.x -= this.speed;
        if (input.keys.ArrowRight && this.x < this.game.width - this.width) this.x += this.speed;
        if (input.keys.ArrowUp && this.y > 0) this.y -= this.speed;
        if (input.keys.ArrowDown && this.y < this.game.height - this.height) this.y += this.speed;
    }

    draw(context) {
        // Draw barrier
        if (this.barrierActive) {
            context.fillStyle = 'rgba(0, 150, 255, 0.3)';
            context.beginPath();
            context.arc(this.x + this.width / 2, this.y + this.height / 2, this.width * 0.8, 0, Math.PI * 2);
            context.fill();
        }

        // Draw player
        context.fillStyle = this.color;
        const centerX = this.x + this.width / 2;
        context.beginPath();
        context.moveTo(centerX, this.y);
        context.lineTo(centerX - this.width / 2, this.y + this.height);
        context.lineTo(centerX + this.width / 2, this.y + this.height);
        context.closePath();
        context.fill();
    }
    
    shoot() {
        if (this.shootCooldown <= 0) {
            const centerX = this.x + this.width / 2;
            if (this.multiShotActive) {
                this.game.playerProjectiles.push(new PlayerProjectile(this.game, centerX, this.y, 0)); // Straight
                this.game.playerProjectiles.push(new PlayerProjectile(this.game, centerX, this.y, -0.3)); // Left
                this.game.playerProjectiles.push(new PlayerProjectile(this.game, centerX, this.y, 0.3)); // Right
            } else {
                this.game.playerProjectiles.push(new PlayerProjectile(this.game, centerX, this.y));
            }
            this.shootCooldown = 300;
        }
    }

    activateBarrier() {
        this.barrierActive = true;
        this.barrierTimer = this.barrierDuration;
    }

    activateMultiShot() {
        this.multiShotActive = true;
        this.multiShotTimer = this.multiShotDuration;
    }
}

class Projectile {
    constructor(game, x, y) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.markedForDeletion = false;
    }
    update() {}
    draw(context) {}
}

class PlayerProjectile extends Projectile {
    constructor(game, x, y, angle = 0) {
        super(game, x, y);
        this.radius = 5;
        this.speed = 7;
        this.color = '#ffdd00';
        this.angle = angle;
    }
    update() {
        this.x += this.angle * this.speed;
        this.y -= this.speed;
        if (this.y < 0) this.markedForDeletion = true;
    }
    draw(context) {
        context.fillStyle = this.color;
        context.beginPath();
        context.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        context.fill();
    }
}

class EnemyProjectile extends Projectile {
    constructor(game, x, y, speedX = 0, speedY = 4) {
        super(game, x, y);
        this.radius = 6;
        this.speedX = speedX;
        this.speedY = speedY;
        this.color = 'magenta';
    }
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.y > this.game.height || this.x < 0 || this.x > this.game.width) this.markedForDeletion = true;
    }
    draw(context) {
        context.fillStyle = this.color;
        context.beginPath();
        context.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        context.fill();
    }
}

class Item {
    constructor(game, x, y) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.speed = 1.5;
        this.radius = 12;
        this.markedForDeletion = false;
        this.type = Math.random() < 0.5 ? 'barrier' : 'multishot';
        this.color = this.type === 'barrier' ? 'cyan' : 'lightgreen';
    }

    update() {
        this.y += this.speed;
        if (this.y > this.game.height) this.markedForDeletion = true;
    }

    draw(context) {
        context.fillStyle = this.color;
        context.beginPath();
        context.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = 'black';
        context.font = '12px sans-serif';
        context.textAlign = 'center';
        context.fillText(this.type === 'barrier' ? 'B' : 'M', this.x, this.y + 4);
    }
}

class Enemy {
    constructor(game) {
        this.game = game;
        this.width = 40;
        this.height = 40;
        this.x = Math.random() * (this.game.width - this.width);
        this.y = -this.height;
        this.markedForDeletion = false;
        this.scoreValue = 10;
        this.dropChance = 0.15;
    }

    update(deltaTime) {
        this.y += this.speed;
        if (this.y > this.game.height) this.markedForDeletion = true;
    }

    draw(context) {
        context.fillStyle = this.color;
        context.fillRect(this.x, this.y, this.width, this.height);
    }
}

class BasicEnemy extends Enemy {
    constructor(game) {
        super(game);
        this.speed = 2;
        this.color = '#00ff00';
    }
}

class ShooterEnemy extends Enemy {
    constructor(game) {
        super(game);
        this.color = '#ff9900';
        this.speed = 2;
        this.shootCooldown = Math.random() * 2000;
        this.shootInterval = 2000;
        this.scoreValue = 25;
        this.dropChance = 0.25;
    }

    update(deltaTime) {
        super.update(deltaTime);
        if (this.shootCooldown <= 0 && this.y > 0) {
            this.shoot();
            this.shootCooldown = this.shootInterval;
        } else {
            this.shootCooldown -= deltaTime;
        }
    }
    
    shoot() {
        this.game.enemyProjectiles.push(new EnemyProjectile(this.game, this.x + this.width / 2, this.y + this.height));
    }
}

class Boss extends Enemy {
    constructor(game) {
        super(game);
        this.width = 200;
        this.height = 150;
        this.x = this.game.width / 2 - this.width / 2;
        this.y = -this.height;
        this.speed = 2;
        this.color = 'darkred';
        this.maxHp = 500;
        this.hp = this.maxHp;
        this.scoreValue = 1000;

        this.arrived = false;
        this.attackCooldown = 0;
        this.attackInterval = 1000;
        this.attackPattern = 0;
    }

    update(deltaTime) {
        if (!this.arrived) {
            this.y += this.speed / 2;
            if (this.y >= 20) {
                this.y = 20;
                this.arrived = true;
            }
            return;
        }

        this.x += this.speed;
        if (this.x <= 0 || this.x >= this.game.width - this.width) {
            this.speed *= -1;
        }

        if (this.attackCooldown <= 0) {
            this.chooseAttack();
            this.attackCooldown = this.attackInterval;
        } else {
            this.attackCooldown -= deltaTime;
        }
    }

    chooseAttack() {
        const pattern = Math.floor(Math.random() * 2);
        if (pattern === 0) this.spreadShot();
        else this.targetedShot();
    }

    spreadShot() {
        const centerX = this.x + this.width / 2;
        const y = this.y + this.height;
        for (let i = 0; i < 5; i++) {
            const angle = (i - 2) * 0.2;
            const speedY = 4 * Math.cos(angle);
            const speedX = 4 * Math.sin(angle);
            this.game.enemyProjectiles.push(new EnemyProjectile(this.game, centerX, y, speedX, speedY));
        }
    }

    targetedShot() {
        const centerX = this.x + this.width / 2;
        const y = this.y + this.height;
        const dx = (this.game.player.x + this.game.player.width / 2) - centerX;
        const dy = (this.game.player.y + this.game.player.height / 2) - y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const speedX = (dx / dist) * 4;
        const speedY = (dy / dist) * 4;
        this.game.enemyProjectiles.push(new EnemyProjectile(this.game, centerX, y, speedX, speedY));
    }

    takeDamage(amount) {
        this.hp -= amount;
        if (this.hp <= 0) {
            this.markedForDeletion = true;
            this.game.score += this.scoreValue;
            this.game.gameClear = true;
        }
    }
}

// --- Main Game Class ---
class Game {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.input = new InputHandler(this);
        this.bossScoreTrigger = 500;
        this.init();

        this.enemyTimer = 0;
        this.enemyInterval = 1500;
    }

    init() {
        this.player = new Player(this);
        this.playerProjectiles = [];
        this.enemyProjectiles = [];
        this.enemies = [];
        this.items = [];
        this.boss = null;
        this.score = 0;
        this.gameOver = false;
        this.gameClear = false;
        this.bossMode = false;
        restartButton.style.display = 'none';
    }
    
    restart() {
        this.init();
        animate(0);
    }

    update(deltaTime) {
        if (this.gameOver || this.gameClear) return;

        // Check for boss trigger
        if (!this.bossMode && this.score >= this.bossScoreTrigger) {
            this.activateBossMode();
        }

        this.player.update(this.input, deltaTime);
        
        this.playerProjectiles.forEach(p => p.update());
        this.playerProjectiles = this.playerProjectiles.filter(p => !p.markedForDeletion);
        
        this.enemyProjectiles.forEach(p => p.update());
        this.enemyProjectiles = this.enemyProjectiles.filter(p => !p.markedForDeletion);
        
        this.items.forEach(i => i.update());
        this.items = this.items.filter(i => !i.markedForDeletion);

        if (this.bossMode && this.boss) {
            this.boss.update(deltaTime);
        } else {
            this.enemies.forEach(e => e.update(deltaTime));
            this.enemies = this.enemies.filter(e => !e.markedForDeletion);
            
            if (this.enemyTimer > this.enemyInterval) {
                if (Math.random() < 0.7) this.enemies.push(new BasicEnemy(this));
                else this.enemies.push(new ShooterEnemy(this));
                this.enemyTimer = 0;
            } else {
                this.enemyTimer += deltaTime;
            }
        }
        
        this.handleCollisions();
    }

    draw(context) {
        context.clearRect(0, 0, this.width, this.height);
        this.player.draw(context);
        this.playerProjectiles.forEach(p => p.draw(context));
        this.enemyProjectiles.forEach(p => p.draw(context));
        this.items.forEach(i => i.draw(context));
        
        if (this.bossMode && this.boss) {
            this.boss.draw(context);
        } else {
            this.enemies.forEach(e => e.draw(context));
        }

        this.drawUI(context);

        if (this.gameOver) this.drawGameOver(context);
        if (this.gameClear) this.drawGameClear(context);
    }
    
    drawUI(context) {
        context.fillStyle = 'white';
        context.font = '24px sans-serif';
        context.textAlign = 'left';
        context.fillText('Score: ' + this.score, 10, 30);
        
        let powerUpY = 70;
        if (this.player.barrierActive) {
            context.fillStyle = 'cyan';
            context.fillText(`Barrier: ${Math.ceil(this.player.barrierTimer / 1000)}s`, 10, powerUpY);
            powerUpY += 30;
        }
        if (this.player.multiShotActive) {
            context.fillStyle = 'lightgreen';
            context.fillText(`Multi-Shot: ${Math.ceil(this.player.multiShotTimer / 1000)}s`, 10, powerUpY);
        }

        if (this.bossMode && this.boss) {
            this.drawBossHP(context);
        }
    }
    
    drawBossHP(context) {
        const barWidth = this.width * 0.8;
        const barHeight = 20;
        const x = this.width / 2 - barWidth / 2;
        const y = 10;
        const currentHpWidth = (this.boss.hp / this.boss.maxHp) * barWidth;

        context.fillStyle = 'grey';
        context.fillRect(x, y, barWidth, barHeight);
        context.fillStyle = 'red';
        context.fillRect(x, y, currentHpWidth > 0 ? currentHpWidth : 0, barHeight);
    }
    
    drawGameOver(context) {
        context.fillStyle = 'rgba(0, 0, 0, 0.7)';
        context.fillRect(0, 0, this.width, this.height);
        context.fillStyle = 'white';
        context.font = '60px sans-serif';
        context.textAlign = 'center';
        context.fillText('GAME OVER', this.width / 2, this.height / 2);
        context.font = '24px sans-serif';
        context.fillText('Final Score: ' + this.score, this.width / 2, this.height / 2 + 50);
        restartButton.style.display = 'block';
    }

    drawGameClear(context) {
        context.fillStyle = 'rgba(0, 50, 100, 0.7)';
        context.fillRect(0, 0, this.width, this.height);
        context.fillStyle = 'white';
        context.font = '60px sans-serif';
        context.textAlign = 'center';
        context.fillText('GAME CLEAR!', this.width / 2, this.height / 2);
        context.font = '24px sans-serif';
        context.fillText('Final Score: ' + this.score, this.width / 2, this.height / 2 + 50);
        restartButton.style.display = 'block';
    }

    activateBossMode() {
        this.bossMode = true;
        this.enemies = [];
        this.items = [];
        this.boss = new Boss(this);
    }

    handleCollisions() {
        // Player Projectile -> Enemy / Boss
        this.playerProjectiles.forEach(p => {
            if (this.bossMode && this.boss) {
                if(this.checkCollision(p, this.boss)) {
                    p.markedForDeletion = true;
                    this.boss.takeDamage(10);
                }
            } else {
                this.enemies.forEach(e => {
                    if (this.checkCollision(p, e)) {
                        p.markedForDeletion = true;
                        e.markedForDeletion = true;
                        this.score += e.scoreValue;
                        if (Math.random() < e.dropChance) {
                            this.items.push(new Item(this, e.x + e.width / 2, e.y + e.height / 2));
                        }
                    }
                });
            }
        });

        // Player -> Item
        this.items.forEach(item => {
            if (this.checkCollision(this.player, item)) {
                item.markedForDeletion = true;
                if (item.type === 'barrier') this.player.activateBarrier();
                if (item.type === 'multishot') this.player.activateMultiShot();
            }
        });

        if (this.player.barrierActive) return;

        // Enemy/Boss Projectile -> Player
        this.enemyProjectiles.forEach(p => {
             if (this.checkCollision(p, this.player)) {
                p.markedForDeletion = true;
                this.gameOver = true;
            }
        });

        // Player -> Enemy/Boss
        if (this.bossMode && this.boss) {
            if (this.checkCollision(this.player, this.boss)) {
                this.gameOver = true;
            }
        } else {
            this.enemies.forEach(e => {
                if (this.checkCollision(this.player, e)) {
                    e.markedForDeletion = true;
                    this.gameOver = true;
                }
            });
        }
    }

    checkCollision(a, b) {
        const aIsCircle = !!a.radius;
        const bIsCircle = !!b.radius;

        if (aIsCircle && !bIsCircle) { // A=Circle, B=Rect
            let testX = a.x;
            let testY = a.y;
            if (a.x < b.x) testX = b.x;
            else if (a.x > b.x + b.width) testX = b.x + b.width;
            if (a.y < b.y) testY = b.y;
            else if (a.y > b.y + b.height) testY = b.y + b.height;
            const distX = a.x - testX;
            const distY = a.y - testY;
            return (distX * distX + distY * distY) <= a.radius * a.radius;
        }
        if (!aIsCircle && bIsCircle) { // A=Rect, B=Circle
            return this.checkCollision(b, a);
        }
        if (aIsCircle && bIsCircle) { // A=Circle, B=Circle
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            return distance < a.radius + b.radius;
        }
        
        return (
            a.x < b.x + b.width &&
            a.x + a.width > b.x &&
            a.y < b.y + b.height &&
            a.height + a.y > b.y
        );
    }
}

// --- Main Execution ---
const game = new Game(CANVAS_WIDTH, CANVAS_HEIGHT);
let lastTime = 0;

function animate(timeStamp) {
    if (!game) return;
    const deltaTime = timeStamp - lastTime;
    lastTime = timeStamp;

    game.update(deltaTime);
    game.draw(ctx);
    
    if (!game.gameOver && !game.gameClear) {
        requestAnimationFrame(animate);
    }
}

restartButton.addEventListener('click', () => {
    game.restart();
});

animate(0);
