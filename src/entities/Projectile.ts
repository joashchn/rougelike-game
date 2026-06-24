import Phaser from 'phaser';

/**
 * 投射物基类
 * 技能生成的子弹、火球等都继承自此类
 */
export default class Projectile extends Phaser.Physics.Arcade.Sprite {
  public damage: number = 10;
  public speed: number = 400;
  public isCritical: boolean = false;
  public isAlive: boolean = true;
  public skillType: string = '';
  public pierceCount: number = 0; // 穿透次数

  private lifeTimer: Phaser.Time.TimerEvent | null = null;
  private maxLife: number = 2000; // 最大存在时间(ms)

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string) {
    super(scene, x, y, texture);
  }

  /**
   * 初始化投射物（从对象池取出时调用）
   */
  init(
    x: number,
    y: number,
    angle: number,
    damage: number,
    speed: number,
    texture: string,
    maxLife: number = 2000,
    pierce: number = 0,
    isCritical: boolean = false,
    scale: number = 1
  ): void {
    this.setPosition(x, y);
    this.setTexture(texture);
    this.damage = damage;
    this.speed = speed;
    this.isAlive = true;
    this.pierceCount = pierce;
    this.isCritical = isCritical;
    this.setActive(true).setVisible(true);
    this.setScale(scale);
    this.clearTint();

    // 设置物理速度
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(8);
    body.setOffset(4, 4);
    body.setVelocity(
      Math.cos(angle) * speed,
      Math.sin(angle) * speed
    );

    // 设置旋转
    this.setRotation(angle);

    // 销毁定时器
    this.maxLife = maxLife;
    if (this.lifeTimer) this.lifeTimer.remove();
    this.lifeTimer = this.scene.time.delayedCall(maxLife, () => {
      this.deactivate();
    });

    // 暴击视觉增强
    if (isCritical) {
      this.setTint(0xffdd00);
      this.setScale(scale * 1.4);
    }
  }

  /** 更新 */
  update(): void {
    if (!this.isAlive) return;
    // 超出屏幕太远则回收
    const screenW = this.scene.cameras.main.width;
    const screenH = this.scene.cameras.main.height;
    const cam = this.scene.cameras.main;
    const margin = 200;

    if (
      this.x < cam.scrollX - margin ||
      this.x > cam.scrollX + screenW + margin ||
      this.y < cam.scrollY - margin ||
      this.y > cam.scrollY + screenH + margin
    ) {
      this.deactivate();
    }
  }

  /** 命中敌人 */
  onHit(): boolean {
    if (this.pierceCount > 0) {
      this.pierceCount--;
      return true; // 继续存活
    }
    this.deactivate();
    return false;
  }

  /** 回收投射物 */
  deactivate(): void {
    this.isAlive = false;
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) body.setVelocity(0, 0);
    this.setActive(false).setVisible(false);
    if (this.lifeTimer) {
      this.lifeTimer.remove();
      this.lifeTimer = null;
    }
  }
}
