// Staged screenshot scenes behind ?shot=start|play|collapse|flight.
// Each one plays the real physics forward from a fresh world for a fixed
// number of steps, so the frame is what the game really looks like and the
// same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function buildPlayground(world) {
  // A half-built bridge across the chasm, a tower on the left cliff,
  // a car waiting on the ramp, balls rolling.
  world.buildBridge(520, 800, 560);
  world.buildTower(240, 620, 5);
  world.spawnCar(300, 578);
  world.spawnBall(300, 300);
  world.spawnBall(360, 220);
  world.spawnBall(700, 200);
  world.spawnWheel(880, 420);
  world.spawnBox(980, 520, 70);
}

function stepN(world, seconds, drive = 0) {
  world.drive = drive;
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) world.step(STEP);
  world.drive = 0;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Any unknown name is the title scene.
 */
export function stageShot(name, world) {
  world.reset(1);
  if (name === 'play') {
    buildPlayground(world);
    stepN(world, 3.2, 0);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'collapse') {
    world.buildTower(300, 620, 7);
    world.buildTower(430, 620, 5);
    world.spawnBox(365, 240, 60);
    world.spawnBall(240, 200);
    stepN(world, 1.0, 0);
    world.spawnBomb(365, 430);
    stepN(world, 0.45, 0);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'flight') {
    world.spawnCar(250, 578);
    world.spawnBall(700, 260);
    stepN(world, 1.0, 1);
    stepN(world, 0.25, 0);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    world.buildTower(300, 620, 7);
    stepN(world, 1.0, 0);
    world.spawnBomb(300, 420);
    stepN(world, 2.2, 0);
    return { screen: SCREEN_OVER };
  }
  buildPlayground(world);
  stepN(world, 0.6, 0);
  return { screen: SCREEN_TITLE };
}
