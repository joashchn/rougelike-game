import Phaser from 'phaser';
import {
  SPAWN_INTERVAL,
  SPAWN_MIN_INTERVAL,
  SPAWN_RADIUS,
  MAX_ENEMIES,
  SPAWN_WAVE_SIZE,
  ENEMY_BASE_SPEED,
  ENEMY_BASE_HP,
  ENEMY_DAMAGE,
  ENEMY_EXPERIENCE,
  BOSS_SPAWN_INTERVAL,
  BOSS_HP_MULTIPLIER,
  BOSS_SIZE,
  BOSS_SPEED,
  BOSS_DAMAGE,
  BOSS_COLOR,
} from '../utils/constants';
import Enemy from '../entities/Enemy';

/**
 * 敌人生成系统
 * 控制敌人的生成波次、Boss刷新、难度递增
 */
export default class WaveSystem {
  private scene: Phaser.Scene;
  private spawnTimer: number = 0;
  private bossTimer: number = 0;
  private elapsedTime: number = 0;
  private difficultyLevel: number = 1;

  // 回调
  public onSpawnEnemy: ((x: number, y: number, isBoss: boolean) => Enemy | null) | null = null;
  public onBossWarning: (() => void) | null = null;

  // 配置
  private spawnInterval: number = SPAWN_INTERVAL;
  private enemiesPerWave: number = SPAWN_WAVE_SIZE;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** 每帧更新 */
  update(delta: number, playerX: number, playerY: number): void {
    this.elapsedTime += delta;

    // 难度随生存时间递增
    this.updateDifficulty();

    // 普通敌人生成
    this.spawnTimer += delta;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;
      this.spawnWave(playerX, playerY);
    }

    // Boss生成
    this.bossTimer += delta;
    if (this.bossTimer >= BOSS_SPAWN_INTERVAL) {
      this.bossTimer = 0;
      this.spawnBoss(playerX, playerY);
      if (this.onBossWarning) this.onBossWarning();
    }
  }

  /** 更新难度等级 */
  private updateDifficulty(): void {
    const minutes = this.elapsedTime / 60000;
    this.difficultyLevel = Math.floor(minutes) + 1;

    // 生成间隔递减（但不低于最小值）
    this.spawnInterval = Math.max(
      SPAWN_MIN_INTERVAL,
      SPAWN_INTERVAL - (this.difficultyLevel - 1) * 150
    );

    // 每波数量递增
    this.enemiesPerWave = SPAWN_WAVE_SIZE + Math.floor(minutes);
    if (this.enemiesPerWave > 15) this.enemiesPerWave = 15;
  }

  /** 生成一波敌人 */
  private spawnWave(playerX: number, playerY: number): void {
    // 检查是否达到最大敌人数
    const currentEnemies = this.scene.children.list.filter(
      (child) => child.active && (child as any).texture && (child as any).texture.key === 'enemy'
    ).length;

    if (currentEnemies >= MAX_ENEMIES) return;

    // 从随机方向生成
    const count = Math.min(this.enemiesPerWave, MAX_ENEMIES - currentEnemies);

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = SPAWN_RADIUS + Math.random() * 200;
      const x = playerX + Math.cos(angle) * radius;
      const y = playerY + Math.sin(angle) * radius;

      if (this.onSpawnEnemy) {
        this.onSpawnEnemy(x, y, false);
      }
    }
  }

  /** 生成Boss */
  private spawnBoss(playerX: number, playerY: number): void {
    // 从随机方向远处生成
    const angle = Math.random() * Math.PI * 2;
    const radius = 400;
    const x = playerX + Math.cos(angle) * radius;
    const y = playerY + Math.sin(angle) * radius;

    if (this.onSpawnEnemy) {
      this.onSpawnEnemy(x, y, true);
    }
  }

  /** 获取当前难度等级 */
  getDifficulty(): number {
    return this.difficultyLevel;
  }

  /** 获取当前生成间隔 */
  getSpawnInterval(): number {
    return this.spawnInterval;
  }

  /** 重置系统 */
  reset(): void {
    this.spawnTimer = 0;
    this.bossTimer = 0;
    this.elapsedTime = 0;
    this.difficultyLevel = 1;
    this.spawnInterval = SPAWN_INTERVAL;
    this.enemiesPerWave = SPAWN_WAVE_SIZE;
  }
}
