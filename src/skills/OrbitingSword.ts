import Phaser from 'phaser';
import SkillBase, { SkillConfig } from './SkillBase';
import { CRITICAL_CHANCE, CRITICAL_MULTIPLIER } from '../utils/constants';

/**
 * 环绕飞剑技能
 * 多把飞剑围绕玩家旋转，触碰敌人造成伤害
 */
export default class OrbitingSword extends SkillBase {
  private swords: { sprite: Phaser.Physics.Arcade.Sprite; angle: number }[] = [];
  private swordCount: number = 3;
  private orbitRadius: number = 80;
  private rotationSpeed: number = 2; // 弧度/秒

  constructor(scene: Phaser.Scene) {
    const config: SkillConfig = {
      name: '环绕飞剑',
      description: '飞剑环绕飞行，触碰敌人造成伤害',
      icon: 'sword',
      damage: 15,
      cooldown: 0, // 持续技能无需冷却
      level: 1,
      maxLevel: 8,
    };
    super(scene, config);
  }

  protected onLevelUp(): void {
    // 升级增加飞剑数量
    this.swordCount = 2 + this.config.level;
    if (this.swordCount > 12) this.swordCount = 12;
    this.orbitRadius = 70 + this.config.level * 5;
    this.rotationSpeed = 1.5 + this.config.level * 0.2;

    // 补齐飞剑
    while (this.swords.length < this.swordCount) {
      this.addSword();
    }

    // 更新所有飞剑旋转半径
    for (const sword of this.swords) {
      sword.sprite.setScale(0.8 + this.config.level * 0.05);
    }
  }

  private addSword(): void {
    const angle = (this.swords.length / this.swordCount) * Math.PI * 2;
    const sword = this.scene.physics.add.sprite(
      this.scene.cameras.main.scrollX + 400,
      this.scene.cameras.main.scrollY + 300,
      'sword'
    );
    sword.setActive(true).setVisible(true);
    sword.setDepth(7);
    this.swords.push({ sprite: sword, angle });
  }

  use(ownerX: number, ownerY: number): void {
    // 初始化飞剑
    if (this.swords.length === 0) {
      this.onLevelUp();
    }
  }

  update(ownerX: number, ownerY: number): void {
    if (this.swords.length === 0) return;

    // 每帧更新飞剑位置
    const time = this.scene.time.now / 1000;

    for (const sword of this.swords) {
      // 更新角度
      sword.angle += this.rotationSpeed * (1 / 60);
      if (sword.angle > Math.PI * 2) sword.angle -= Math.PI * 2;

      // 计算位置
      const x = ownerX + Math.cos(sword.angle) * this.orbitRadius;
      const y = ownerY + Math.sin(sword.angle) * this.orbitRadius;

      sword.sprite.setPosition(x, y);
      sword.sprite.setRotation(sword.angle + Math.PI / 2);
    }

    // 碰撞检测 - 检查飞剑是否碰到敌人
    this.checkSwordHits();
  }

  /** 检测飞剑与敌人的碰撞 */
  private checkSwordHits(): void {
    const enemies = this.scene.children.list.filter(
      (child) => child.active && (child as any).texture && (child as any).texture.key === 'enemy'
    ) as Phaser.Physics.Arcade.Sprite[];

    // 每把剑每秒检测几次
    for (const sword of this.swords) {
      if (!sword.sprite.active) continue;

      for (const enemy of enemies) {
        if (!enemy.active) continue;
        const dx = sword.sprite.x - enemy.x;
        const dy = sword.sprite.y - enemy.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 30) {
          // 命中！
          const isCrit = Math.random() < CRITICAL_CHANCE;
          const damage = isCrit ? this.config.damage * CRITICAL_MULTIPLIER : this.config.damage;

          this.scene.events.emit('skill-hit', enemy, damage);

          // 飞剑命中特效
          this.spawnSwordHitSpark(sword.sprite.x, sword.sprite.y);

          // 击退
          if (enemy.body) {
            const body = enemy.body as Phaser.Physics.Arcade.Body;
            const knockDir = Phaser.Math.Angle.Between(sword.sprite.x, sword.sprite.y, enemy.x, enemy.y);
            body.velocity.x += Math.cos(knockDir) * 100;
            body.velocity.y += Math.sin(knockDir) * 100;
          }

          break; // 一把剑一帧只打一个敌人
        }
      }
    }
  }

  /** 飞剑命中火花 */
  private spawnSwordHitSpark(x: number, y: number): void {
    const particles = this.scene.add.particles(x, y, 'particle', {
      speed: { min: 30, max: 100 },
      scale: { start: 0.6, end: 0 },
      lifespan: 200,
      quantity: 4,
      tint: [0x8888ff, 0xffffff],
      emitting: false,
    });
    particles.explode();
    this.scene.time.delayedCall(300, () => particles.destroy());
  }

  /** 清理飞剑 */
  destroy(): void {
    for (const sword of this.swords) {
      sword.sprite.destroy();
    }
    this.swords = [];
  }
}
