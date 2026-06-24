import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, SKILL_CHOICES } from '../utils/constants';
import { SkillConfig } from '../skills/SkillBase';

/**
 * 升级选择面板
 * 暂停游戏，展示3个随机技能供玩家选择
 */
export default class LevelUpPanel {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private isOpen: boolean = false;
  private resolveCallback: ((name: string) => void) | null = null;

  // 技能配置列表（传入所有可用技能的当前状态）
  private allSkills: SkillConfig[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.container = scene.add.container(0, 0);
    this.container.setDepth(200);
    this.container.setScrollFactor(0);
    this.container.setVisible(false);
  }

  /**
   * 设置可用技能列表
   */
  setSkills(skills: SkillConfig[]): void {
    this.allSkills = skills;
  }

  // 当前展示的技能选项（用于匹配用户选择）
  private currentChoices: SkillConfig[] = [];

  /**
   * 打开升级面板，返回所选技能的 名称
   * @returns Promise 解析为用户选择的技能名称，-1表示取消
   */
  async show(): Promise<string> {
    if (this.isOpen) return '';

    this.isOpen = true;

    // 随机选3个未满级的技能
    this.currentChoices = this.randomChoices();
    if (this.currentChoices.length === 0) return '';

    // 暂停物理
    this.scene.physics.pause();

    // 构建面板
    this.buildPanel(this.currentChoices);

    this.container.setVisible(true);

    // 淡入动画
    this.container.setAlpha(0);
    this.scene.tweens.add({
      targets: this.container,
      alpha: 1,
      duration: 200,
      ease: 'Power2',
    });

    // 等待选择
    return new Promise((resolve) => {
      this.resolveCallback = resolve;
    });
  }

  /** 随机选取3个技能 */
  private randomChoices(): SkillConfig[] {
    // 过滤出未满级的技能
    const available = this.allSkills.filter(s => s.level < s.maxLevel);
    if (available.length === 0) return [];

    // 随机选最多3个
    const shuffled = Phaser.Utils.Array.Shuffle([...available]);
    return shuffled.slice(0, Math.min(SKILL_CHOICES, shuffled.length));
  }

  /** 构建面板UI */
  private buildPanel(choices: SkillConfig[]): void {
    // 清除之前的内容
    this.container.removeAll(true);

    // 半透明遮罩
    const overlay = this.scene.add.rectangle(
      GAME_WIDTH / 2, GAME_HEIGHT / 2,
      GAME_WIDTH, GAME_HEIGHT,
      0x000000, 0.7
    ).setScrollFactor(0);
    this.container.add(overlay);

    // 标题
    const title = this.scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 160, '⬆ 升级! 选择一项技能 ⬆', {
      fontSize: '28px',
      color: '#ffdd00',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0);
    this.container.add(title);

    // 技能卡片
    const cardWidth = 200;
    const cardHeight = 260;
    const spacing = 30;
    const totalWidth = choices.length * cardWidth + (choices.length - 1) * spacing;
    const startX = (GAME_WIDTH - totalWidth) / 2 + cardWidth / 2;

    const skillColors = [
      { bg: 0x331100, border: 0xff6600, glow: 0xff4400 },
      { bg: 0x001133, border: 0x00aaff, glow: 0x0088ff },
      { bg: 0x003322, border: 0x00cc88, glow: 0x00ff88 },
    ];

    choices.forEach((skill, index) => {
      const x = startX + index * (cardWidth + spacing);
      const y = GAME_HEIGHT / 2 + 10;
      const color = skillColors[index % skillColors.length];

      this.createSkillCard(x, y, cardWidth, cardHeight, skill, color, index);
    });

    // 底部提示
    const tip = this.scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 60, '点击选择技能', {
      fontSize: '16px',
      color: '#888888',
      fontFamily: 'Arial',
    }).setOrigin(0.5).setScrollFactor(0);
    this.container.add(tip);
  }

  /** 创建单个技能卡片 */
  private createSkillCard(
    x: number, y: number,
    width: number, height: number,
    skill: SkillConfig,
    colors: { bg: number; border: number; glow: number },
    index: number
  ): void {
    // 卡片背景
    const card = this.scene.add.rectangle(x, y, width, height, colors.bg, 0.95)
      .setScrollFactor(0);
    card.setStrokeStyle(2, colors.border);

    // 发光效果 - 使用闪烁动画替代PostFX
    const glowTween = this.scene.tweens.add({
      targets: card,
      strokeAlpha: { from: 1, to: 0.3 },
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // 技能图标区域
    const iconBg = this.scene.add.rectangle(x, y - 60, 80, 80, colors.border, 0.2)
      .setScrollFactor(0);
    iconBg.setStrokeStyle(1, colors.border);

    // 图标用文字替代
    const iconTexts: Record<string, string> = {
      '火球术': '🔥',
      '闪电链': '⚡',
      '冰霜弹': '❄️',
      '环绕飞剑': '🗡️',
      '无人机': '🛸',
    };
    const icon = this.scene.add.text(x, y - 60, iconTexts[skill.name] || '?', {
      fontSize: '36px',
    }).setOrigin(0.5).setScrollFactor(0);

    // 技能名称
    const nameText = this.scene.add.text(x, y + 20, skill.name, {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0);

    // 技能等级
    const levelText = this.scene.add.text(x, y + 45, `Lv.${skill.level} → Lv.${skill.level + 1}`, {
      fontSize: '14px',
      color: '#ffdd00',
      fontFamily: 'Arial',
    }).setOrigin(0.5).setScrollFactor(0);

    // 技能描述
    const desc = this.scene.add.text(x, y + 75, skill.description, {
      fontSize: '13px',
      color: '#cccccc',
      fontFamily: 'Arial',
      align: 'center',
      wordWrap: { width: width - 20 },
    }).setOrigin(0.5, 0).setScrollFactor(0);

    // 伤害/冷却信息
    const info = this.scene.add.text(x, y + 110, `伤害: ${skill.damage}  冷却: ${skill.cooldown}ms`, {
      fontSize: '11px',
      color: '#888888',
      fontFamily: 'Arial',
    }).setOrigin(0.5).setScrollFactor(0);

    this.container.add([card, iconBg, icon, nameText, levelText, desc, info]);

    // 交互区域（点击选择）
    const hitArea = this.scene.add.rectangle(x, y, width, height, 0xffffff, 0)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true });

    hitArea.on('pointerover', () => {
      card.setFillStyle(colors.bg, 1);
      card.setStrokeStyle(3, colors.glow);
      card.setScale(1.05);
      nameText.setColor('#ffdd00');
    });

    hitArea.on('pointerout', () => {
      card.setFillStyle(colors.bg, 0.95);
      card.setStrokeStyle(2, colors.border);
      card.setScale(1);
      nameText.setColor('#ffffff');
    });

    hitArea.on('pointerdown', () => {
      this.selectSkill(index);
    });

    this.container.add(hitArea);
  }

  /** 选择技能 */
  private selectSkill(index: number): void {
    if (!this.isOpen) return;
    const chosenName = this.currentChoices[index]?.name || '';

    // 选择动画
    this.scene.tweens.add({
      targets: this.container,
      alpha: 0,
      scale: 0.9,
      duration: 200,
      ease: 'Power2',
      onComplete: () => {
        this.container.setVisible(false);
        this.container.setScale(1);
        this.isOpen = false;

        // 恢复物理
        this.scene.physics.resume();

        if (this.resolveCallback) {
          this.resolveCallback(chosenName);
          this.resolveCallback = null;
        }
      },
    });
  }

  /** 面板是否打开 */
  get open(): boolean {
    return this.isOpen;
  }

  /** 释放资源 */
  destroy(): void {
    this.container.destroy();
    this.resolveCallback = null;
  }
}
