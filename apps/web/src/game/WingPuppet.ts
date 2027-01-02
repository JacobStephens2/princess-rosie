import Phaser from "phaser";
import {
  BODY_ORIGIN, PUPPET_BASE_SCALE, PUPPET_DIMENSIONS,
  createPuppetKinematicState, updatePuppetKinematics, hoofTarget, STRIDE_LENGTH,
  type Leg, type PuppetAnimationName,
} from "../domain/wing-puppet";
import { DEFAULT_RUNNER_CONFIG, type RunnerState } from "../domain/gallop-and-flutter";

export const WING_PUPPET_TEXTURES = {
  backWing: "rosie-stella-back-wing",
  body: "rosie-stella-body",
  frontWing: "rosie-stella-front-wing",
} as const;

const turn = Math.PI * 2;

// The body painting includes stationary legs. Preserve Rosie, Stella's torso
// and tail, then articulate the four legs around their attachment points.
export class WingPuppet extends Phaser.GameObjects.Image {
  private readonly torso = new Path2D("M85 16 H253 V102 H215 V151 Q206 173 149 169 L144 172 Q134 162 122 169 Q105 176 92 167 L84 178 L76 196 H33 V120 H85 Z");
  private readonly surface: Phaser.Textures.CanvasTexture;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly bodyArt: HTMLImageElement;
  private readonly backWing: HTMLImageElement;
  private readonly frontWing: HTMLImageElement;
  private kinematics = createPuppetKinematicState();
  private air = 0;
  private startX: number;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    const { width, height } = PUPPET_DIMENSIONS;
    const surface = scene.textures.createCanvas("stella-stride", width, height)!;
    super(scene, x, y, surface.key);
    this.surface = surface;
    this.startX = x;
    this.setOrigin(BODY_ORIGIN.x, BODY_ORIGIN.y).setScale(PUPPET_BASE_SCALE).setDepth(20);
    const source = (key: string) => scene.textures.get(key).getSourceImage() as HTMLImageElement;
    this.bodyArt = source(WING_PUPPET_TEXTURES.body);
    this.frontWing = source(WING_PUPPET_TEXTURES.frontWing);
    this.backWing = source(WING_PUPPET_TEXTURES.backWing);
    scene.add.existing(this);

    const shade = scene.textures.createCanvas("stella-shadow", 200, 40)!;
    const ctx = shade.context;
    ctx.scale(1, .2);
    const fade = ctx.createRadialGradient(100, 100, 8, 100, 100, 100);
    fade.addColorStop(0, "#532439a6");
    fade.addColorStop(.6, "#60233659");
    fade.addColorStop(1, "#692a3100");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 200, 200);
    shade.refresh();
    this.shadow = scene.add.image(0, DEFAULT_RUNNER_CONFIG.groundY - 2, shade.key).setDepth(10);
  }

  getCurrentAnimation(): PuppetAnimationName {
    return this.kinematics.animationName;
  }

  hasPuppet(): boolean {
    return Object.values(WING_PUPPET_TEXTURES).every(key => this.scene.textures.exists(key));
  }

  reset(x: number, y: number): void {
    this.kinematics = createPuppetKinematicState();
    this.startX = x;
    this.air = 0;
    this.setPosition(x, y);
    this.shadow.setX(x - 39).setScale(.96).setAlpha(1);
    this.drawPose(0, false);
  }

  update(dt: number, runner: RunnerState): void {
    this.kinematics = updatePuppetKinematics(this.kinematics, runner, dt);
    const { x, y, isGrounded } = runner;
    this.setPosition(x, y);
    const altitude = DEFAULT_RUNNER_CONFIG.groundY - y;
    // Reach out on the way down, before the landing compression starts.
    const reach = Math.min(1, altitude / 65);
    if (isGrounded) this.air = 0;
    else if (runner.velocityY > 0) this.air = reach * reach * (3 - 2 * reach);
    else this.air += (1 - this.air) * (1 - Math.exp(-dt * 22));

    const proximity = Math.exp(-altitude / 175);
    this.shadow.setX(x - 39).setScale(.53 + .43 * proximity).setAlpha(.2 + .8 * proximity);
    this.drawPose(((x - this.startX) / STRIDE_LENGTH) % 1, runner.stumbleRemaining > 0);
  }

  private drawPose(phase: number, stumbling: boolean): void {
    const ctx = this.surface.context;
    ctx.clearRect(0, 0, this.surface.width, this.surface.height);
    const beat = phase * turn;
    const running = 1 - this.air;
    const landing = 1 - this.kinematics.scaleY / PUPPET_BASE_SCALE;
    const bob = -4.6 * Math.cos(beat + .5) * running + landing * 120;
    const tilt = -.04 * Math.sin(beat) * running + this.kinematics.containerRotation * (stumbling ? .7 : this.air);
    const wing = .065 * Math.sin(beat - .9) * running;
    const rightAngle = (.08 - wing) * running + this.kinematics.frontWingRotation * this.air;
    const leftAngle = (-.1 + wing) * running + this.kinematics.backWingRotation * this.air;

    // Rotate about the saddle. Each leg solves back from a target on the path
    // so the roll of the shoulders doesn't drag a planted hoof along the ground.
    ctx.save();
    ctx.translate(150, 141 + bob);
    ctx.rotate(tilt);
    ctx.translate(-150, -141);
    const leg = (limb: Leg) => {
      const { x, y, flex, front, near, hip } = hoofTarget(limb, phase, this.air);
      const dx = x - 150;
      const dy = y - 141 - bob;
      const localX = 150 + dx * Math.cos(tilt) + dy * Math.sin(tilt);
      const localY = 141 + dy * Math.cos(tilt) - dx * Math.sin(tilt);
      drawLeg(ctx, front, near, hip, localX, localY, flex, tilt);
    };

    leg("farHind");
    leg("farFore");
    drawWing(ctx, this.frontWing, 211, 130, rightAngle);
    leg("nearHind");
    ctx.save();
    ctx.clip(this.torso);
    ctx.drawImage(this.bodyArt, 0, 0);
    ctx.restore();
    leg("nearFore");
    drawWing(ctx, this.backWing, 135, 116, leftAngle);
    ctx.restore();
    this.surface.refresh();
  }
}

function drawWing(ctx: CanvasRenderingContext2D, art: HTMLImageElement, x: number, y: number, angle: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(art, -x, -y);
  ctx.restore();
}

function drawLeg(
  ctx: CanvasRenderingContext2D, front: boolean, near: boolean,
  hip: number, x: number, y: number, flex: number, tilt: number,
) {
  const top = front ? 153 : 158;
  const bend = front ? 2 + flex * 17 : -10 - flex * 6;
  const ankleX = x - 3 + flex * 3;
  const ankleY = y - 10;
  const kneeX = (hip + ankleX) / 2 + bend;
  const kneeY = (top + ankleY) / 2 - bend * (ankleX - hip) / (ankleY - top) * .55;
  // Taper perpendicular to each bone so a folded knee keeps its volume.
  function segment(ax: number, ay: number, bx: number, by: number, radius: number) {
    const length = Math.hypot(bx - ax, by - ay);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(Math.atan2(ax - bx, by - ay));
    const coat = ctx.createLinearGradient(-radius, 0, radius, 0);
    coat.addColorStop(0, near ? "#ebddda" : "#d7c3c0");
    coat.addColorStop(.65, near ? "#fff9f1" : "#f4e7df");
    coat.addColorStop(1, near ? "#fff5ea" : "#f7eae1");
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.arc(0, 0, radius, Math.PI, turn);
    ctx.bezierCurveTo(radius, length * .46, 4, length * .7, 6, length);
    ctx.arc(0, length, 6, 0, Math.PI);
    ctx.bezierCurveTo(-4, length * .7, -radius, length * .46, -radius, 0);
    ctx.fill();
    ctx.restore();
  }
  segment(kneeX, kneeY, ankleX, ankleY, 6);
  segment(hip, top, kneeX, kneeY, front ? 9 : 14);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(.38 * flex - tilt);
  ctx.fillStyle = near ? "#fff7ed" : "#ede0db";
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.quadraticCurveTo(-3, -16, 4, -10);
  ctx.lineTo(8, -1);
  ctx.lineTo(-7, -1);
  ctx.fill();
  const gold = ctx.createLinearGradient(-9, 0, 8, 0);
  gold.addColorStop(0, "#bd734c");
  gold.addColorStop(.48, "#ffc77b");
  gold.addColorStop(.77, "#ffeca9");
  gold.addColorStop(1, "#e1a05b");
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(-9, -6);
  ctx.lineTo(6, -7);
  ctx.lineTo(9, -1);
  ctx.quadraticCurveTo(4, 1, -7, 0);
  ctx.fill();
  ctx.restore();
}
