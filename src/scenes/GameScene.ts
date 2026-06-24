import Phaser from 'phaser';
import Player from '../entities/Player';
import Enemy from '../entities/Enemy';
import Projectile from '../entities/Projectile';
import HUD from '../ui/HUD';
import FloatingText from '../ui/FloatingText';
import LevelUpPanel from '../ui/LevelUpPanel';
import WaveSystem from '../systems/WaveSystem';
import UpgradeSystem from '../systems/UpgradeSystem';
import IceShard from '../skills/IceShard';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  ENEMY_BASE_SPEED,
  ENEMY_BASE_HP,
  ENEMY_DAMAGE,
  ENEMY_EXPERIENCE,
  PLAYER_ATTACK_INTERVAL,
  BOSS_HP_MULTIPLIER,
  BOSS_SPEED,
  BOSS_DAMAGE,
  BOSS_COLOR,
  LOOT_DROP_CHANCE,
  EXP_ORB_SPEED,
  EXP_ORB_COLOR,
  SCREEN_SHAKE_INTENSITY,
  SCREEN_SHAKE_DURATION,
} from '../utils/constants';

/**
 * GameScene - 主游戏场景
 * 管理所有游戏实体、物理碰撞、游戏循环
 */
export default class GameScene extends Phaser.Scene {
  // ===== 实体 =====
  private player!: Player;
  private enemies: Enemy[] = [];
  private expOrbs: Phaser.Physics.Arcade.Sprite[] = [];
  private chests: Phaser.Physics.Arcade.Sprite[] = [];

  // ===== 系统 =====
  private waveSystem!: WaveSystem;
  private upgradeSystem!: UpgradeSystem;

  // ===== UI =====
  private hud!: HUD;
  private floatingText!: FloatingText;
  private levelUpPanel!: LevelUpPanel;

  // ===== 地图 =====
  private mapWidth: number = 4000;
  private mapHeight: number = 4000;
  private mapGraphics!: Phaser.GameObjects.Graphics;

  // ===== 战斗 =====
  private attackTimer: number = 0;
  private attackInterval: number = PLAYER_ATTACK_INTERVAL;
  private survivalTime: number = 0;

  // ===== 游戏状态 =====
  private isPaused: boolean = false;
  private gameOver: boolean = false;
  private gameOverText!: Phaser.GameObjects.Text;
  private restartText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    // 初始化游戏状态
    this.gameOver = false;
    this.isPaused = false;
    this.survivalTime = 0;
    this.attackTimer = 0;
    this.enemies = [];
    this.expOrbs = [];
    this.chests = [];

    // === 创建地图 ===
    this.createMap();

    // === 创建玩家 ===
    this.player = new Player(this, 0, 0);

    // === 设置摄像机 ===
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.setBounds(
      -this.mapWidth / 2, -this.mapHeight / 2,
      this.mapWidth, this.mapHeight
    );
    this.cameras.main.setZoom(1);

    // === 暗角Vignette覆盖层 ===
    this.createVignette();

    // === 初始化系统 ===
    this.waveSystem = new WaveSystem(this);
    this.waveSystem.onSpawnEnemy = (x, y, isBoss) => this.spawnEnemy(x, y, isBoss);
    this.waveSystem.onBossWarning = () => this.hud.showBossWarning();

    this.upgradeSystem = new UpgradeSystem(this);

    // === 初始化UI ===
    this.hud = new HUD(this);
    this.floatingText = new FloatingText(this);
    this.levelUpPanel = new LevelUpPanel(this);
    this.levelUpPanel.setSkills(this.upgradeSystem.getSkillConfigs());

    // === 设置碰撞 ===
    this.setupCollisions();

    // === 监听技能命中事件 ===
    this.events.on('skill-hit', (target: Enemy, damage: number) => {
      this.onEnemyHit(target, damage, false);
    });

    // === 按键监听 ===
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-R', () => {
        if (this.gameOver) this.restartGame();
      });
    }

    // === 游戏结束UI（预先创建隐藏） ===
    this.gameOverText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 50, '', {
      fontSize: '48px',
      color: '#ff0000',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(300).setVisible(false);

    this.restartText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 40, '', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'Arial',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(300).setVisible(false);

    // === 背景音乐风格的定时器（节奏感） ===
    this.createBackgroundDecoration();
  }

  /** 创建程序生成地图 */
  private createMap(): void {
    this.mapGraphics = this.add.graphics();
    this.mapGraphics.setDepth(-1);

    // 绘制网格背景
    this.mapGraphics.lineStyle(1, 0x2a2a4a, 0.3);
    const gridSize = 80;
    const halfW = this.mapWidth / 2;
    const halfH = this.mapHeight / 2;

    for (let x = -halfW; x <= halfW; x += gridSize) {
      this.mapGraphics.lineBetween(x, -halfH, x, halfH);
    }
    for (let y = -halfH; y <= halfH; y += gridSize) {
      this.mapGraphics.lineBetween(-halfW, y, halfW, y);
    }

    // 随机装饰块
    for (let i = 0; i < 200; i++) {
      const rx = Phaser.Math.Between(-halfW + 100, halfW - 100);
      const ry = Phaser.Math.Between(-halfH + 100, halfH - 100);
      const size = Phaser.Math.Between(20, 60);

      // 避免在出生点附近生成
      if (Math.abs(rx) < 100 && Math.abs(ry) < 100) continue;

      this.mapGraphics.fillStyle(0x2a2a3a, 0.5);
      this.mapGraphics.fillRect(rx, ry, size, size);
    }
  }

  /** 背景装饰（动态光点） */
  private createBackgroundDecoration(): void {
    for (let i = 0; i < 30; i++) {
      const x = Phaser.Math.Between(-this.mapWidth / 2, this.mapWidth / 2);
      const y = Phaser.Math.Between(-this.mapHeight / 2, this.mapHeight / 2);
      const dot = this.add.circle(x, y, Phaser.Math.Between(1, 3), 0x4444aa, 0.3);
      dot.setDepth(-0.5);

      this.tweens.add({
        targets: dot,
        alpha: { from: 0.1, to: 0.5 },
        duration: Phaser.Math.Between(1000, 3000),
        yoyo: true,
        repeat: -1,
      });
    }
  }

  /** 创建暗角Vignette覆盖层（营造氛围） */
  private createVignette(): void {
    // 使用4个半透明渐变矩形模拟暗角效果
    const vg = this.add.graphics().setScrollFactor(0).setDepth(90);
    const w = GAME_WIDTH;
    const h = GAME_HEIGHT;
    const edge = 120; // 暗角宽度

    // 上
    vg.fillStyle(0x000000, 0.6);
    vg.fillRect(0, 0, w, edge);
    // 下
    vg.fillRect(0, h - edge, w, edge);
    // 左
    vg.fillRect(0, 0, edge, h);
    // 右
    vg.fillRect(w - edge, 0, edge, h);
  }

  /** 设置物理碰撞 */
  private setupCollisions(): void {
    // 碰撞在update中手动处理以提升性能
    // 因为对象池动态创建/回收，使用组碰撞可能不够灵活
  }

  /** 生成敌人 */
  spawnEnemy(x: number, y: number, isBoss: boolean = false): Enemy | null {
    const enemy = new Enemy(this, x, y, isBoss);

    if (isBoss) {
      const bossMultiplier = BOSS_HP_MULTIPLIER + this.waveSystem.getDifficulty() * 5;
      enemy.hp = ENEMY_BASE_HP * bossMultiplier;
      enemy.maxHp = enemy.hp;
      enemy.speed = BOSS_SPEED;
      enemy.damage = BOSS_DAMAGE;
      enemy.setScale(1.5);
    } else {
      const diff = this.waveSystem.getDifficulty();
      const hpScale = 1 + (diff - 1) * 0.3;
      const speedScale = 1 + (diff - 1) * 0.05;
      enemy.hp = Math.floor(ENEMY_BASE_HP * hpScale);
      enemy.maxHp = enemy.hp;
      enemy.speed = ENEMY_BASE_SPEED * speedScale;
      enemy.damage = ENEMY_DAMAGE;
    }

    enemy.setTarget(this.player);
    this.enemies.push(enemy);
    return enemy;
  }

  /** 生成经验球 */
  private spawnExpOrb(x: number, y: number, amount: number): void {
    const orb = this.physics.add.sprite(x, y, 'exp_orb');
    orb.setDepth(2);
    orb.setData('amount', amount);
    orb.setData('target', this.player);
    this.expOrbs.push(orb);

    // 淡入动画
    orb.setAlpha(0);
    this.tweens.add({
      targets: orb,
      alpha: 1,
      duration: 150,
    });
  }

  /** 生成宝箱 */
  private spawnChest(x: number, y: number): void {
    const chest = this.physics.add.sprite(x, y, 'chest');
    chest.setDepth(3);
    chest.setData('target', this.player);
    chest.setData('isChest', true);
    this.chests.push(chest);

    // 出现动画
    chest.setScale(0);
    this.tweens.add({
      targets: chest,
      scale: 1,
      duration: 300,
      ease: 'Back.easeOut',
    });

    // 闪烁提示
    this.tweens.add({
      targets: chest,
      alpha: { from: 1, to: 0.6 },
      duration: 500,
      yoyo: true,
      repeat: 3,
    });
  }

  /** update - 主游戏循环 */
  update(time: number, delta: number): void {
    if (this.gameOver || this.isPaused) return;

    // 更新生存时间
    this.survivalTime += delta / 1000;
    this.hud.updateTime(this.survivalTime);

    // 更新玩家
    this.player.update();

    // 更新敌人
    this.updateEnemies();

    // 更新投射物
    this.updateProjectiles();

    // 更新经验球
    this.updateExpOrbs();

    // 更新宝箱
    this.updateChests();

    // 更新生成系统
    this.waveSystem.update(delta, this.player.x, this.player.y);

    // 自动攻击
    this.autoAttack(delta);

    // 更新技能
    if (this.upgradeSystem) {
      this.upgradeSystem.useAllSkills(this.player.x, this.player.y);
      this.upgradeSystem.updateAllSkills(this.player.x, this.player.y);
    }

    // 碰撞检测
    this.checkCollisions();

    // 更新HUD
    this.hud.updateHP(this.player.hp, this.player.maxHp);
    this.hud.updateExp(this.player.experience, this.player.experienceToNext);
    this.hud.updateLevel(this.player.level);
    this.hud.updateKills(this.player.killCount);
  }

  /** 更新所有敌人 */
  private updateEnemies(): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (!enemy.active) {
        this.enemies.splice(i, 1);
        continue;
      }
      enemy.update();
    }
  }

  /** 更新所有投射物 */
  private updateProjectiles(): void {
    const allProjectiles = this.children.list.filter(
      (child) => child instanceof Projectile && child.active
    ) as Projectile[];

    for (const proj of allProjectiles) {
      proj.update();
    }
  }

  /** 更新经验球 */
  private updateExpOrbs(): void {
    for (let i = this.expOrbs.length - 1; i >= 0; i--) {
      const orb = this.expOrbs[i];
      if (!orb.active) {
        this.expOrbs.splice(i, 1);
        continue;
      }

      // 飞向玩家
      const dx = this.player.x - orb.x;
      const dy = this.player.y - orb.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 200) {
        // 吸引范围内开始飞行
        const speed = EXP_ORB_SPEED * (1 + 200 / (dist + 50));
        const body = orb.body as Phaser.Physics.Arcade.Body;
        if (body) {
          body.setVelocity(
            (dx / dist) * speed,
            (dy / dist) * speed
          );
        }

        // 靠近玩家时逐渐缩小
        if (dist < 30) {
          const amount = orb.getData('amount') as number;
          // 拾取经验
          const levelsGained = this.player.addExperience(amount);
          if (levelsGained > 0) {
            this.onLevelUp(levelsGained);
          }
          orb.destroy();
          this.expOrbs.splice(i, 1);
        }
      } else {
        // 远处慢慢漂
        const body = orb.body as Phaser.Physics.Arcade.Body;
        if (body) {
          body.setVelocity(0, Math.sin(this.time.now / 500 + i) * 10);
        }
      }
    }
  }

  /** 更新宝箱 */
  private updateChests(): void {
    for (let i = this.chests.length - 1; i >= 0; i--) {
      const chest = this.chests[i];
      if (!chest.active) {
        this.chests.splice(i, 1);
        continue;
      }

      // 检测玩家靠近拾取
      const dx = this.player.x - chest.x;
      const dy = this.player.y - chest.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 40) {
        this.openChest(chest, i);
      }
    }
  }

  /** 开启宝箱 */
  private openChest(chest: Phaser.Physics.Arcade.Sprite, index: number): void {
    // 宝箱开启特效
    const particles = this.add.particles(chest.x, chest.y, 'particle', {
      speed: { min: 50, max: 200 },
      scale: { start: 1.5, end: 0 },
      lifespan: 600,
      quantity: 20,
      tint: [0xffcc00, 0xffff00, 0xff8800],
      emitting: false,
    });
    particles.explode();
    this.time.delayedCall(700, () => particles.destroy());

    // 宝箱奖励：恢复血量或额外经验
    if (Math.random() < 0.5) {
      // 回血
      const healAmount = Math.floor(this.player.maxHp * 0.3);
      this.player.heal(healAmount);
      this.floatingText.showDamage(chest.x, chest.y, healAmount, false);
      // 显示绿色回血数字
      const healText = this.add.text(chest.x, chest.y, `+${healAmount} HP`, {
        fontSize: '20px',
        color: '#00ff00',
        fontFamily: 'Arial',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 3,
      }).setOrigin(0.5).setDepth(50);

      this.tweens.add({
        targets: healText,
        y: healText.y - 40,
        alpha: 0,
        duration: 800,
        onComplete: () => healText.destroy(),
      });
    } else {
      // 额外经验
      const bonusExp = 30 + this.player.level * 5;
      const levelsGained = this.player.addExperience(bonusExp);
      if (levelsGained > 0) {
        this.onLevelUp(levelsGained);
      }
      this.floatingText.showExperience(chest.x, chest.y, bonusExp);
    }

    chest.destroy();
    this.chests.splice(index, 1);
  }

  /** 碰撞检测 */
  private checkCollisions(): void {
    if (!this.player.isAlive) return;

    // 玩家与敌人碰撞
    for (const enemy of this.enemies) {
      if (!enemy.active || !enemy.isAlive) continue;

      const dx = this.player.x - enemy.x;
      const dy = this.player.y - enemy.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const collisionDist = 24; // 玩家半径 + 敌人半径

      if (dist < collisionDist) {
        this.player.takeDamage(enemy.damage);

        // 击退敌人
        if (enemy.body) {
          const body = enemy.body as Phaser.Physics.Arcade.Body;
          body.velocity.x += (dx / dist) * 200;
          body.velocity.y += (dy / dist) * 200;
        }

        // 如果玩家死亡
        if (!this.player.isAlive) {
          this.onGameOver();
          return;
        }
      }
    }

    // 投射物与敌人碰撞
    const allProjectiles = this.children.list.filter(
      (child) => child instanceof Projectile && child.active
    ) as Projectile[];

    for (const proj of allProjectiles) {
      if (!proj.active || !proj.isAlive) continue;

      for (const enemy of this.enemies) {
        if (!enemy.active || !enemy.isAlive) continue;

        const dx = proj.x - enemy.x;
        const dy = proj.y - enemy.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 28) {
          // 命中！
          this.onEnemyHit(enemy, proj.damage, proj.isCritical);

          // 冰霜弹减速效果
          if (proj.skillType === 'iceshard') {
            const slow = IceShard.getSlowEffect(); // ts不会报错，因为import了
            const originalSpeed = enemy.speed;
            enemy.speed *= slow.factor;
            // 变色表示减速
            enemy.setTint(0x88ccff);

            this.time.delayedCall(slow.duration, () => {
              if (enemy.active) {
                enemy.speed = originalSpeed;
                enemy.clearTint();
              }
            });
          }

          const hitAgain = proj.onHit();
          if (!hitAgain) break;
        }
      }
    }
  }

  /** 敌人被命中 */
  private onEnemyHit(enemy: Enemy, damage: number, isCritical: boolean): void {
    if (!enemy.isAlive) return;

    // 显示伤害数字
    this.floatingText.showDamage(enemy.x, enemy.y, Math.floor(damage), isCritical);

    // 暴击额外效果
    if (isCritical) {
      this.cameras.main.shake(SCREEN_SHAKE_DURATION, SCREEN_SHAKE_INTENSITY * 2);
    }

    // 造成伤害
    const isDead = enemy.takeDamage(damage);

    if (isDead) {
      this.onEnemyDeath(enemy);
    }
  }

  /** 敌人死亡 */
  private onEnemyDeath(enemy: Enemy): void {
    // 更新击杀数
    this.player.killCount++;

    // 死亡粒子
    enemy.die();

    // 飘击杀文字
    this.floatingText.showKillText(enemy.x, enemy.y,
      enemy.isBoss ? '💀 Boss击杀! 💀' : '击杀!'
    );

    // Boss死亡额外效果
    if (enemy.isBoss) {
      this.time.delayedCall(100, () => {
        this.cameras.main.shake(300, 0.01);
      });
    }

    // 掉落经验球
    const expAmount = enemy.isBoss ?
      ENEMY_EXPERIENCE * 5 + this.player.level * 3 :
      ENEMY_EXPERIENCE + Math.floor(this.player.level * 0.5);

    this.spawnExpOrb(enemy.x, enemy.y, expAmount);

    // 概率掉落宝箱
    const dropChance = enemy.isBoss ? 1.0 : LOOT_DROP_CHANCE;
    if (Math.random() < dropChance) {
      this.spawnChest(
        enemy.x + Phaser.Math.Between(-20, 20),
        enemy.y + Phaser.Math.Between(-20, 20)
      );
    }

    // 从敌人列表中移除
    const idx = this.enemies.indexOf(enemy);
    if (idx >= 0) {
      this.enemies.splice(idx, 1);
    }
  }

  /** 自动攻击 - 找最近敌人发射弹丸 */
  private autoAttack(delta: number): void {
    this.attackTimer += delta;
    if (this.attackTimer < this.attackInterval) return;
    this.attackTimer = 0;

    // 找最近的敌人
    let nearest: Enemy | null = null;
    let minDist = Infinity;
    for (const enemy of this.enemies) {
      if (!enemy.active || !enemy.isAlive) continue;
      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      const dist = dx * dx + dy * dy;
      if (dist < minDist) {
        minDist = dist;
        nearest = enemy;
      }
    }

    if (!nearest) return;

    // 发射基础弹丸
    const angle = Phaser.Math.Angle.Between(
      this.player.x, this.player.y,
      nearest.x, nearest.y
    );

    const proj = new Projectile(this, this.player.x, this.player.y, 'particle');
    this.add.existing(proj);
    this.physics.add.existing(proj);

    // 基础攻击伤害（随等级提升）
    const baseDamage = 8 + this.player.level * 2;
    const isCrit = Math.random() < 0.1;
    const damage = isCrit ? baseDamage * 2.5 : baseDamage;

    proj.init(
      this.player.x, this.player.y,
      angle,
      damage,
      500,
      'particle',
      1200,
      0,
      isCrit,
      1.2
    );
    proj.setTint(0x00d4ff);
    proj.skillType = 'basic';
  }

  /** 升级处理 */
  private async onLevelUp(levels: number): Promise<void> {
    // 显示升级飘字
    this.floatingText.showLevelUp(this.player.x, this.player.y);

    // 升级特效
    this.cameras.main.flash(200, 255, 255, 255, false, (_cam: any, progress: number) => {
      if (progress === 1) {
        // 闪光结束
      }
    });

    // 每个等级处理升级选择
    for (let i = 0; i < levels; i++) {
      // 暂停游戏
      this.isPaused = true;
      this.physics.pause();

      // 更新技能配置
      this.levelUpPanel.setSkills(this.upgradeSystem.getSkillConfigs());

      // 显示选择面板，等待用户选择（返回技能名称）
      const chosenName = await this.levelUpPanel.show();

      if (chosenName) {
        // 通过技能名称精确查找（避免选择列表顺序错乱问题）
        const skillIndex = this.upgradeSystem.skills.findIndex(
          s => s.name === chosenName
        );

        if (skillIndex >= 0) {
          const skill = this.upgradeSystem.skills[skillIndex];
          if (this.upgradeSystem.activeSkills.includes(skill)) {
            this.upgradeSystem.upgradeSkill(skillIndex);
          } else {
            this.upgradeSystem.activateSkill(skillIndex);
          }
        }
      }

      // 恢复游戏
      this.physics.resume();
      this.isPaused = false;
    }
  }

  /** 游戏结束 */
  private onGameOver(): void {
    this.gameOver = true;

    // 显示游戏结束UI
    this.gameOverText.setText(`游戏结束!`);
    this.gameOverText.setVisible(true);
    this.gameOverText.setAlpha(0);
    this.tweens.add({
      targets: this.gameOverText,
      alpha: 1,
      scale: { from: 2, to: 1 },
      duration: 500,
      ease: 'Power2',
    });

    // 统计信息
    const statsText = `击杀: ${this.player.killCount}  |  等级: ${this.player.level}  |  存活: ${Math.floor(this.survivalTime)}秒`;

    this.restartText.setText(`[按 R 重新开始]\n\n${statsText}`);
    this.restartText.setVisible(true);
  }

  /** 重新开始游戏 */
  private restartGame(): void {
    this.scene.restart();
  }

  /** 场景关闭时清理 */
  shutdown(): void {
    this.upgradeSystem?.destroy();
    this.levelUpPanel?.destroy();
    this.hud?.destroy();
  }
}
