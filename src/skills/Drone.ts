import Phaser from 'phaser';
import SkillBase, { SkillConfig } from './SkillBase';
import Projectile from '../entities/Projectile';
import { CRITICAL_CHANCE, CRITICAL_MULTIPLIER } from '../utils/constants';

/**
 * 无人机技能
 * 自动跟随玩家，瞄准最近敌人开火
 */
export default class Drone extends SkillBase {
  private droneSprite: Phaser.Physics.Arcade.Sprite | null = null;
  private lastFireTime: number = 0;
  private fireInterval: number = 500;
  private droneOffsetX: number = 40;
  private droneOffsetY: number = -30;
  private drones: Phaser.Physics.Arcade.Sprite[] = [];
  private droneCount: number = 1;

  constructor(scene: Phaser.Scene) {
    const config: SkillConfig = {
      name: '无人机',
      description: '自动跟随射击的无人机',
      icon: 'drone',
      damage: 12,
      cooldown: 0,
      level: 1,
      maxLevel: 8,
    };
    super(scene, config);
  }

  protected onLevelUp(): void {
    // 升级增加无人机数量
    this.droneCount = Math.ceil(this.config.level / 2) + 1;
    if (this.droneCount > 5) this.droneCount = 5;
    this.fireInterval = Math.max(200, 500 - this.config.level * 40);

    // 补齐无人机
    while (this.drones.length < this.droneCount) {
      this.addDrone();
    }
  }

  private addDrone(): void {
    const drone = this.scene.physics.add.sprite(0, 0, 'drone');
    drone.setActive(true).setVisible(true);
    drone.setDepth(9);
    this.drones.push(drone);
  }

  use(ownerX: number, ownerY: number): void {
    // 初始化无人机
    if (this.drones.length === 0) {
      this.onLevelUp();
    }
  }

  update(ownerX: number, ownerY: number): void {
    if (this.drones.length === 0) return;

    const time = this.scene.time.now;

    for (let i = 0; i < this.drones.length; i++) {
      const drone = this.drones[i];
      if (!drone.active) continue;

      // 围绕玩家移动（每个无人机有不同偏移）
      const angleOffset = (i / this.drones.length) * Math.PI * 2;
      const orbitTime = time / 1000;
      const orbitAngle = orbitTime * 1.5 + angleOffset;
      const orbitRadius = 50 + i * 15;

      const targetX = ownerX + Math.cos(orbitAngle) * orbitRadius;
      const targetY = ownerY + Math.sin(orbitAngle) * orbitRadius;

      // 平滑移动到目标位置
      drone.x += (targetX - drone.x) * 0.1;
      drone.y += (targetY - drone.y) * 0.1;
      drone.setRotation(Math.cos(orbitAngle) > 0 ? 0 : Math.PI);

      // 自动开火
      if (time - this.lastFireTime >= this.fireInterval && i === 0) {
        // 只有第一架无人机负责计时开火
        this.fireAtNearest(drone.x, drone.y);
        this.lastFireTime = time;
      }
    }
  }

  /** 无人机开火 */
  private fireAtNearest(x: number, y: number): void {
    // 找最近敌人
    const enemies = this.scene.children.list.filter(
      (child) => child.active && (child as any).texture && (child as any).texture.key === 'enemy'
    ) as Phaser.Physics.Arcade.Sprite[];

    if (enemies.length === 0) return;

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

    if (!nearest) return;

    const angle = Phaser.Math.Angle.Between(x, y, nearest.x, nearest.y);
    const isCrit = Math.random() < CRITICAL_CHANCE;
    const damage = isCrit ? this.config.damage * CRITICAL_MULTIPLIER : this.config.damage;

    // 发射小型子弹
    const proj = new Projectile(this.scene, x, y, 'particle');
    this.scene.add.existing(proj);
    this.scene.physics.add.existing(proj);

    proj.init(
      x, y,
      angle,
      damage,
      500,
      'particle',
      1000,
      0,
      isCrit,
      1.5
    );
    proj.setTint(0x44aaff);
    proj.skillType = 'drone';
  }

  /** 清理无人机 */
  destroy(): void {
    for (const drone of this.drones) {
      drone.destroy();
    }
    this.drones = [];
  }
}
