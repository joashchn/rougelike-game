import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../utils/constants';

/**
 * BootScene - 启动场景
 * 负责游戏初始化、生成所有程序纹理，然后进入主游戏
 *
 * 所有图形用程序生成，后续可替换为AI/手绘精灵图
 * 目前风格：暗黑俯视角肉鸽
 */
export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    // 加载进度条
    const w = GAME_WIDTH;
    const h = GAME_HEIGHT;

    this.add.rectangle(w / 2, h / 2, w, h, 0x0a0a1a);

    const loadingText = this.add.text(w / 2, h / 2 - 60, '🔮 正在召唤世界...', {
      fontSize: '28px',
      color: '#88bbff',
      fontFamily: 'Arial',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const barBg = this.add.rectangle(w / 2, h / 2 + 10, 360, 24, 0x222244)
      .setStrokeStyle(1, 0x4444aa);
    const bar = this.add.rectangle(w / 2 - 178, h / 2 + 10, 0, 20, 0x4488ff)
      .setOrigin(0, 0.5);

    this.load.on('progress', (v: number) => {
      bar.width = 356 * v;
    });

    this.load.on('complete', () => {
      loadingText.setText('✨ 世界已降临!');
    });

    // 生成一个空loader以触发进度事件
    this.load.image('__placeholder__', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==');
  }

  create(): void {
    this.createAllTextures();
    this.time.delayedCall(400, () => {
      this.scene.start('GameScene');
    });
  }

  /** 创建所有程序纹理 ==================== */
  private createAllTextures(): void {
    this.createPlayerTexture();
    this.createEnemyTexture();
    this.createBossTexture();
    this.createProjectileTextures();
    this.createExpOrbTexture();
    this.createChestTexture();
    this.createParticleTexture();
    this.createShockwaveTexture();
  }

  /** ★ 玩家 - 暗黑风格角色（圆形+铠甲细节） */
  private createPlayerTexture(): void {
    const g = this.make.graphics({ x: 0, y: 0, add: false } as any);
    const cx = 28, cy = 28, r = 28;

    // 外层光晕
    g.fillStyle(0x00aaff, 0.08);
    g.fillCircle(cx, cy, r);
    g.fillStyle(0x00aaff, 0.15);
    g.fillCircle(cx, cy, r - 4);
    // 中层光环
    g.fillStyle(0x0088dd, 0.3);
    g.fillCircle(cx, cy, r - 8);
    // 身体主体（铠甲蓝）
    g.fillStyle(0x1a6b8a, 1);
    g.fillCircle(cx, cy, r - 10);
    // 内部亮色
    g.fillStyle(0x2a9fd6, 1);
    g.fillCircle(cx, cy, r - 13);
    // 核心高光
    g.fillStyle(0x44ccff, 0.9);
    g.fillCircle(cx, cy, r - 16);
    // 中心亮点
    g.fillStyle(0xaaeeff, 0.8);
    g.fillCircle(cx - 4, cy - 4, 4);

    // 四角护甲装饰
    const armorColor = 0x335577;
    g.fillStyle(armorColor, 1);
    // 上肩甲
    g.fillRect(cx - 8, cy - 20, 16, 6);
    g.fillStyle(0x4477aa, 0.6);
    g.fillRect(cx - 6, cy - 19, 12, 3);
    // 下护甲
    g.fillStyle(armorColor, 1);
    g.fillRect(cx - 8, cy + 14, 16, 6);
    g.fillStyle(0x4477aa, 0.6);
    g.fillRect(cx - 6, cy + 16, 12, 3);
    // 左右护甲
    g.fillStyle(armorColor, 0.8);
    g.fillRect(cx - 20, cy - 6, 6, 12);
    g.fillRect(cx + 14, cy - 6, 6, 12);

    // 眼睛（白色发光）
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(cx - 5, cy - 3, 3);
    g.fillCircle(cx + 5, cy - 3, 3);
    g.fillStyle(0x44ccff, 0.7);
    g.fillCircle(cx - 5, cy - 3, 1.5);
    g.fillCircle(cx + 5, cy - 3, 1.5);

    g.generateTexture('player', 56, 56);
    g.destroy();
  }

  /** ★ 普通敌人 - 暗红魔物 */
  private createEnemyTexture(): void {
    const g = this.make.graphics({ x: 0, y: 0, add: false } as any);
    const s = 32, h = 16;

    // 红色光晕
    g.fillStyle(0xff2222, 0.1);
    g.fillCircle(h, h, h + 4);
    g.fillStyle(0xcc1111, 0.3);
    g.fillCircle(h, h, h);
    // 身体（暗红）
    g.fillStyle(0x881111, 1);
    g.fillCircle(h, h, h - 3);
    // 身体亮色
    g.fillStyle(0xaa2222, 1);
    g.fillCircle(h, h, h - 5);
    // 身体内层
    g.fillStyle(0x661111, 0.8);
    g.fillCircle(h, h, h - 7);

    // 眼睛（黄色发光）
    g.fillStyle(0xffcc00, 1);
    g.fillCircle(h - 5, h - 4, 3);
    g.fillCircle(h + 5, h - 4, 3);
    g.fillStyle(0xffffff, 0.7);
    g.fillCircle(h - 4, h - 5, 1.5);
    g.fillCircle(h + 6, h - 5, 1.5);

    // 嘴（锯齿）
    g.lineStyle(2, 0xff4400, 0.8);
    for (let i = -3; i <= 3; i++) {
      const x = h + i * 3;
      const tooth = Math.abs(i % 2) * 3;
      g.lineBetween(x, h + 4, x + 1.5, h + 4 + tooth);
    }

    g.generateTexture('enemy', 40, 40);
    g.destroy();
  }

  /** ★ Boss - 暗黑巨兽 */
  private createBossTexture(): void {
    const g = this.make.graphics({ x: 0, y: 0, add: false } as any);
    const cx = 48, cy = 48, r = 48;

    // BOSS光环
    g.fillStyle(0x880000, 0.1);
    g.fillCircle(cx, cy, r);
    g.fillStyle(0xcc0000, 0.2);
    g.fillCircle(cx, cy, r - 5);

    // 身体（深红到暗黑渐变效果）
    g.fillStyle(0x660000, 1);
    g.fillCircle(cx, cy, r - 8);
    g.fillStyle(0x880000, 1);
    g.fillCircle(cx, cy, r - 12);
    g.fillStyle(0xaa1111, 0.7);
    g.fillCircle(cx, cy, r - 16);
    g.fillStyle(0x440000, 1);
    g.fillCircle(cx + 4, cy + 4, r - 20);

    // 王冠
    g.fillStyle(0xffaa00, 1);
    g.fillTriangle(cx - 16, cy - 16, cx + 16, cy - 16, cx, cy - 32);
    g.fillStyle(0xffcc44, 0.8);
    g.fillTriangle(cx - 10, cy - 18, cx + 10, cy - 18, cx, cy - 28);
    // 宝石
    g.fillStyle(0xff0044, 1);
    g.fillCircle(cx, cy - 22, 3);

    // 眼睛（红色发光）
    g.fillStyle(0xff0000, 1);
    g.fillCircle(cx - 12, cy - 4, 6);
    g.fillCircle(cx + 12, cy - 4, 6);
    g.fillStyle(0xff6600, 0.8);
    g.fillCircle(cx - 12, cy - 4, 3);
    g.fillCircle(cx + 12, cy - 4, 3);
    g.fillStyle(0xffffff, 0.5);
    g.fillCircle(cx - 11, cy - 5, 1.5);
    g.fillCircle(cx + 13, cy - 5, 1.5);

    // 嘴巴（裂开）
    g.lineStyle(3, 0xff3300, 0.9);
    g.beginPath();
    g.arc(cx, cy + 6, 12, 0.2, Math.PI - 0.2, false);
    g.strokePath();
    // 牙
    g.fillStyle(0xffffff, 0.7);
    for (let i = -3; i <= 3; i++) {
      const x = cx + i * 5;
      if (i % 2 === 0) {
        g.fillTriangle(x, cy + 8, x + 4, cy + 8, x + 2, cy + 14);
      }
    }

    // 角装饰
    g.fillStyle(0x442211, 1);
    g.fillTriangle(cx - 20, cy - 14, cx - 14, cy - 14, cx - 18, cy - 30);
    g.fillTriangle(cx + 14, cy - 14, cx + 20, cy - 14, cx + 18, cy - 30);

    g.generateTexture('boss', 96, 96);
    g.destroy();
  }

  /** ★ 技能投射物纹理 */
  private createProjectileTextures(): void {
    // 火球
    let g = this.make.graphics({ x: 0, y: 0, add: false } as any);
    g.fillStyle(0xff4400, 0.4);
    g.fillCircle(14, 14, 14);
    g.fillStyle(0xff6600, 0.8);
    g.fillCircle(14, 14, 10);
    g.fillStyle(0xffaa00, 1);
    g.fillCircle(14, 14, 6);
    g.fillStyle(0xffdd44, 0.9);
    g.fillCircle(12, 11, 3);
    g.generateTexture('fireball', 28, 28);
    g.destroy();

    // 闪电
    g = this.make.graphics({ x: 0, y: 0, add: false } as any);
    g.lineStyle(4, 0xffff00, 0.9);
    g.beginPath();
    g.moveTo(3, 0);
    g.lineTo(10, 14);
    g.lineTo(5, 16);
    g.lineTo(16, 32);
    g.strokePath();
    g.lineStyle(8, 0xffffff, 0.3);
    g.beginPath();
    g.moveTo(3, 0);
    g.lineTo(10, 14);
    g.lineTo(5, 16);
    g.lineTo(16, 32);
    g.strokePath();
    g.generateTexture('lightning', 20, 36);
    g.destroy();

    // 冰霜
    g = this.make.graphics({ x: 0, y: 0, add: false } as any);
    g.fillStyle(0x66bbff, 0.3);
    g.fillCircle(14, 14, 14);
    g.fillStyle(0x88ddff, 0.7);
    g.fillCircle(14, 14, 10);
    g.fillStyle(0xbbeeff, 0.8);
    g.fillCircle(14, 14, 6);
    g.fillStyle(0xffffff, 0.6);
    g.fillCircle(11, 11, 3);
    // 冰晶
    g.lineStyle(2, 0xffffff, 0.5);
    g.lineBetween(14, 2, 14, 26);
    g.lineBetween(2, 14, 26, 14);
    g.lineBetween(6, 6, 22, 22);
    g.lineBetween(22, 6, 6, 22);
    g.generateTexture('iceshard', 28, 28);
    g.destroy();

    // 飞剑
    g = this.make.graphics({ x: 0, y: 0, add: false } as any);
    // 剑光
    g.fillStyle(0x8888ff, 0.3);
    g.fillRect(2, 0, 12, 32);
    // 剑刃
    g.fillStyle(0xccccff, 1);
    g.fillRect(5, 2, 6, 22);
    // 剑锋
    g.fillStyle(0xffffff, 0.9);
    g.fillTriangle(5, 2, 11, 2, 8, -2);
    // 护手
    g.fillStyle(0xaa8800, 1);
    g.fillRect(2, 24, 12, 4);
    // 剑柄
    g.fillStyle(0x664400, 1);
    g.fillRect(5, 28, 6, 4);
    // 宝石
    g.fillStyle(0x4444ff, 0.8);
    g.fillCircle(8, 26, 2);
    g.generateTexture('sword', 16, 32);
    g.destroy();

    // 无人机
    g = this.make.graphics({ x: 0, y: 0, add: false } as any);
    // 机身
    g.fillStyle(0x3399cc, 1);
    g.fillRoundedRect(2, 8, 20, 12, 3);
    // 机翼
    g.fillStyle(0x2277aa, 0.8);
    g.fillRect(0, 10, 24, 6);
    // 螺旋桨
    g.fillStyle(0xaaaacc, 0.6);
    g.fillRect(4, 2, 16, 4);
    g.fillStyle(0xccccdd, 0.4);
    g.fillRect(6, 0, 12, 8);
    // 灯
    g.fillStyle(0x00ff88, 0.8);
    g.fillCircle(12, 14, 2);
    // 武器口
    g.fillStyle(0xff4444, 0.6);
    g.fillRect(0, 13, 3, 2);
    g.generateTexture('drone', 24, 24);
    g.destroy();
  }

  /** ★ 经验球 - 荧光绿 */
  private createExpOrbTexture(): void {
    const g = this.make.graphics({ x: 0, y: 0, add: false } as any);
    g.fillStyle(0x00ff66, 0.15);
    g.fillCircle(10, 10, 10);
    g.fillStyle(0x00ff88, 0.5);
    g.fillCircle(10, 10, 7);
    g.fillStyle(0x44ffaa, 0.8);
    g.fillCircle(10, 10, 5);
    g.fillStyle(0xaaffdd, 0.9);
    g.fillCircle(8, 8, 2.5);
    g.generateTexture('exp_orb', 20, 20);
    g.destroy();
  }

  /** ★ 宝箱 - 金色 */
  private createChestTexture(): void {
    const g = this.make.graphics({ x: 0, y: 0, add: false } as any);
    // 光晕
    g.fillStyle(0xffaa00, 0.1);
    g.fillCircle(20, 20, 20);
    // 箱体
    g.fillStyle(0x886622, 1);
    g.fillRoundedRect(4, 14, 32, 18, 3);
    // 箱盖
    g.fillStyle(0xccaa44, 1);
    g.fillRoundedRect(2, 6, 36, 12, 4);
    // 金属边
    g.fillStyle(0xddbb55, 0.6);
    g.fillRect(4, 12, 32, 3);
    // 锁
    g.fillStyle(0xffcc44, 1);
    g.fillCircle(20, 18, 4);
    g.fillStyle(0xff6600, 0.9);
    g.fillCircle(20, 18, 2);
    // 装饰
    g.fillStyle(0xccaa44, 0.5);
    g.fillRect(8, 22, 4, 6);
    g.fillRect(28, 22, 4, 6);
    g.generateTexture('chest', 40, 40);
    g.destroy();
  }

  /** ★ 粒子 - 发光小圆点 */
  private createParticleTexture(): void {
    const g = this.make.graphics({ x: 0, y: 0, add: false } as any);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(6, 6, 6);
    g.fillStyle(0xffffff, 0.5);
    g.fillCircle(6, 6, 4);
    g.generateTexture('particle', 12, 12);
    g.destroy();
  }

  /** ★ 冲击波 */
  private createShockwaveTexture(): void {
    const g = this.make.graphics({ x: 0, y: 0, add: false } as any);
    g.lineStyle(4, 0xffffff, 0.7);
    g.strokeCircle(40, 40, 36);
    g.lineStyle(3, 0xffffff, 0.4);
    g.strokeCircle(40, 40, 28);
    g.lineStyle(2, 0xffffff, 0.2);
    g.strokeCircle(40, 40, 20);
    g.generateTexture('shockwave', 80, 80);
    g.destroy();
  }
}
