/**
 * 飛機戰鬥遊戲 (Advanced Version)
 * 新增：多樣化武器、道具系統、Boss 戰
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const pauseMenu = document.getElementById('pause-menu');
const resumeButton = document.getElementById('resumeButton');
const restartGameButton = document.getElementById('restartGameButton');
const shopButton = document.getElementById('shopButton'); // 新增商店按鈕

const shopMenu = document.getElementById('shop-menu'); // 新增商店選單
const weaponList = document.getElementById('weapon-list'); // 新增武器列表容器
const closeShopButton = document.getElementById('closeShopButton'); // 新增關閉商店按鈕

// --- 常數與設定 ---
const PLAYER_EMOJI = '✈️';
const ENEMY_EMOJIS = ['👾', '👽', '🤖', '👻', '🐙'];
const BOSS_EMOJI = '👹'; // Boss 顯示圖示
const POWERUP_EMOJI = '🎁';
const PLAYER_SIZE = 50;
const ENEMY_SIZE = 40;
const BOSS_SIZE = 100;
const BULLET_WIDTH = 5;
const BULLET_HEIGHT = 15;
const POWERUP_SIZE = 30;

// 武器類型
const WEAPON_TYPES = {
    NORMAL: 'NORMAL',
    SPREAD: 'SPREAD', // 三叉發射
    RAPID: 'RAPID',   // 極速射擊
    MEGA: 'MEGA',     // 巨型重砲
    CIRCLE: 'CIRCLE', // 八方環射
    BACK: 'BACK'      // 前後夾擊
};

// 武器商店項目
const WEAPON_SHOP_ITEMS = [
    { type: WEAPON_TYPES.SPREAD, name: '三叉彈', description: '同時發射三發子彈，火力覆蓋更廣。', cost: 500 },
    { type: WEAPON_TYPES.RAPID, name: '極速射擊', description: '大幅提升射速，瞬間傾瀉大量子彈。', cost: 750 },
    { type: WEAPON_TYPES.MEGA, name: '巨型重砲', description: '發射巨大且高傷害的子彈，穿透力強。', cost: 1200 },
    { type: WEAPON_TYPES.CIRCLE, name: '八方環射', description: '向四面八方發射子彈，清除周圍敵人。', cost: 1500 },
    { type: WEAPON_TYPES.BACK, name: '前後夾擊', description: '同時向前和向後發射子彈，攻守兼備。', cost: 1000 }
];

// --- 類別定義 ---

class Bullet {
    constructor(x, y, angle = 0, speed = 7, color = '#ffdd00', width = BULLET_WIDTH, height = BULLET_HEIGHT) {
        this.x = x;
        this.y = y;
        this.angle = angle; // 弧度
        this.speed = speed;
        this.width = width;
        this.height = height;
        this.color = color;
    }

    update() {
        this.x += Math.sin(this.angle) * this.speed;
        this.y -= Math.cos(this.angle) * this.speed;
        return this.y + this.height > 0 && this.x > 0 && this.x < canvas.width;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        ctx.restore();
    }
}

class EnemyBullet extends Bullet {
    constructor(x, y, angle = 0) {
        super(x, y, angle, 2.5, '#ff4d4d'); // 難度調降：子彈飛得更慢 (原為 4)
    }
    update() {
        this.x += Math.sin(this.angle) * this.speed;
        this.y += Math.cos(this.angle) * this.speed; // 向下飛
        return this.y < canvas.height && this.x > 0 && this.x < canvas.width;
    }
}

class PowerUp {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.speed = 2;
        this.size = POWERUP_SIZE;
        this.emoji = POWERUP_EMOJI;
        this.angle = 0; // 用於呼吸效果
    }
    update() {
        this.y += this.speed;
        this.angle += 0.05; // 每一幀增加角度
        return this.y < canvas.height;
    }
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // 呼吸縮放效果 (1.0 到 1.2 倍)
        const scale = 1 + Math.sin(this.angle) * 0.15;
        ctx.scale(scale, scale);

        // 繪製背景光暈
        ctx.beginPath();
        ctx.arc(0, 0, this.size / 2 + 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(77, 148, 255, 0.3)'; // 藍色半透明光
        ctx.fill();
        
        // 增加發光陰影
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#4d94ff';

        // 繪製 Emoji
        ctx.font = '25px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.emoji, 0, 0);
        
        ctx.restore();
    }
}

class Enemy {
    constructor(canvasWidth, speed) {
        this.width = ENEMY_SIZE;
        this.height = ENEMY_SIZE;
        this.x = Math.random() * (canvasWidth - this.width) + this.width / 2;
        this.y = -this.height;
        this.speed = speed;
        this.emoji = ENEMY_EMOJIS[Math.floor(Math.random() * ENEMY_EMOJIS.length)];
    }
    update() {
        this.y += this.speed;
        return this.y < canvas.height;
    }
    draw(ctx) {
        ctx.font = '35px serif';
        ctx.fillText(this.emoji, this.x - this.width / 2, this.y + this.height / 2);
    }
}

class Boss {
    constructor(canvasWidth, bossCounter = 0) {
        this.width = BOSS_SIZE;
        this.height = BOSS_SIZE;
        this.x = canvasWidth / 2;
        this.y = -this.height;

        // Scale properties based on bossCounter
        const baseHp = 25;
        const hpScaleFactor = 1.2; // Each boss has 1.2x HP of the previous one
        this.maxHp = Math.floor(baseHp * Math.pow(hpScaleFactor, bossCounter));
        this.hp = this.maxHp;

        const baseSpeedX = 1.5;
        const speedScaleFactor = 0.1; // Increase speed by 0.1 per boss
        this.speedX = baseSpeedX + (bossCounter * speedScaleFactor);

        const baseFireInterval = 2500;
        const fireIntervalDecrease = 150; // Decrease interval by 150ms per boss
        this.fireInterval = Math.max(800, baseFireInterval - (bossCounter * fireIntervalDecrease)); // Minimum interval of 800ms

        this.targetY = 80;
        this.lastFireTime = 0;
        this.emoji = BOSS_EMOJI;
    }

    update() {
        // 進場
        if (this.y < this.targetY) {
            this.y += 2;
        } else {
            // 左右移動
            this.x += this.speedX;
            if (this.x < this.width / 2 || this.x > canvas.width - this.width / 2) {
                this.speedX *= -1;
            }
        }
        return this.hp > 0;
    }

    draw(ctx) {
        ctx.font = '80px serif';
        ctx.fillText(this.emoji, this.x - this.width / 2, this.y + this.height / 2);
        
        // 繪製 Boss 血量條
        const barWidth = 200;
        const barHeight = 10;
        const x = this.x - barWidth / 2;
        const y = this.y - this.height / 2 - 20;
        
        ctx.fillStyle = '#333';
        ctx.fillRect(x, y, barWidth, barHeight);
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(x, y, (this.hp / this.maxHp) * barWidth, barHeight);
    }

    shouldFire() {
        const now = Date.now();
        if (this.y >= this.targetY && now - this.lastFireTime > this.fireInterval) {
            this.lastFireTime = now;
            return true;
        }
        return false;
    }
}

class Player {
    constructor(canvas) {
        this.canvas = canvas;
        this.width = PLAYER_SIZE;
        this.height = PLAYER_SIZE;
        this.x = canvas.width / 2;
        this.y = canvas.height - 60;
        this.emoji = PLAYER_EMOJI;
        this.weaponType = WEAPON_TYPES.NORMAL;
        this.weaponEndTime = 0;
        this.isPermanent = false; // 新增：紀錄是否為永久武器
        this.ownedWeapons = [WEAPON_TYPES.NORMAL]; // 玩家擁有的武器列表
    }

    update(mouseX) {
        const halfWidth = this.width / 2;
        if (mouseX < halfWidth) this.x = halfWidth;
        else if (mouseX > this.canvas.width - halfWidth) this.x = this.canvas.width - halfWidth;
        else this.x = mouseX;

        // 檢查武器時效 (若非永久且過期，則恢復普通武器)
        if (!this.isPermanent && this.weaponType !== WEAPON_TYPES.NORMAL && Date.now() > this.weaponEndTime) {
            this.weaponType = WEAPON_TYPES.NORMAL;
        }
    }

    draw(ctx) {
        ctx.font = '40px serif';
        ctx.fillText(this.emoji, this.x - this.width / 2, this.y + this.height / 2 - 10);
        
        // 顯示當前武器狀態
        if (this.weaponType !== WEAPON_TYPES.NORMAL) {
            ctx.fillStyle = this.isPermanent ? '#ffdd00' : '#4d94ff'; // 永久武器顯示金色
            ctx.font = 'bold 14px Arial';
            ctx.fillText(this.weaponType + (this.isPermanent ? " [PERMANENT]" : "!"), this.x - 40, this.y + 35);
        }
    }

    equipWeapon(weaponType) {
        if (this.ownedWeapons.includes(weaponType)) {
            this.weaponType = weaponType;
            this.isPermanent = true; // 從商店購買的武器視為永久
            this.weaponEndTime = Infinity;
            return true;
        }
        return false;
    }
}

// --- 遊戲引擎 ---

class Game {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.player = new Player(canvas);
        this.bullets = [];
        this.enemyBullets = [];
        this.enemies = [];
        this.powerUps = [];
        this.boss = null;
        this.score = 0;
        this.level = 1;
        this.gameOver = false;
        this.isPaused = false; // 新增：遊戲是否暫停
        this.isShopOpen = false; // 新增：商店是否開啟
        this.mouseX = canvas.width / 2;
        this.enemySpawnTimer = null;
        this.lastFireTime = 0;
        this.nextBossScore = 500;
        this.bossCounter = 0;
        this.showEscHint = true; // 新增：是否顯示 Esc 提示
        
        // 新增：特效計時器
        this.screenShakeTime = 0;
        this.victoryMsgTimer = 0;
        this.animationFrameId = null; // 新增：用於儲存 requestAnimationFrame ID
        
        this.initEvents();
    }

    initEvents() {
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
        });

        window.addEventListener('keydown', (e) => {
            if (this.gameOver) {
                if (e.code === 'Space') this.restart();
                return;
            }
            if (e.code === 'Space') this.fire();
            if (e.code === 'Escape') { // 按下 Esc 鍵暫停/繼續
                if (this.isShopOpen) { // 如果商店開著，先關閉商店
                    this.closeShop();
                } else {
                    this.togglePause();
                }
            }
        });

        // 暫停選單按鈕事件
        resumeButton.addEventListener('click', () => this.togglePause());
        restartGameButton.addEventListener('click', () => this.restart());
        shopButton.addEventListener('click', () => this.openShop());

        // 商店選單按鈕事件
        closeShopButton.addEventListener('click', () => this.closeShop());
    }

    fire() {
        if (this.isPaused || this.isShopOpen) return; // 暫停或商店開啟時不能射擊
        const now = Date.now();
        let interval = 300;
        if (this.player.weaponType === WEAPON_TYPES.RAPID) interval = 100;
        
        if (now - this.lastFireTime < interval) return;
        this.lastFireTime = now;

        const px = this.player.x;
        const py = this.player.y - this.player.height / 2;

        switch (this.player.weaponType) {
            case WEAPON_TYPES.SPREAD:
                // 三叉彈
                this.bullets.push(new Bullet(px, py, -0.35));
                this.bullets.push(new Bullet(px, py, 0));
                this.bullets.push(new Bullet(px, py, 0.35));
                break;
            case WEAPON_TYPES.MEGA:
                // 巨型重砲：四倍寬、三倍長、震撼的橘金色
                this.bullets.push(new Bullet(px, py, 0, 5, '#ffaa00', BULLET_WIDTH * 4, BULLET_HEIGHT * 3));
                break;
            case WEAPON_TYPES.CIRCLE:
                // 八方環射：每 45 度發射一顆
                for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
                    this.bullets.push(new Bullet(px, py, a));
                }
                break;
            case WEAPON_TYPES.BACK:
                // 前後夾擊
                this.bullets.push(new Bullet(px, py, Math.PI));
                this.bullets.push(new Bullet(px, py, 0));
                break;
            default:
                // 普通或極速：單顆
                this.bullets.push(new Bullet(px, py, 0));
                break;
        }
    }

    spawnEnemy() {
        if (this.gameOver || this.isPaused || this.isShopOpen) return; // 暫停或商店開啟時不產生小兵
        
        // Boss 戰期間不產生小兵
        if (!this.boss) {
            const currentSpeed = 2 + (this.level - 1) * 0.1;
            this.enemies.push(new Enemy(this.canvas.width, currentSpeed));
        }

        const nextSpawn = 2000;
        this.enemySpawnTimer = setTimeout(() => this.spawnEnemy(), nextSpawn);
    }

    update() {
        if (this.gameOver || this.isPaused || this.isShopOpen) return;

        this.player.update(this.mouseX);
        this.bullets = this.bullets.filter(b => b.update());
        this.enemyBullets = this.enemyBullets.filter(eb => eb.update());
        this.powerUps = this.powerUps.filter(p => p.update());

        // 檢查 Boss 出現 (每 5 等級)
        // 確保不是在 Boss 戰中，且等級是 5 的倍數，且不是 0 級，且這個等級還沒有出現過 Boss
        if (!this.boss && this.level % 5 === 0 && this.level > 0 && this.level !== this.lastBossLevel) {
            this.boss = new Boss(this.canvas.width, this.bossCounter);
            this.lastBossLevel = this.level; // 記錄這次 Boss 出現的等級
            // 清除所有小兵，為 Boss 戰清場
            this.enemies = [];
            // 停止生成小兵 (spawnEnemy 函數已經有 this.boss 的檢查)
        }

        // 更新 Boss
        if (this.boss) {
            if (!this.boss.update()) {
                // Boss 被消滅！
                this.score += 200;
                // this.nextBossScore += 1000; // 不再需要，因為 Boss 出現由等級控制
                this.boss = null;
                this.bossCounter++;
                
                // 特效觸發
                this.screenShakeTime = 30; // 震動 30 幀
                this.victoryMsgTimer = 120; // 顯示勝利字樣 120 幀
                
                // 永久武器獎勵
                this.applyPowerUp(true); 
            } else if (this.boss.shouldFire()) {
                // Boss 發射散彈攻擊 (難度調降：五向彈改為三向彈)
                for (let a = -0.4; a <= 0.41; a += 0.4) {
                    this.enemyBullets.push(new EnemyBullet(this.boss.x, this.boss.y + 20, a));
                }
            }
        }

        // 更新敵人
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            if (!enemy.update()) {
                this.endGame(); 
                return;
            }

            // 碰撞玩家
            if (this.checkCollision(enemy, this.player, 10)) {
                this.endGame();
                return;
            }

            // 碰撞子彈
            for (let j = this.bullets.length - 1; j >= 0; j--) {
                const bullet = this.bullets[j];
                if (this.checkCollision(enemy, bullet, 0)) { // 調整碰撞偵測，使子彈更容易擊中敵人
                    // 擊中敵人，有機率掉落道具
                    if (Math.random() < 0.2) {
                        this.powerUps.push(new PowerUp(enemy.x, enemy.y));
                    }
                    this.enemies.splice(i, 1);
                    this.bullets.splice(j, 1);
                    this.score += 10;
                    this.level = Math.floor(this.score / 100) + 1;
                    break;
                }
            }
        }

        // 檢查 Boss 與玩家、子彈的碰撞
        if (this.boss) {
            // Boss 碰撞玩家
            if (this.checkCollision(this.boss, this.player, 20)) {
                this.endGame();
                return;
            }
            // 子彈擊中 Boss
            for (let j = this.bullets.length - 1; j >= 0; j--) {
                const bullet = this.bullets[j];
                if (this.checkCollision(this.boss, bullet, 10)) {
                    this.boss.hp--;
                    this.bullets.splice(j, 1);
                }
            }
        }

        // 敵人子彈擊中玩家
        for (let eb of this.enemyBullets) {
            if (this.checkCollision(eb, this.player, 5)) {
                this.endGame();
                return;
            }
        }

        // 道具與玩家碰撞
        for (let k = this.powerUps.length - 1; k >= 0; k--) {
            const p = this.powerUps[k];
            if (this.checkCollision(p, this.player, 5)) {
                this.applyPowerUp();
                this.powerUps.splice(k, 1);
            }
        }
    }

    checkCollision(obj1, obj2, padding = 0) {
        const dx = obj1.x - obj2.x;
        const dy = obj1.y - obj2.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // Calculate a more representative size for collision
        const getSize = (obj) => {
            if (obj.width && obj.height) {
                return (obj.width + obj.height) / 2; // Average of width and height
            }
            return obj.width || obj.size || 5;
        };

        const size1 = getSize(obj1);
        const size2 = getSize(obj2);

        return distance < (size1 + size2) / 2 - padding;
    }

    applyPowerUp(isPermanent = false) {
        // 取得所有強化武器 (排除 NORMAL)
        const allTypes = Object.values(WEAPON_TYPES).filter(t => t !== WEAPON_TYPES.NORMAL);
        const basicTypes = [WEAPON_TYPES.SPREAD, WEAPON_TYPES.RAPID];
        
        // 調整：Boss 獎勵變回基本穩定型 (三叉/極速)
        // 普通掉落則變為所有 5 種強力武器 (限時 10 秒)
        const pool = isPermanent ? basicTypes : allTypes;
        
        this.player.weaponType = pool[Math.floor(Math.random() * pool.length)];
        this.player.isPermanent = isPermanent;
        this.player.weaponEndTime = isPermanent ? Infinity : Date.now() + 10000; // 持續 10 秒
        
        // 如果是永久武器，則加入玩家已擁有的武器列表
        if (isPermanent && !this.player.ownedWeapons.includes(this.player.weaponType)) {
            this.player.ownedWeapons.push(this.player.weaponType);
        }
    }

    draw() {
        this.ctx.save();
        
        // 處理螢幕震動
        if (this.screenShakeTime > 0) {
            const shakeX = (Math.random() - 0.5) * 15;
            const shakeY = (Math.random() - 0.5) * 15;
            this.ctx.translate(shakeX, shakeY);
            this.screenShakeTime--;
        }

        this.ctx.clearRect(-20, -20, this.canvas.width + 40, this.canvas.height + 40);

        this.player.draw(this.ctx);
        this.bullets.forEach(b => b.draw(this.ctx));
        this.enemyBullets.forEach(eb => eb.draw(this.ctx));
        this.enemies.forEach(e => e.draw(this.ctx));
        this.powerUps.forEach(p => p.draw(this.ctx));
        if (this.boss) this.boss.draw(this.ctx);

        this.ctx.restore(); // 結束震動影響
        
        this.drawUI();
        
        // 繪製勝利特效字樣
        if (this.victoryMsgTimer > 0) {
            this.drawVictoryMessage();
            this.victoryMsgTimer--;
        }

        if (this.gameOver) this.drawGameOver();
    }

    drawVictoryMessage() {
        this.ctx.save();
        this.ctx.fillStyle = '#ffdd00';
        this.ctx.font = 'bold 60px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = '#ffaa00';
        this.ctx.fillText("BOSS DEFEATED!", this.canvas.width / 2, this.canvas.height / 2);
        this.ctx.font = '24px Arial';
        this.ctx.fillText("Permanent Weapon Unlocked!", this.canvas.width / 2, this.canvas.height / 2 + 50);
        this.ctx.restore();
    }

    drawUI() {
        this.ctx.fillStyle = 'white';
        this.ctx.font = '20px Arial';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`分數: ${this.score}`, 10, 30);
        this.ctx.fillText(`等級: ${this.level}`, 10, 60);
        this.ctx.fillText(`武器: ${this.player.weaponType}`, 10, 90); // 顯示當前武器
        
        if (this.boss) {
            this.ctx.fillStyle = '#ff4d4d';
            this.ctx.textAlign = 'center';
            this.ctx.fillText("BOSS APPEARED!", this.canvas.width / 2, 30);
        }

        // 顯示 Esc 鍵提示
        if (this.showEscHint && !this.isPaused && !this.isShopOpen && !this.gameOver) {
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            this.ctx.font = '18px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('按下 Esc 鍵開啟選單', this.canvas.width / 2, this.canvas.height - 20);
        }
    }

    drawGameOver() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.fillStyle = 'white';
        this.ctx.font = 'bold 50px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('遊戲結束', this.canvas.width / 2, this.canvas.height / 2 - 20);
        this.ctx.font = '24px Arial';
        this.ctx.fillText(`最終分數: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2 + 30);
        this.ctx.fillText('按空白鍵重新開始', this.canvas.width / 2, this.canvas.height / 2 + 70);
    }

    endGame() {
        this.gameOver = true;
        clearTimeout(this.enemySpawnTimer);
        if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId); // 遊戲結束時取消動畫幀
    }

    restart() {
        this.player = new Player(this.canvas);
        this.bullets = [];
        this.enemyBullets = [];
        this.enemies = [];
        this.powerUps = [];
        this.boss = null;
        this.score = 0;
        this.level = 1;
        this.nextBossScore = 500;
        this.bossCounter = 0;
        this.gameOver = false;
        this.isPaused = false; // 重置暫停狀態
        this.isShopOpen = false; // 重置商店狀態
        this.showEscHint = true; // 重置 Esc 提示狀態
        pauseMenu.classList.add('hidden'); // 隱藏暫停選單
        shopMenu.classList.add('hidden'); // 隱藏商店選單
        clearTimeout(this.enemySpawnTimer);
        if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId); // 重新開始前取消動畫幀
        this.spawnEnemy();
        this.loop();
    }

    togglePause() {
        if (this.gameOver) return;
        this.isPaused = !this.isPaused;
        if (this.isPaused) {
            pauseMenu.classList.remove('hidden');
            this.showEscHint = false; // 暫停時隱藏 Esc 提示
            clearTimeout(this.enemySpawnTimer); // 暫停時停止生成敵人
        } else {
            pauseMenu.classList.add('hidden');
            this.showEscHint = true; // 恢復時顯示 Esc 提示
            this.spawnEnemy(); // 恢復時重新開始生成敵人
        }
    }

    openShop() {
        if (this.gameOver) return;
        this.isPaused = true; // 開啟商店時也視為暫停
        this.isShopOpen = true;
        this.showEscHint = false; // 開啟商店時隱藏 Esc 提示
        pauseMenu.classList.add('hidden'); // 隱藏暫停選單
        shopMenu.classList.remove('hidden'); // 顯示商店選單
        this.populateShop(); // 填充商店內容
        clearTimeout(this.enemySpawnTimer); // 暫停時停止生成敵人
    }

    closeShop() {
        this.isShopOpen = false;
        shopMenu.classList.add('hidden'); // 隱藏商店選單
        this.showEscHint = true; // 關閉商店時顯示 Esc 提示
        this.togglePause(); // 返回遊戲 (會自動處理 isPaused 和敵人生成)
    }

    populateShop() {
        weaponList.innerHTML = ''; // 清空現有列表
        WEAPON_SHOP_ITEMS.forEach(item => {
            const weaponItemDiv = document.createElement('div');
            weaponItemDiv.classList.add('weapon-item');
            
            const isOwned = this.player.ownedWeapons.includes(item.type);
            if (isOwned) {
                weaponItemDiv.classList.add('owned');
            }

            weaponItemDiv.innerHTML = `
                <div class="weapon-info">
                    <h3>${item.name}</h3>
                    <p>${item.description}</p>
                </div>
                <span class="weapon-price">${item.cost} 分</span>
                <button class="buy-button" data-weapon-type="${item.type}" ${isOwned ? 'disabled' : ''}>
                    ${isOwned ? '已擁有' : '購買'}
                </button>
            `;
            weaponList.appendChild(weaponItemDiv);

            const buyButton = weaponItemDiv.querySelector('.buy-button');
            if (!isOwned) { // 只有未擁有的武器才能點擊購買
                buyButton.addEventListener('click', () => this.buyWeapon(item.type));
            }
        });
    }

    buyWeapon(weaponType) {
        const weapon = WEAPON_SHOP_ITEMS.find(item => item.type === weaponType);
        if (!weapon) return;

        if (this.score >= weapon.cost) {
            this.score -= weapon.cost;
            this.player.ownedWeapons.push(weaponType);
            this.player.equipWeapon(weaponType); // 購買後立即裝備
            this.populateShop(); // 更新商店顯示
            // 可以添加一個購買成功的提示
        } else {
            // 可以添加一個分數不足的提示
            alert('分數不足，無法購買！');
        }
    }

    loop() {
        if (!this.gameOver && !this.isPaused && !this.isShopOpen) { // 只有在遊戲運行時才更新
            this.update();
        }
        this.draw(); // 即使在暫停時也始終繪製，以顯示選單
        this.animationFrameId = requestAnimationFrame(() => this.loop()); // 始終請求下一幀
    }

    start() {
        clearTimeout(this.enemySpawnTimer); // 確保清除任何舊的敵人生成計時器
        if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId); // 確保清除任何舊的動畫幀
        this.spawnEnemy();
        this.loop();
    }
}

const game = new Game(canvas, ctx);
game.start();


