import Phaser from 'phaser';
import {
  ENEMY_BASE_SPEED,
  ENEMY_BASE_HP,
  ENEMY_DAMAGE,
  ENEMY_SIZE,
  ENEMY_COLOR,
} from '../utils/constants';

/**
 * 敌人实体
 * 程序生成的正方形精灵
 * 自动追踪玩家、碰撞造成伤害
 */
export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  // 属性
  public hp: number = ENEMY_BASE_HP;
  public maxHp: number = ENEMY_BASE_HP;
  public speed: number = ENEMY_BASE_SPEED;
  public damage: number = ENEMY_DAMAGE;
  public isBoss: boolean = false;
  public isAlive: boolean = true;

  // 跟踪目标
  private target: Phaser.GameObjects.Container | Phaser.Physics.Arcade.Sprite | null = null;

  // 受伤闪白计时器（TimerEvent类型，不是Tween）
  private hitTimer: Phaser.Time.TimerEvent | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number, isBoss: boolean = false) {
    const texture = isBoss ? 'boss' : 'enemy';
    super(scene, x, y, texture);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.isBoss = isBoss;

    // 物理体
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (isBoss) {
      body.setSize(64, 64);
      body.setOffset(8, 8);
    } else {
      body.setSize(24, 24);
      body.setOffset(4, 4);
    }
    body.setCollideWorldBounds(false);

    // 深度
    this.setDepth(5);

    // Boss特殊效果：脉冲光效
    if (isBoss) {
      this.scene.tweens.add({
        targets: this,
        alpha: { from: 1, to: 0.7 },
        duration: 500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  /** 设置追踪目标 */
  setTarget(target: Phaser.GameObjects.Container | Phaser.Physics.Arcade.Sprite): void {
    this.target = target;
  }

  /** 初始化敌人属性（对象池取出时调用） */
  init(x: number, y: number, hp: number, speed: number, damage: number, isBoss: boolean): void {
    this.setPosition(x, y);
    this.hp = hp;
    this.maxHp = hp;
    this.speed = speed;
    this.damage = damage;
    this.isBoss = isBoss;
    this.isAlive = true;
    this.clearTint();
    this.setAlpha(1);
    this.setScale(1);
    this.setActive(true).setVisible(true);

    if (isBoss) {
      this.setTexture('boss');
    } else {
      this.setTexture('enemy');
    }
  }

  /** 每帧更新 - 追踪玩家 */
  update(): void {
    if (!this.isAlive || !this.body || !this.target) return;

    const body = this.body as Phaser.Physics.Arcade.Body;
    const target = this.target;

    // 计算朝向玩家的方向向量
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 0) {
      // 单位向量 × 速度
      body.setVelocity(
        (dx / dist) * this.speed,
        (dy / dist) * this.speed
      );
    }

    // 朝向翻转
    if (dx < 0) this.setFlipX(true);
    else this.setFlipX(false);
  }

  /** 受到伤害 */
  takeDamage(amount: number): boolean {
    if (!this.isAlive) return false;

    this.hp -= amount;

    // 受击闪白
    this.setTint(0xffffff);
    if (this.hitTimer) this.hitTimer.remove();
    this.hitTimer = this.scene.time.delayedCall(60, () => {
      if (this.active) this.clearTint();
    });

    // 血条变小
    this.setScale(this.hp / this.maxHp);

    if (this.hp <= 0) {
      this.hp = 0;
      return true; // 死亡
    }
    return false;
  }

  /** 死亡效果 */
  die(): void {
    this.isAlive = false;
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) body.setVelocity(0, 0);

    // 死亡粒子
    this.spawnDeathParticles();

    // 消失
    this.setActive(false).setVisible(false);
  }

  /** 生成死亡粒子 */
  private spawnDeathParticles(): void {
    const color = this.isBoss ? 0xff4400 : 0xff4444;
    const count = this.isBoss ? 30 : 8;

    const particles = this.scene.add.particles(this.x, this.y, 'particle', {
      speed: { min: 50, max: 200 },
      scale: { start: 1.5, end: 0 },
      lifespan: 400,
      quantity: count,
      tint: [color, 0xffaa00, 0xffffff],
      emitting: false,
    });
    particles.explode();
    this.scene.time.delayedCall(600, () => particles.destroy());

    // Boss死亡大爆炸
    if (this.isBoss) {
      const shockwave = this.scene.add.image(this.x, this.y, 'shockwave');
      shockwave.setDepth(8);
      shockwave.setScale(0.5);
      this.scene.tweens.add({
        targets: shockwave,
        scale: 5,
        alpha: 0,
        duration: 600,
        ease: 'Power2',
        onComplete: () => shockwave.destroy(),
      });

      // 额外粒子环
      const ring = this.scene.add.particles(this.x, this.y, 'particle', {
        speed: { min: 200, max: 400 },
        scale: { start: 1.5, end: 0 },
        lifespan: 800,
        quantity: 50,
        tint: [0xff0000, 0xff6600, 0xffaa00, 0xffffff],
        emitting: false,
      });
      ring.explode();
      this.scene.time.delayedCall(1000, () => ring.destroy());
    }
  }
}
