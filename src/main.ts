/**
 * 肉鸽幸存者 - 入口文件
 * Phaser 3 + TypeScript 实现的类《Vampire Survivors》游戏
 */
import Phaser from 'phaser';
import GameConfig from './config/GameConfig';
import BootScene from './scenes/BootScene';
import GameScene from './scenes/GameScene';

// 注册场景
GameConfig.scene = [BootScene, GameScene];

// 启动游戏
const game = new Phaser.Game(GameConfig);

// 暴露到全局方便调试
(window as any).game = game;

export default game;
