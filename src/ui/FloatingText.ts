import Phaser from 'phaser';

/**
 * 飘字效果管理器
 * 显示伤害数字、经验获取、升级提示等
 * 使用对象池模式减少创建开销
 */
export default class FloatingText {
  private scene: Phaser.Scene;
  private pool: Phaser.GameObjects.Text[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /**
   * 显示伤害数字
   * @param x 世界坐标X
   * @param y 世界坐标Y
   * @param damage 伤害值
   * @param isCritical 是否暴击
   */
  showDamage(x: number, y: number, damage: number, isCritical: boolean = false): void {
    const text = this.getText();
    if (!text) return;

    const size = isCritical ? '24px' : '16px';
    const color = isCritical ? '#ffdd00' : '#ffffff';
    const prefix = isCritical ? '暴击! ' : '';

    text.setText(`${prefix}-${damage}`);
    text.setFontSize(parseInt(size));
    text.setColor(color);
    text.setPosition(x + Phaser.Math.Between(-15, 15), y - Phaser.Math.Between(0, 10));
    text.setAlpha(1);
    text.setScale(isCritical ? 1.3 : 1);
    text.setDepth(50);
    text.setVisible(true);

    // 如果是暴击，加粗描边
    if (isCritical) {
      text.setStroke('#ff6600', 3);
    } else {
      text.setStroke('#000000', 2);
    }

    // 动画：向上飘 + 渐隐
    this.scene.tweens.add({
      targets: text,
      y: text.y - (isCritical ? 50 : 30),
      alpha: 0,
      scale: isCritical ? 1.6 : 0.8,
      duration: isCritical ? 800 : 600,
      ease: 'Power2',
      onComplete: () => {
        this.recycleText(text);
      },
    });
  }

  /**
   * 显示经验获取
   */
  showExperience(x: number, y: number, amount: number): void {
    const text = this.getText();
    if (!text) return;

    text.setText(`+${amount} EXP`);
    text.setFontSize('14px');
    text.setColor('#00ff88');
    text.setStroke('#000000', 2);
    text.setPosition(x, y);
    text.setAlpha(1);
    text.setScale(0.8);
    text.setDepth(50);
    text.setVisible(true);

    this.scene.tweens.add({
      targets: text,
      y: text.y - 40,
      alpha: 0,
      duration: 800,
      ease: 'Power2',
      onComplete: () => {
        this.recycleText(text);
      },
    });
  }

  /**
   * 显示升级提示
   */
  showLevelUp(x: number, y: number): void {
    const text = this.getText();
    if (!text) return;

    text.setText('🌟 升级!');
    text.setFontSize('28px');
    text.setColor('#ffdd00');
    text.setStroke('#ff8800', 4);
    text.setPosition(x, y - 30);
    text.setAlpha(1);
    text.setScale(1.5);
    text.setDepth(60);
    text.setVisible(true);

    this.scene.tweens.add({
      targets: text,
      y: text.y - 80,
      alpha: 0,
      scale: 2,
      duration: 1200,
      ease: 'Power2',
      onComplete: () => {
        this.recycleText(text);
      },
    });
  }

  /**
   * 显示击杀文字（如："击杀!"）
   */
  showKillText(x: number, y: number, text_: string = '击杀!'): void {
    const text = this.getText();
    if (!text) return;

    text.setText(text_);
    text.setFontSize('18px');
    text.setColor('#ff6666');
    text.setStroke('#000000', 3);
    text.setPosition(x, y - 20);
    text.setAlpha(1);
    text.setScale(1);
    text.setDepth(50);
    text.setVisible(true);

    this.scene.tweens.add({
      targets: text,
      y: text.y - 50,
      alpha: 0,
      scale: 1.2,
      duration: 700,
      ease: 'Power2',
      onComplete: () => {
        this.recycleText(text);
      },
    });
  }

  /**
   * 显示闪避/免疫文字
   */
  showImmune(x: number, y: number): void {
    const text = this.getText();
    if (!text) return;

    text.setText('MISS');
    text.setFontSize('14px');
    text.setColor('#aaaaaa');
    text.setStroke('#000000', 2);
    text.setPosition(x, y);
    text.setAlpha(1);
    text.setScale(0.8);
    text.setDepth(50);
    text.setVisible(true);

    this.scene.tweens.add({
      targets: text,
      y: text.y - 25,
      alpha: 0,
      duration: 400,
      onComplete: () => {
        this.recycleText(text);
      },
    });
  }

  /** 从池获取Text对象 */
  private getText(): Phaser.GameObjects.Text | null {
    // 找空闲对象
    for (const t of this.pool) {
      if (!t.visible) {
        return t;
      }
    }

    // 创建新对象
    const text = this.scene.add.text(0, 0, '', {
      fontSize: '16px',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2,
    });
    text.setVisible(false);
    text.setDepth(50);
    this.pool.push(text);
    return text;
  }

  /** 回收Text对象 */
  private recycleText(text: Phaser.GameObjects.Text): void {
    text.setVisible(false);
    text.setAlpha(1);
  }
}
