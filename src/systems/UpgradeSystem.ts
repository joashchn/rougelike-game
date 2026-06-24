import Phaser from 'phaser';
import SkillBase, { SkillConfig } from '../skills/SkillBase';
import FireBall from '../skills/FireBall';
import LightningChain from '../skills/LightningChain';
import IceShard from '../skills/IceShard';
import OrbitingSword from '../skills/OrbitingSword';
import Drone from '../skills/Drone';

/**
 * 升级管理系统
 * 管理玩家的所有技能，处理升级事件
 */
export default class UpgradeSystem {
  private scene: Phaser.Scene;
  public skills: SkillBase[] = [];
  public activeSkills: SkillBase[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.initSkills();
  }

  /** 初始化所有技能 */
  private initSkills(): void {
    this.skills = [
      new FireBall(this.scene),
      new LightningChain(this.scene),
      new IceShard(this.scene),
      new OrbitingSword(this.scene),
      new Drone(this.scene),
    ];
  }

  /** 获取所有技能的配置信息（用于UI展示） */
  getSkillConfigs(): SkillConfig[] {
    return this.skills.map(s => s.config);
  }

  /** 激活技能（首次选择时调用） */
  activateSkill(index: number): SkillBase {
    const skill = this.skills[index];
    if (!this.activeSkills.includes(skill)) {
      this.activeSkills.push(skill);
    }
    // 首次使用进行初始化
    skill.use(0, 0);
    return skill;
  }

  /** 升级技能（已激活的技能再次选择时） */
  upgradeSkill(index: number): void {
    const skill = this.skills[index];
    skill.levelUp();
  }

  /** 让所有激活的技能使用 */
  useAllSkills(x: number, y: number): void {
    for (const skill of this.activeSkills) {
      skill.use(x, y);
    }
  }

  /** 更新所有激活的技能（持续更新类，如环绕飞剑、无人机） */
  updateAllSkills(x: number, y: number): void {
    for (const skill of this.activeSkills) {
      skill.update(x, y);
    }
  }

  /** 通过技能名称获取技能 */
  getSkillByName(name: string): SkillBase | undefined {
    return this.skills.find(s => s.name === name);
  }

  /** 清理所有技能 */
  destroy(): void {
    for (const skill of this.activeSkills) {
      if (skill instanceof OrbitingSword || skill instanceof Drone) {
        skill.destroy();
      }
    }
    this.skills = [];
    this.activeSkills = [];
  }
}
