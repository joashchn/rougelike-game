import Phaser from 'phaser';

/**
 * 技能基类
 * 定义技能的通用接口和属性
 */
export interface SkillConfig {
  name: string;
  description: string;
  icon: string;
  damage: number;
  cooldown: number;
  level: number;
  maxLevel: number;
}

export default abstract class SkillBase {
  public config: SkillConfig;
  protected scene: Phaser.Scene;
  protected lastUsedTime: number = 0;

  constructor(scene: Phaser.Scene, config: SkillConfig) {
    this.scene = scene;
    this.config = config;
  }

  /** 获取技能名称 */
  get name(): string { return this.config.name; }
  /** 获取技能描述 */
  get description(): string { return this.config.description; }
  /** 获取当前等级 */
  get level(): number { return this.config.level; }
  /** 获取最大等级 */
  get maxLevel(): number { return this.config.maxLevel; }
  /** 是否满级 */
  get isMaxLevel(): boolean { return this.config.level >= this.config.maxLevel; }

  /** 提升技能等级 */
  levelUp(): void {
    if (this.config.level < this.config.maxLevel) {
      this.config.level++;
      // 每级伤害提升20%
      this.config.damage = Math.floor(this.config.damage * 1.2);
      this.config.cooldown = Math.floor(this.config.cooldown * 0.9);
      this.onLevelUp();
    }
  }

  /** 升级时的额外效果（子类重写） */
  protected onLevelUp(): void {}

  /** 检查技能是否冷却完毕 */
  protected isReady(): boolean {
    return this.scene.time.now - this.lastUsedTime >= this.config.cooldown;
  }

  /** 使用技能（子类实现具体逻辑） */
  abstract use(ownerX: number, ownerY: number): void;

  /** 每帧更新（持续类技能使用） */
  update(ownerX: number, ownerY: number): void {
    // 默认不做任何事，子类可重写
  }

  /** 执行技能前的冷却重置 */
  protected markUsed(): void {
    this.lastUsedTime = this.scene.time.now;
  }
}
