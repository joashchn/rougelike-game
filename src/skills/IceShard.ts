import Phaser from 'phaser';
import SkillBase, { SkillConfig } from './SkillBase';
import Projectile from '../entities/Projectile';
import { CRITICAL_CHANCE, CRITICAL_MULTIPLIER } from '../utils/constants';

/**
 * 冰霜弹技能
 * 发射冰霜弹，击中时减速敌人并造成伤害
 */
export default class IceShard extends SkillBase {
  private projectiles: Projectile[] = [];
  private multiShotCount: number = 1;

  constructor(scene: Phaser.Scene) {
    const config: SkillConfig = {
      name: '冰霜弹',
      description: '发射冰霜弹减速敌人',
      icon: 'iceshard',
      damage: 18,
      cooldown: 800,
      level: 1,
      maxLevel: 8,
    };
    super(scene, config);
  }

  protected onLevelUp(): void {
    // 升级增加数量
    if (this.config.level === 3) this.multiShotCount = 3;
    if (this.config.level === 5) this.multiShotCount = 5;
    if (this.config.level === 7) this.multiShotCount = 7;
  }

  use(ownerX: number, ownerY: number): void {
    if (!this.isReady()) return;
    this.markUsed();

    const isCrit = Math.random() < CRITICAL_CHANCE;
    const damage = isCrit ? this.config.damage * CRITICAL_MULTIPLIER : this.config.damage;

    // 多发射击
    const count = this.multiShotCount;
    const spreadAngle = Math.PI / 12; // 15度扩散

    for (let i = 0; i < count; i++) {
      // 寻找不同目标
      const target = this.findSpreadTarget(ownerX, ownerY, i);
      if (!target) continue;

      const angle = Phaser.Math.Angle.Between(ownerX, ownerY, target.x, target.y);
      const offset = (i - (count - 1) / 2) * spreadAngle;

      const proj = new Projectile(this.scene, ownerX, ownerY, 'iceshard');
      this.scene.add.existing(proj);
      this.scene.physics.add.existing(proj);

      proj.init(
        ownerX, ownerY,
        angle + offset,
        damage,
        350,
        'iceshard',
        2000,
        0,
        isCrit,
        1 + this.config.level * 0.05
      );
      proj.skillType = 'iceshard';
      this.projectiles.push(proj);

      // 冰霜发射粒子
      this.spawnIceParticles(ownerX, ownerY);
    }
  }

  /** 冰霜发射粒子 */
  private spawnIceParticles(x: number, y: number): void {
    const particles = this.scene.add.particles(x, y, 'particle', {
      speed: { min: 30, max: 100 },
      scale: { start: 0.6, end: 0 },
      lifespan: 200,
      quantity: 5,
      tint: [0x88ccff, 0xffffff],
      emitting: false,
    });
    particles.explode();
    this.scene.time.delayedCall(300, () => particles.destroy());
  }

  /** 冰霜减速效果（在GameScene触碰时调用） */
  static getSlowEffect(): { duration: number; factor: number } {
    return { duration: 2000, factor: 0.5 };
  }

  private findSpreadTarget(x: number, y: number, index: number): Phaser.Physics.Arcade.Sprite | null {
    const enemies = this.scene.children.list.filter(
      (child) => child.active && (child as any).texture && ((child as any).texture.key === 'enemy' || (child as any).texture.key === 'boss')
    ) as Phaser.Physics.Arcade.Sprite[];

    // 偶数index找不同位置
    if (enemies.length === 0) return null;
    if (enemies.length <= index) return enemies[enemies.length - 1];
    return enemies[index];
  }

  getProjectiles(): Projectile[] {
    return this.projectiles.filter(p => p.active && p.isAlive);
  }
}
