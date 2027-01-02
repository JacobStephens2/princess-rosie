import type Phaser from "phaser";
import { DEFAULT_RUNNER_CONFIG } from "../domain/gallop-and-flutter";
import { STAGE_TOP, stripCenters, type PiecePlacement, type SceneryLayer } from "../domain/scenery";
import type { StorybookStageLayout } from "../domain/storybook-stage";

const PAVING = "garden.paving";

// Feather the ends of two adjacent sunlit sections. Mirroring this strip
// would duplicate the rose petals on either side of every join.
function gardenPaving(scene: Phaser.Scene, source: string): string {
  if (scene.textures.exists(PAVING)) return PAVING;
  const art = scene.textures.get(source).getSourceImage() as HTMLImageElement;
  const texture = scene.textures.createCanvas(PAVING, 514, 214)!;
  const ctx = texture.context;
  ctx.drawImage(art, -285, -506);
  ctx.globalCompositeOperation = "destination-in";
  const fade = ctx.createLinearGradient(0, 0, 50, 0);
  fade.addColorStop(0, "transparent");
  fade.addColorStop(1, "black");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, texture.width, texture.height);
  ctx.globalCompositeOperation = "destination-over";
  ctx.drawImage(art, 797, 506, 52, 214, 0, 0, 52, 214);
  texture.refresh();
  return PAVING;
}

const DEPTH = { far: -30, middle: -20, near: -10 };

export class PlaceIllustration {
  private readonly paintings: { image: Phaser.GameObjects.Image; x: number }[] = [];
  readonly panorama?: Phaser.GameObjects.Image;

  constructor(private scene: Phaser.Scene, readonly layers: readonly SceneryLayer[]) {
    for (const layer of layers) {
      if (layer.paintingAssetId && scene.textures.exists(layer.paintingAssetId)) {
        this.panorama = scene.add.image(0, STAGE_TOP, layer.paintingAssetId)
          .setOrigin(0).setDepth(DEPTH.far).setScrollFactor(layer.depthFactor, 1);
        this.paintings.push({ image: this.panorama, x: 0 });
      }
      for (const piece of layer.setPieces) {
        if (!scene.textures.exists(piece.assetId)) continue;
        if (piece.placements) {
          for (const placement of piece.placements) this.place(piece.assetId, layer, placement);
        } else {
          const x = piece.positionAlongCourse;
          const image = scene.add.image(x, DEFAULT_RUNNER_CONFIG.groundY, piece.assetId)
            .setOrigin(.5, piece.groundAnchor).setDepth(DEPTH[layer.depth]).setScrollFactor(layer.depthFactor, 1);
          this.paintings.push({ image, x });
        }
      }
    }
  }

  private place(assetId: string, layer: SceneryLayer, placement: PiecePlacement): void {
    const { bottom, scale, speed = layer.depthFactor, trim, foreground, alpha = 1 } = placement;
    const key = assetId === "garden.terrace-edge" ? gardenPaving(this.scene, assetId) : assetId;
    let centers = [placement.x];
    let frame = "__BASE";
    if (trim !== undefined) {
      const texture = this.scene.textures.get(key);
      const { width, height } = texture.get("__BASE");
      const interior = width - 2 * trim;
      frame = "strip-" + trim;
      if (!texture.has(frame)) texture.add(frame, 0, trim, 0, interior, height);
      centers = stripCenters(interior * scale, speed);
    }
    centers.forEach((x, i) => {
      const image = this.scene.add.image(x, bottom, key, frame)
        .setOrigin(.5, 1).setScale(scale).setDepth(foreground ? 21 : DEPTH[layer.depth])
        .setScrollFactor(speed, 1).setAlpha(alpha).setFlipX(key !== PAVING && i % 2 === 1);
      this.paintings.push({ image, x });
    });
  }

  align(layout: StorybookStageLayout): void {
    // Zoom is about the center of the Stage. Anchor each depth to the same
    // left edge. The walkable surface scrolls 1:1 with the hooves.
    const offset = (layout.width - layout.visibleWorldWidth) / 2;
    for (const { image, x } of this.paintings) {
      image.x = x + offset * (1 - image.scrollFactorX);
    }
  }

  destroy(): void {
    for (const { image } of this.paintings) image.destroy();
  }
}
