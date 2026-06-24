import Phaser from 'phaser';
import { PLAYER_COLOR, PLAYER_SIZE, PLAYER_SPEED, PLAYER_MAX_HP, PLAYER_ATTACK_RANGE } from '../utils/constants';

/**
 * 玩家实体
 * 由程序生成的圆形精灵表示
 * WASD控制移动，自动攻击最近敌人
 */
export default class Player extends Phaser.Physics.Arcade.Sprite {
  // 属性
  public hp: number = PLAYER_MAX_HP;
  public maxHp: number = PLAYER_MAX_HP;
  public speed: number = PLAYER_SPEED;
  public level: number = 1;
  public experience: number = 0;
  public experienceToNext: number = 20;
  public killCount: number = 0;
  public attackRange: number = PLAYER_ATTACK_RANGE;
  public isAlive: boolean = true;

  // 无敌帧（防止一帧扣血秒杀）
  private invincibleTimer: number = 0;
  private readonly INVINCIBLE_DURATION: number = 500; // ms
  private invincibleTween: Phaser.Tweens.Tween | null = null;

  // 输入
  private cursors!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };

  // 纹理闪光效果
  private glowTween: Phaser.Tweens.Tween | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // 物理体设置
    this.setScale(1.2);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(14);
    body.setOffset(10, 10);
    body.setCollideWorldBounds(false);

    // 设置深度（渲染层级）
    this.setDepth(10);

    // 注册输入
    if (scene.input.keyboard) {
      this.cursors = {
        W: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
    }

    // 初始呼吸光效
    this.startGlowEffect();
  }

  /** 呼吸发光效果 */
  private startGlowEffect(): void {
    this.glowTween = this.scene.tweens.add({
      targets: this,
      alpha: { from: 1, to: 0.7 },
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /** 每帧更新 - 处理移动 */
  update(): void {
    if (!this.isAlive || !this.body) return;

    const body = this.body as Phaser.Physics.Arcade.Body;
    let vx = 0;
    let vy = 0;

    // WASD输入检测（支持斜向移动）
    if (this.cursors.W.isDown) vy = -1;
    if (this.cursors.S.isDown) vy = 1;
    if (this.cursors.A.isDown) vx = -1;
    if (this.cursors.D.isDown) vx = 1;

    // 归一化斜向速度
    if (vx !== 0 && vy !== 0) {
      const factor = 1 / Math.SQRT2;
      vx *= factor;
      vy *= factor;
    }

    body.setVelocity(vx * this.speed, vy * this.speed);

    // 根据朝向翻转（仅水平）
    if (vx < 0) this.setFlipX(true);
    else if (vx > 0) this.setFlipX(false);

    // 摩擦
    body.setDrag(0);

    // 无敌帧闪烁
    if (this.invincibleTimer > 0) {
      this.invincibleTimer -= this.scene.game.loop.delta;
      this.setAlpha(Math.sin(this.scene.time.now * 0.02) > 0 ? 1 : 0.3);
    } else {
      this.setAlpha(1);
    }
  }

  /** 是否在无敌状态 */
  get isInvincible(): boolean {
    return this.invincibleTimer > 0;
  }

  /** 受到伤害（带无敌帧保护） */
  takeDamage(amount: number): void {
    if (!this.isAlive || this.isInvincible) return;

    this.invincibleTimer = this.INVINCIBLE_DURATION;
    this.hp -= amount;

    // 受伤闪烁效果
    this.scene.tweens.add({
      targets: this,
      tint: 0xff0000,
      duration: 60,
      yoyo: true,
      onComplete: () => {
        this.clearTint();
      },
    });

    // 屏幕震动
    this.scene.cameras.main.shake(80, 0.003);

    // 生成受伤粒子
    this.spawnHitParticles(0xff4444);

    if (this.hp <= 0) {
      this.hp = 0;
      this.die();
    }
  }

  /** 死亡 */
  private die(): void {
    this.isAlive = false;
    if (this.glowTween) this.glowTween.stop();

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);

    // 死亡爆炸粒子
    this.spawnDeathParticles();

    // 渐隐消失
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scale: 2,
      duration: 500,
      ease: 'Power2',
    });
  }

  /** 获得经验值 */
  addExperience(amount: number): number {
    if (!this.isAlive) return 0;

    this.experience += amount;
    let levelsGained = 0;

    // 检查是否升级
    while (this.experience >= this.experienceToNext && this.level < 50) {
      this.experience -= this.experienceToNext;
      this.level++;
      levelsGained++;
      // 下一级所需经验按比例增加
      this.experienceToNext = Math.floor(20 * Math.pow(1.3, this.level - 1));
    }

    // 升到满级时的处理
    if (this.level >= 50) {
      this.experience = Math.min(this.experience, this.experienceToNext);
    }

    return levelsGained;
  }

  /** 获取经验值百分比（0-1） */
  getExpPercentage(): number {
    return this.experience / this.experienceToNext;
  }

  /** 治疗 */
  heal(amount: number): void {
    this.hp = Math.min(this.hp + amount, this.maxHp);
  }

  /** 产生受击粒子 */
  spawnHitParticles(color: number): void {
    const particles = this.scene.add.particles(this.x, this.y, 'particle', {
      speed: { min: 50, max: 150 },
      scale: { start: 1, end: 0 },
      lifespan: 300,
      quantity: 5,
      tint: color,
      emitting: false,
    });
    particles.explode();
    this.scene.time.delayedCall(500, () => particles.destroy());
  }

  /** 产生死亡大爆炸 */
  spawnDeathParticles(): void {
    const particles = this.scene.add.particles(this.x, this.y, 'particle', {
      speed: { min: 100, max: 300 },
      scale: { start: 2, end: 0 },
      lifespan: 1000,
      quantity: 40,
      tint: [0x00d4ff, 0xffffff, 0x00ff88],
      emitting: false,
    });
    particles.explode();
    this.scene.time.delayedCall(1500, () => particles.destroy());
  }
}
