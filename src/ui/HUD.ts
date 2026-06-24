import Phaser from 'phaser';
import { GAME_WIDTH } from '../utils/constants';

/**
 * HUD - 游戏内头部信息显示
 * 血条、经验条、等级、击杀数、生存时间
 *
 * 注意：不使用容器嵌套，直接创建带 setScrollFactor(0) 的元素
 * 避免Phaser容器与ScrollFactor的兼容问题
 */
export default class HUD {
  private scene: Phaser.Scene;

  // 血条
  private hpBarBg!: Phaser.GameObjects.Rectangle;
  private hpBarFill!: Phaser.GameObjects.Rectangle;
  private hpText!: Phaser.GameObjects.Text;

  // 经验条
  private expBarBg!: Phaser.GameObjects.Rectangle;
  private expBarFill!: Phaser.GameObjects.Rectangle;

  // 文字
  private levelText!: Phaser.GameObjects.Text;
  private killText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private bossWarningText: Phaser.GameObjects.Text | null = null;

  // 统计
  private survivalTime: number = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    const barWidth = 220;
    const barHeight = 18;
    const padding = 16;
    const leftX = padding + 20; // 给图标留空间

    // ========== 左上信息面板背景 ==========
    const leftPanel = scene.add.rectangle(
      padding + barWidth / 2 + 10, padding + 30,
      barWidth + 40, 75,
      0x000000, 0.5
    ).setOrigin(0.5, 0).setScrollFactor(0).setDepth(99);
    leftPanel.setStrokeStyle(1, 0x444466);

    // === 血条 ===
    // 背景
    this.hpBarBg = scene.add.rectangle(leftX, padding, barWidth, barHeight, 0x331111)
      .setOrigin(0, 0).setScrollFactor(0).setDepth(100);
    this.hpBarBg.setStrokeStyle(1, 0x664444);

    // 填充
    this.hpBarFill = scene.add.rectangle(leftX + 2, padding + 2, barWidth - 4, barHeight - 4, 0xff3333)
      .setOrigin(0, 0).setScrollFactor(0).setDepth(100);

    // 血量文字
    this.hpText = scene.add.text(leftX + barWidth / 2, padding + barHeight / 2, '100/100', {
      fontSize: '12px',
      color: '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(101);

    // 血条图标
    const hpIcon = scene.add.text(padding, padding - 2, '❤', {
      fontSize: '18px',
    }).setScrollFactor(0).setDepth(101);

    // === 经验条 ===
    const expY = padding + barHeight + 6;
    this.expBarBg = scene.add.rectangle(leftX, expY, barWidth, 10, 0x112211)
      .setOrigin(0, 0).setScrollFactor(0).setDepth(100);
    this.expBarBg.setStrokeStyle(1, 0x446644);

    this.expBarFill = scene.add.rectangle(leftX + 1, expY + 1, 0, 8, 0x00ff88)
      .setOrigin(0, 0).setScrollFactor(0).setDepth(100);

    // === 等级 ===
    this.levelText = scene.add.text(leftX + barWidth + 16, padding, 'Lv.1', {
      fontSize: '22px',
      color: '#ffdd00',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    }).setScrollFactor(0).setDepth(100);

    // ========== 右侧信息面板 ==========
    const rightX = GAME_WIDTH - padding;

    // 右上面板背景
    const rightPanel = scene.add.rectangle(
      rightX - 75, padding,
      150, 55,
      0x000000, 0.5
    ).setOrigin(0.5, 0).setScrollFactor(0).setDepth(99);
    rightPanel.setStrokeStyle(1, 0x444466);

    // 击杀数
    this.killText = scene.add.text(rightX, padding + 4, '击杀: 0', {
      fontSize: '16px',
      color: '#ff8888',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(100);

    // 生存时间
    this.timeText = scene.add.text(rightX, padding + 28, '⏱ 00:00', {
      fontSize: '15px',
      color: '#cccccc',
      fontFamily: 'Arial',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(100);
  }

  /** 更新血量显示 */
  updateHP(current: number, max: number): void {
    const ratio = Math.max(0, current / max);
    const barWidth = 216;
    this.hpBarFill.width = barWidth * ratio;
    this.hpText.setText(`${Math.ceil(current)}/${max}`);

    // 低血量警告变色
    if (ratio < 0.3) {
      this.hpBarFill.setFillStyle(0xff0000);
      this.hpText.setColor('#ff0000');
    } else if (ratio < 0.6) {
      this.hpBarFill.setFillStyle(0xffaa00);
      this.hpText.setColor('#ffaa00');
    } else {
      this.hpBarFill.setFillStyle(0xff3333);
      this.hpText.setColor('#ffffff');
    }
  }

  /** 更新经验条 */
  updateExp(current: number, next: number): void {
    const ratio = next > 0 ? current / next : 0;
    this.expBarFill.width = 218 * Math.min(1, ratio);
  }

  /** 更新等级 */
  updateLevel(level: number): void {
    this.levelText.setText(`Lv.${level}`);

    // 升级闪动特效
    this.scene.tweens.add({
      targets: this.levelText,
      scale: { from: 1.5, to: 1 },
      duration: 400,
      ease: 'Back.easeOut',
    });
  }

  /** 更新击杀数 */
  updateKills(count: number): void {
    this.killText.setText(`击杀: ${count}`);
  }

  /** 更新生存时间 */
  updateTime(elapsed: number): void {
    this.survivalTime = elapsed;
    const minutes = Math.floor(elapsed / 60);
    const seconds = Math.floor(elapsed % 60);
    this.timeText.setText(
      `⏱ ${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
    );
  }

  /** Boss警告 */
  showBossWarning(): void {
    if (this.bossWarningText) return;

    this.bossWarningText = this.scene.add.text(GAME_WIDTH / 2, 100, '⚠ BOSS 来袭 ⚠', {
      fontSize: '36px',
      color: '#ff0000',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(105);

    // 闪烁效果
    this.scene.tweens.add({
      targets: this.bossWarningText,
      alpha: { from: 1, to: 0.2 },
      duration: 200,
      yoyo: true,
      repeat: 5,
      onComplete: () => {
        if (this.bossWarningText) {
          this.bossWarningText.destroy();
          this.bossWarningText = null;
        }
      },
    });
  }

  /** 释放资源 */
  destroy(): void {
    // 所有元素由场景自动清理
  }
}
