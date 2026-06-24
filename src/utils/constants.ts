/**
 * 游戏常量配置
 * 所有可调整的游戏参数集中在这里，方便调试和平衡
 */

// ======== 显示 ========
export const GAME_WIDTH = 1024;
export const GAME_HEIGHT = 768;

// ======== 玩家 ========
export const PLAYER_SPEED = 200;           // 玩家移动速度
export const PLAYER_MAX_HP = 100;          // 玩家最大生命值
export const PLAYER_SIZE = 16;             // 玩家绘制半径
export const PLAYER_COLOR = 0x00d4ff;      // 玩家颜色（亮蓝色）
export const PLAYER_ATTACK_RANGE = 300;    // 自动攻击范围
export const PLAYER_ATTACK_INTERVAL = 300; // 攻击间隔(ms)

// ======== 敌人的 ========
export const ENEMY_BASE_SPEED = 80;        // 敌人基础速度
export const ENEMY_BASE_HP = 30;           // 敌人基础血量
export const ENEMY_SIZE = 12;              // 敌人绘制半径
export const ENEMY_COLOR = 0xff4444;       // 敌人颜色（红色）
export const ENEMY_DAMAGE = 10;            // 敌人碰撞伤害
export const ENEMY_EXPERIENCE = 5;         // 击杀经验值

// ======== Boss ========
export const BOSS_SPAWN_INTERVAL = 60000;  // Boss刷新间隔(ms)
export const BOSS_HP_MULTIPLIER = 15;      // Boss血量倍数(相对于普通敌人)
export const BOSS_SIZE = 36;               // Boss绘制半径
export const BOSS_COLOR = 0xff0000;        // Boss颜色（深红）
export const BOSS_SPEED = 60;              // Boss移动速度
export const BOSS_DAMAGE = 25;             // Boss碰撞伤害
export const BOSS_SCORE_BONUS = 50;        // Boss额外击杀分

// ======== 经验值 ========
export const EXPERIENCE_PER_LEVEL = 20;    // 每级所需基础经验
export const EXPERIENCE_SCALE = 1.3;       // 等级经验缩放系数
export const MAX_LEVEL = 50;               // 最大等级

// ======== 生成系统 ========
export const SPAWN_INTERVAL = 2000;        // 初始生成间隔(ms)
export const SPAWN_MIN_INTERVAL = 300;     // 最小生成间隔(ms)
export const SPAWN_RADIUS = 500;           // 生成半径(距玩家)
export const MAX_ENEMIES = 200;            // 最大敌人数
export const SPAWN_WAVE_SIZE = 3;          // 每次生成数量

// ======== 技能 ========
export const SKILL_CHOICES = 3;            // 升级时可选技能数

// ======== 对象池 ========
export const POOL_INITIAL_ENEMIES = 50;    // 敌人对象池初始大小
export const POOL_INITIAL_PROJECTILES = 30; // 投射物对象池初始大小
export const POOL_INITIAL_DROPS = 20;      // 掉落物对象池初始大小
export const POOL_INITIAL_FLOATING_TEXTS = 20; // 飘字对象池初始大小

// ======== 特效 ========
export const SCREEN_SHAKE_INTENSITY = 0.005; // 屏幕震动强度
export const SCREEN_SHAKE_DURATION = 100;    // 屏幕震动持续时间(ms)
export const CRITICAL_MULTIPLIER = 2.5;      // 暴击倍率
export const CRITICAL_CHANCE = 0.15;         // 暴击概率

// ======== 掉落物 ========
export const LOOT_DROP_CHANCE = 0.1;         // 击杀掉落宝箱概率
export const EXP_ORB_SPEED = 200;            // 经验球飞向玩家的速度
export const EXP_ORB_COLOR = 0x00ff88;       // 经验球颜色
export const EXP_ORB_SIZE = 5;               // 经验球大小
