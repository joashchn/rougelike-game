import Phaser from 'phaser';
import SkillBase, { SkillConfig } from './SkillBase';
import { CRITICAL_CHANCE, CRITICAL_MULTIPLIER } from '../utils/constants';

/**
 * 闪电链技能
 * 对最近敌人释放闪电，然后弹射到附近敌人
 */
export default class LightningChain extends SkillBase {
  constructor(scene: Phaser.Scene) {
    const config: SkillConfig = {
      name: '闪电链',
      description: '释放连锁闪电攻击多个敌人',
      icon: 'lightning',
      damage: 20,
      cooldown: 1000,
      level: 1,
      maxLevel: 8,
    };
    super(scene, config);
  }

  use(ownerX: number, ownerY: number): void {
    if (!this.isReady()) return;
    this.markUsed();

    // 获取所有敌人
    const enemies = this.getEnemies();
    if (enemies.length === 0) return;

    const isCrit = Math.random() < CRITICAL_CHANCE;
    const damage = isCrit ? this.config.damage * CRITICAL_MULTIPLIER : this.config.damage;

    // 连琐次数 = 等级 + 2
    const chainCount = Math.min(this.config.level + 2, 10);

    // 从最近的敌人开始
    const nearest = this.findNearest(ownerX, ownerY, enemies);
    if (!nearest) return;

    this.doChain(nearest, enemies, damage, chainCount, 0, isCrit);

    // 屏幕震动
    this.scene.cameras.main.shake(100, 0.003);
  }

  /** 递归执行闪电链 */
  private doChain(
    current: Phaser.Physics.Arcade.Sprite,
    enemies: Phaser.Physics.Arcade.Sprite[],
    damage: number,
    remaining: number,
    chainIndex: number,
    isCrit: boolean
  ): void {
    if (remaining <= 0 || !current.active) return;

    // 造成伤害（通过事件通知GameScene）
    this.scene.events.emit('skill-hit', current, damage);

    // 绘制闪电
    this.drawLightning(current.x, current.y, chainIndex);

    // 闪白效果
    current.setTint(0xffffff);
    this.scene.time.delayedCall(80, () => {
      if (current.active) current.clearTint();
    });

    if (remaining <= 1) return;

    // 找下一个最近的（在范围内）
    const range = 200 + this.config.level * 20;
    let nearest: Phaser.Physics.Arcade.Sprite | null = null;
    let minDist = range * range;

    for (const enemy of enemies) {
      if (enemy === current || !enemy.active) continue;
      const dx = enemy.x - current.x;
      const dy = enemy.y - current.y;
      const dist = dx * dx + dy * dy;
      if (dist < minDist) {
        minDist = dist;
        nearest = enemy;
      }
    }

    if (nearest) {
      // 连锁伤害递减
      const chainDamage = damage * (1 - chainIndex * 0.1);
      this.scene.time.delayedCall(80, () => {
        this.doChain(nearest, enemies, chainDamage, remaining - 1, chainIndex + 1, isCrit);
      });
    }
  }

  /** 绘制闪电线条 */
  private drawLightning(x: number, y: number, index: number): void {
    const prev = this.prevPositions[index];
    if (!prev) {
      this.prevPositions[index] = { x, y };
      return;
    }

    // 闪电线段 - 使用随机偏移模拟闪电分支
    const segments = 5;
    const gfx = this.scene.add.graphics();
    gfx.setDepth(8);

    gfx.lineStyle(3, 0xffff00, 0.9);
    gfx.beginPath();
    gfx.moveTo(prev.x, prev.y);

    for (let i = 1; i <= segments; i++) {
      const t = i / segments;
      const px = prev.x + (x - prev.x) * t + (Math.random() - 0.5) * 30;
      const py = prev.y + (y - prev.y) * t + (Math.random() - 0.5) * 30;
      gfx.lineTo(px, py);
    }
    gfx.strokePath();

    // 内层白线
    gfx.lineStyle(5, 0xffffff, 0.3);
    gfx.beginPath();
    gfx.moveTo(prev.x, prev.y);
    for (let i = 1; i <= segments; i++) {
      const t = i / segments;
      const px = prev.x + (x - prev.x) * t + (Math.random() - 0.5) * 20;
      const py = prev.y + (y - prev.y) * t + (Math.random() - 0.5) * 20;
      gfx.lineTo(px, py);
    }
    gfx.strokePath();

    this.scene.time.delayedCall(150, () => gfx.destroy());

    this.prevPositions[index] = { x, y };
  }

  private prevPositions: { x: number; y: number }[] = [];

  private getEnemies(): Phaser.Physics.Arcade.Sprite[] {
    return this.scene.children.list.filter(
      (child) => child.active && (child as any).texture && (child as any).texture.key === 'enemy'
    ) as Phaser.Physics.Arcade.Sprite[];
  }

  private findNearest(x: number, y: number, enemies: Phaser.Physics.Arcade.Sprite[]): Phaser.Physics.Arcade.Sprite | null {
    let nearest: Phaser.Physics.Arcade.Sprite | null = null;
    let minDist = Infinity;
    for (const enemy of enemies) {
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      const dist = dx * dx + dy * dy;
      if (dist < minDist) {
        minDist = dist;
        nearest = enemy;
      }
    }
    return nearest;
  }
}
