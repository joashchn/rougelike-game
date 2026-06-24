import Phaser from 'phaser';

/**
 * 通用对象池系统
 * 用于重用对象，减少GC压力，提升性能
 *
 * 类型参数 T 表示池中对象需要实现的对象类型约束（需要scene和setActive等Phaser基本方法）
 */
export default class ObjectPool<T extends Phaser.GameObjects.GameObject & { setVisible: Function }> {
  private pool: T[] = [];
  private createFn: () => T;
  private resetFn: (obj: T) => void;
  private name: string;

  /**
   * @param name 池名称(用于调试)
   * @param createFn 创建新对象的工厂函数
   * @param resetFn 重置对象状态的函数(从池取出时调用)
   * @param initialSize 初始池大小
   */
  constructor(name: string, createFn: () => T, resetFn: (obj: T) => void, initialSize: number = 0) {
    this.name = name;
    this.createFn = createFn;
    this.resetFn = resetFn;

    // 预创建对象
    for (let i = 0; i < initialSize; i++) {
      const obj = this.createFn();
      obj.setActive(false).setVisible(false);
      this.pool.push(obj);
    }
  }

  /** 从池中获取一个对象 */
  get(): T | null {
    // 先找空闲对象
    for (const obj of this.pool) {
      if (!obj.active) {
        this.resetFn(obj);
        obj.setActive(true).setVisible(true);
        return obj;
      }
    }

    // 池不够用则创建新对象
    const obj = this.createFn();
    this.resetFn(obj);
    obj.setActive(true).setVisible(true);
    this.pool.push(obj);
    return obj;
  }

  /** 回收对象回池 */
  release(obj: T): void {
    obj.setActive(false).setVisible(false);
  }

  /** 获取当前活跃对象数量 */
  get activeCount(): number {
    return this.pool.filter(o => o.active).length;
  }

  /** 获取池总大小 */
  get totalSize(): number {
    return this.pool.length;
  }

  /** 释放所有对象回池 */
  releaseAll(): void {
    for (const obj of this.pool) {
      if (obj.active) {
        this.release(obj);
      }
    }
  }

  /** 销毁整个池 */
  destroy(): void {
    this.releaseAll();
    this.pool = [];
  }

  get name_(): string { return this.name; }
  /** 遍历所有活跃对象 */
  forEachActive(callback: (obj: T) => void): void {
    for (const obj of this.pool) {
      if (obj.active) {
        callback(obj);
      }
    }
  }
}
