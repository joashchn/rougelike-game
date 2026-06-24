import Phaser from 'phaser';
import SkillBase, { SkillConfig } from './SkillBase';
import Projectile from '../entities/Projectile';
import { CRITICAL_CHANCE, CRITICAL_MULTIPLIER } from '../utils/constants';

/**
 * 火球术技能
 * 向最近的敌人发射火球，造成范围伤害
 */
export default class FireBall extends SkillBase {
  private projectiles: Projectile[] = [];
  private pierceLevel: number = 0;

  constructor(scene: Phaser.Scene) {
    const config: SkillConfig = {
      name: '火球术',
      description: '发射火球攻击敌人',
      icon: 'fireball',
      damage: 25,
      cooldown: 600,
      level: 1,
      maxLevel: 10,
    };
    super(scene, config);
  }

  protected onLevelUp(): void {
    // 3级增加穿透
    if (this.config.level === 3) this.pierceLevel = 1;
    if (this.config.level === 6) this.pierceLevel = 2;
    if (this.config.level === 9) this.pierceLevel = 3;
  }

  use(ownerX: number, ownerY: number): void {
    if (!this.isReady()) return;
    this.markUsed();

    // 寻找最近的敌人
    const nearest = this.findNearestEnemy(ownerX, ownerY);
    if (!nearest) return;

    const angle = Phaser.Math.Angle.Between(ownerX, ownerY, nearest.x, nearest.y);
    const isCrit = Math.random() < CRITICAL_CHANCE;
    const damage = isCrit ? this.config.damage * CRITICAL_MULTIPLIER : this.config.damage;

    // 创建投射物
    const proj = new Projectile(
      this.scene,
      ownerX, ownerY,
      'fireball'
    );
    this.scene.add.existing(proj);
    this.scene.physics.add.existing(proj);

    proj.init(
      ownerX, ownerY,
      angle,
      damage,
      400,
      'fireball',
      1500,
      this.pierceLevel,
      isCrit,
      1 + this.config.level * 0.1
    );
    proj.skillType = 'fireball';
    this.projectiles.push(proj);

    // 火球发射粒子尾迹
    this.spawnFireTrail(proj);

    // 发射时的火光
    this.spawnFireFlash(ownerX, ownerY);
  }

  /** 火焰尾迹粒子 */
  private spawnFireTrail(proj: Projectile): void {
    const trail = this.scene.add.particles(proj.x, proj.y, 'particle', {
      speed: { min: 10, max: 30 },
      scale: { start: 0.8, end: 0 },
      lifespan: 300,
      tint: [0xff6600, 0xff8800, 0xffcc00],
      frequency: 30,
      follow: proj,
      quantity: 1,
    });
    trail.setDepth(3);

    // 投射物销毁时自动清理尾迹
    const checkAlive = this.scene.time.addEvent({
      delay: 50,
      loop: true,
      callback: () => {
        if (!proj.active || !proj.isAlive) {
          trail.stop();
          this.scene.time.delayedCall(400, () => trail.destroy());
          checkAlive.remove();
        }
      },
    });
  }

  /** 发射闪光 */
  private spawnFireFlash(x: number, y: number): void {
    const particles = this.scene.add.particles(x, y, 'particle', {
      speed: { min: 50, max: 150 },
      scale: { start: 1, end: 0 },
      lifespan: 200,
      quantity: 8,
      tint: [0xff6600, 0xffcc00],
      emitting: false,
    });
    particles.explode();
    this.scene.time.delayedCall(300, () => particles.destroy());
  }

  /** 查找最近的敌人 */
  private findNearestEnemy(x: number, y: number): Phaser.Physics.Arcade.Sprite | null {
    let nearest: Phaser.Physics.Arcade.Sprite | null = null;
    let minDist = Infinity;

    // 从场景的敌人组中查找
    const enemies = this.scene.children.list.filter(
      (child) => child.active && (child as any).texture && (child as any).texture.key === 'enemy'
    ) as Phaser.Physics.Arcade.Sprite[];

    for (const enemy of enemies) {
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      const dist = dx * dx + dy * dy; // 不需要开平方，比较平方即可
      if (dist < minDist) {
        minDist = dist;
        nearest = enemy;
      }
    }

    return nearest;
  }

  /** 获取所有活跃的投射物 */
  getProjectiles(): Projectile[] {
    return this.projectiles.filter(p => p.active && p.isAlive);
  }
}
