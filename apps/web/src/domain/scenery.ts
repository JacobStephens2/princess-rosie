import { STAR_STOPS, type StarStop } from "./journey";
import { DEFAULT_RUNNER_CONFIG } from "./gallop-and-flutter";
import { WORLD_HEIGHT } from "./storybook-stage";
import derivativeManifest from "../../public/assets/derivative-manifest.json";

export type SceneryLayerDepth = "far" | "middle" | "near";

export interface PiecePlacement {
  x: number;
  bottom: number;
  scale: number;
  speed?: number;
  foreground?: boolean;
  /** When present, repeat the interior of the painting across the course. */
  trim?: number;
  alpha?: number;
}

export type SetPiece = { assetId: string } & (
  | { positionAlongCourse: number; groundAnchor: number; placements?: never }
  | { placements: readonly PiecePlacement[]; positionAlongCourse?: never; groundAnchor?: never }
);

export const STAGE_TOP = 12;
export const STAGE_BOTTOM = STAGE_TOP + WORLD_HEIGHT;
export const COURSE_WIDTH = DEFAULT_RUNNER_CONFIG.courseLength + 1100;

const cloudBank: SetPiece = {
  assetId: "shared.cloud-bank",
  placements: [{ x: 1340, bottom: STAGE_TOP + 140, scale: .28, alpha: .55 }],
};

function pathWithBorder(
  ground: string, scale: number, border: string, accent: string, trim = 150,
): SetPiece[] {
  return [
    { assetId: border, placements: [
      { x: 2110, bottom: DEFAULT_RUNNER_CONFIG.groundY + 20, scale: .7, speed: .88 },
      { x: 0, bottom: STAGE_BOTTOM + 228, scale: .72, speed: 1.18, trim: 20, foreground: true },
    ] },
    { assetId: accent, placements: [{
      x: 3650, bottom: accent.endsWith("pool") ? DEFAULT_RUNNER_CONFIG.groundY + 20 : STAGE_TOP + 485, scale: .7,
    }] },
    { assetId: ground, placements: [{ x: 0, bottom: STAGE_BOTTOM + 8, scale, trim }] },
  ];
}

/** One pixel of overlap on either side keeps subpixel camera positions seam-free. */
export function stripCenters(tileWidth: number, speed: number): number[] {
  const step = tileWidth - 2;
  if (step <= 0) throw new Error("Scenery strip is too narrow");
  const count = Math.ceil(COURSE_WIDTH * Math.max(1, speed) / step);
  return Array.from({ length: count }, (_, i) => (i + .5) * step);
}

export interface SceneryLayer {
  depth: SceneryLayerDepth;
  depthFactor: number;
  setPieces: readonly SetPiece[];
  paintingAssetId?: string;
}

export interface PlaceScenery {
  place: StarStop;
  layers: readonly SceneryLayer[];
}

/**
 * Calculates the layer offset for a Scenery Layer given runner position and depth factor.
 *
 * Depth factor zero returns 0 (fixed backdrop, e.g. the approved reference painting).
 * Depth factor one moves 1:1 with runner position.
 * Fractional depth factors move proportionally (e.g. 0.2 for far layer, 0.5 for middle layer).
 */
export function calculateSceneryLayerOffset(
  runnerPosition: number,
  depthFactor: number
): number {
  return runnerPosition * depthFactor;
}

const PLACE_PAINTINGS: Record<StarStop, string> = {
  garden: "flight.rose-garden-background",
  lacewood: "lacewood.background",
  abbey: "abbey.background",
  clouds: "cloister.background",
  peak: "pellegrino-peak.background",
  sea: "sapphire-sea.far-layer",
  castle: "celebration.castle-approach",
};

export function createPlaceScenery(place: StarStop): PlaceScenery {
  const farLayer: SceneryLayer = {
    depth: "far",
    depthFactor: 0,
    paintingAssetId: PLACE_PAINTINGS[place],
    setPieces: [],
  };

  const middleLayer: SceneryLayer = {
    depth: "middle",
    depthFactor: 0.5,
    setPieces: [],
  };

  const nearLayer: SceneryLayer = {
    depth: "near",
    depthFactor: 1.0,
    setPieces: [],
  };

  return {
    place,
    layers: [farLayer, middleLayer, nearLayer],
  };
}

export const ROSE_GARDEN_SCENERY: PlaceScenery = {
  place: "garden",
  layers: [
    {
      depth: "far",
      depthFactor: 0.2,
      paintingAssetId: "garden.far-layer",
      setPieces: [],
    },
    {
      depth: "middle",
      depthFactor: 0.5,
      setPieces: [cloudBank],
    },
    {
      depth: "near",
      depthFactor: 1,
      setPieces: [
        {
          assetId: "garden.arch-cluster",
          placements: [765, 2210, 3670].map(x => ({ x, bottom: 536, scale: .7, speed: .67 })),
        },
        {
          assetId: "garden.terrace-edge",
          placements: [{ x: 0, bottom: 756, scale: 1.44, trim: 0 }],
        },
        {
          assetId: "garden.border-strip",
          placements: [{ x: 0, bottom: 818, scale: .81, speed: 1.19, trim: 44, foreground: true }],
        },
        {
          assetId: "garden.rose-bush-cluster",
          placements: [0, 1180, 1910, 3380, 4250, 5310].map(x => ({
            x, bottom: 874, scale: .47, speed: 1.19, foreground: true,
          })),
        },
      ],
    },
  ],
};

export const LACEWOOD_SCENERY: PlaceScenery = {
  place: "lacewood",
  layers: [
    {
      depth: "far",
      depthFactor: 0.2,
      paintingAssetId: "lacewood.far-layer",
      setPieces: [],
    },
    {
      depth: "middle",
      depthFactor: 0.5,
      setPieces: [
        cloudBank,
        { assetId: "shared.cypress-tree", positionAlongCourse: 1050, groundAnchor: 0.78 },
        { assetId: "lacewood.pillar-lantern-row", positionAlongCourse: 1600, groundAnchor: 0.788 },
        { assetId: "shared.garden-lantern", positionAlongCourse: 2050, groundAnchor: 0.78 },
        { assetId: "lacewood.lace-ribbon-tree", positionAlongCourse: 2500, groundAnchor: 0.78 },
        { assetId: "lacewood.lace-pavilion", positionAlongCourse: 2890, groundAnchor: 0.78 },
      ],
    },
    {
      depth: "near",
      depthFactor: 1.0,
      setPieces: pathWithBorder(
        "lacewood.stone-tile-ground", 1.4, "lacewood.rose-woodland-border",
        "lacewood.canopy-arch",
      ),
    },
  ],
};

export const GOLDEN_BELL_ABBEY_SCENERY: PlaceScenery = {
  place: "abbey",
  layers: [
    {
      depth: "far",
      depthFactor: 0.2,
      paintingAssetId: "abbey.far-layer",
      setPieces: [],
    },
    {
      depth: "middle",
      depthFactor: 0.5,
      setPieces: [
        cloudBank,
        { assetId: "shared.cypress-tree", positionAlongCourse: 1000, groundAnchor: 0.78 },
        { assetId: "abbey.rose-window-wall", positionAlongCourse: 1550, groundAnchor: 0.788 },
        { assetId: "shared.stone-fountain", positionAlongCourse: 2000, groundAnchor: 0.78 },
        { assetId: "abbey.bell-tower-belfry", positionAlongCourse: 2450, groundAnchor: 0.78 },
        { assetId: "abbey.cloister-arcade", positionAlongCourse: 2890, groundAnchor: 0.78 },
      ],
    },
    {
      depth: "near",
      depthFactor: 1.0,
      setPieces: pathWithBorder(
        "abbey.stone-terrace-ground", 1.6, "abbey.lavender-herb-border",
        "abbey.vaulted-arch-canopy",
      ),
    },
  ],
};

export const CLOISTER_SCENERY: PlaceScenery = {
  place: "clouds",
  layers: [
    {
      depth: "far",
      depthFactor: 0.2,
      paintingAssetId: "cloister.far-layer",
      setPieces: [],
    },
    {
      depth: "middle",
      depthFactor: 0.5,
      setPieces: [
        cloudBank,
        { assetId: "cloister.cloud-colonnade-pavilion", positionAlongCourse: 1050, groundAnchor: 0.78 },
        { assetId: "shared.stone-planter", positionAlongCourse: 1600, groundAnchor: 0.78 },
        { assetId: "cloister.sunlit-stone-balustrade", positionAlongCourse: 2100, groundAnchor: 0.788 },
        { assetId: "shared.garden-lantern", positionAlongCourse: 2500, groundAnchor: 0.78 },
        { assetId: "cloister.cloister-arcade", positionAlongCourse: 2890, groundAnchor: 0.78 },
      ],
    },
    {
      depth: "near",
      depthFactor: 1.0,
      setPieces: pathWithBorder(
        "cloister.soft-cloud-ground", 2.2, "cloister.cloud-stepping-stones",
        "cloister.sunlit-arch-canopy",
      ),
    },
  ],
};

export const PELLEGRINO_PEAK_SCENERY: PlaceScenery = {
  place: "peak",
  layers: [
    {
      depth: "far",
      depthFactor: 0.2,
      paintingAssetId: "pellegrino-peak.far-layer",
      setPieces: [],
    },
    {
      depth: "middle",
      depthFactor: 0.5,
      setPieces: [
        cloudBank,
        { assetId: "shared.cypress-tree", positionAlongCourse: 1050, groundAnchor: 0.78 },
        { assetId: "pellegrino-peak.flowered-ridge", positionAlongCourse: 1600, groundAnchor: 0.78 },
        { assetId: "shared.limestone-boulder", positionAlongCourse: 2050, groundAnchor: 0.78 },
        { assetId: "pellegrino-peak.blossom-tree", positionAlongCourse: 2500, groundAnchor: 0.78 },
        { assetId: "pellegrino-peak.terrace-overlook", positionAlongCourse: 2890, groundAnchor: 0.78 },
      ],
    },
    {
      depth: "near",
      depthFactor: 1.0,
      setPieces: pathWithBorder(
        "pellegrino-peak.flowered-ground", 1.65, "pellegrino-peak.wildflower-border",
        "pellegrino-peak.overhang-crag",
      ),
    },
  ],
};

export const SAPPHIRE_SEA_SCENERY: PlaceScenery = {
  place: "sea",
  layers: [
    {
      depth: "far",
      depthFactor: 0.2,
      paintingAssetId: "sapphire-sea.far-layer",
      setPieces: [],
    },
    {
      depth: "middle",
      depthFactor: 0.5,
      setPieces: [
        cloudBank,
        { assetId: "shared.cypress-tree", positionAlongCourse: 1050, groundAnchor: 0.78 },
        { assetId: "sapphire-sea.coral-tide-terrace", positionAlongCourse: 1600, groundAnchor: 0.788 },
        { assetId: "shared.flowered-coastal-rock", positionAlongCourse: 2050, groundAnchor: 0.78 },
        { assetId: "sapphire-sea.limestone-sea-stack", positionAlongCourse: 2500, groundAnchor: 0.78 },
        { assetId: "sapphire-sea.sea-promontory", positionAlongCourse: 2890, groundAnchor: 0.78 },
      ],
    },
    {
      depth: "near",
      depthFactor: 1.0,
      setPieces: pathWithBorder(
        "sapphire-sea.coastal-shelf-ground", 1.95, "sapphire-sea.flowered-rock-border",
        "sapphire-sea.turquoise-shallows-pool", 365,
      ),
    },
  ],
};

export const CASTLE_SCENERY: PlaceScenery = {
  place: "castle",
  layers: [
    {
      depth: "far",
      depthFactor: 0.2,
      paintingAssetId: "castle.far-layer",
      setPieces: [],
    },
    {
      depth: "middle",
      depthFactor: 0.5,
      setPieces: [
        cloudBank,
        { assetId: "shared.cypress-tree", positionAlongCourse: 1050, groundAnchor: 0.78 },
        { assetId: "castle.terrace-balustrade-row", positionAlongCourse: 1600, groundAnchor: 0.788 },
        { assetId: "shared.festive-banner-post", positionAlongCourse: 2050, groundAnchor: 0.78 },
        { assetId: "castle.mosaic-tower-spire", positionAlongCourse: 2500, groundAnchor: 0.78 },
        { assetId: "castle.gatehouse-pavilion", positionAlongCourse: 2890, groundAnchor: 0.78 },
      ],
    },
    {
      depth: "near",
      depthFactor: 1.0,
      setPieces: pathWithBorder(
        "castle.mosaic-stone-ground", 1.16, "castle.coastal-flower-border",
        "castle.palace-garland-canopy",
      ),
    },
  ],
};

export const AUTHORED_PLACE_SCENERY: Record<StarStop, PlaceScenery> = {
  garden: ROSE_GARDEN_SCENERY,
  lacewood: LACEWOOD_SCENERY,
  abbey: GOLDEN_BELL_ABBEY_SCENERY,
  clouds: CLOISTER_SCENERY,
  peak: PELLEGRINO_PEAK_SCENERY,
  sea: SAPPHIRE_SEA_SCENERY,
  castle: CASTLE_SCENERY,
};

export function getPlaceScenery(place: StarStop): PlaceScenery {
  const scenery = AUTHORED_PLACE_SCENERY[place];
  if (!scenery) {
    throw new Error(`No scenery declared for place: ${place}`);
  }
  return scenery;
}

export function getAllPlaceLayers(): Record<StarStop, readonly SceneryLayer[]> {
  const result = {} as Record<StarStop, readonly SceneryLayer[]>;
  for (const stop of STAR_STOPS) {
    result[stop] = getPlaceScenery(stop).layers;
  }
  return result;
}

export function getPlaceLayers(place: StarStop): readonly SceneryLayer[];
export function getPlaceLayers(): Record<StarStop, readonly SceneryLayer[]>;
export function getPlaceLayers(
  place?: StarStop
): readonly SceneryLayer[] | Record<StarStop, readonly SceneryLayer[]> {
  if (place !== undefined) {
    return getPlaceScenery(place).layers;
  }
  return getAllPlaceLayers();
}

export interface ValidationOptions {
  manifest?: { derivatives: readonly { id: string }[] };
  courseLength?: number;
}

export function validatePlaceScenery(
  scenery: PlaceScenery,
  options?: ValidationOptions
): boolean {
  if (!scenery || !Array.isArray(scenery.layers) || scenery.layers.length !== 3) {
    throw new Error(
      `Place "${scenery?.place}" must declare three Scenery Layers: far, middle, and near in order.`
    );
  }

  const [far, middle, near] = scenery.layers;
  if (far?.depth !== "far" || middle?.depth !== "middle" || near?.depth !== "near") {
    throw new Error(
      `Place "${scenery.place}" must declare three Scenery Layers: far, middle, and near in order.`
    );
  }

  const manifest = options?.manifest ?? derivativeManifest;
  const knownAssetIds = new Set(manifest.derivatives.map((entry) => entry.id));
  const courseLength = options?.courseLength ?? DEFAULT_RUNNER_CONFIG.courseLength;

  for (const layer of scenery.layers) {
    if (
      typeof layer.depthFactor !== "number" ||
      Number.isNaN(layer.depthFactor) ||
      layer.depthFactor < 0
    ) {
      throw new Error(
        `Place "${scenery.place}" layer "${layer.depth}" has invalid depth factor: ${layer.depthFactor}.`
      );
    }

    if (layer.paintingAssetId !== undefined) {
      if (!knownAssetIds.has(layer.paintingAssetId)) {
        throw new Error(
          `Place "${scenery.place}" layer "${layer.depth}" has unknown asset id: "${layer.paintingAssetId}".`
        );
      }
    }

    if (!Array.isArray(layer.setPieces)) {
      throw new Error(
        `Place "${scenery.place}" layer "${layer.depth}" must declare a setPieces list.`
      );
    }

    for (const piece of layer.setPieces) {
      if (!knownAssetIds.has(piece.assetId)) {
        throw new Error(
          `Place "${scenery.place}" layer "${layer.depth}" Set Piece has unknown asset id: "${piece.assetId}".`
        );
      }

      if (piece.placements) {
        for (const placement of piece.placements) {
          if (!Number.isFinite(placement.x) || placement.x < 0 || placement.x > COURSE_WIDTH ||
              !Number.isFinite(placement.bottom) || !(placement.scale > 0)) {
            throw new Error(`Invalid placement for "${piece.assetId}".`);
          }
        }
        continue;
      }
      const position = piece.positionAlongCourse;
      if (
        typeof position !== "number" ||
        Number.isNaN(position) ||
        position < 0 ||
        position > courseLength
      ) {
        throw new Error(
          `Place "${scenery.place}" layer "${layer.depth}" Set Piece "${piece.assetId}" position ${position} is outside course bounds [0, ${courseLength}].`
        );
      }

      if (typeof piece.groundAnchor !== "number" || Number.isNaN(piece.groundAnchor)) {
        throw new Error(
          `Place "${scenery.place}" layer "${layer.depth}" Set Piece "${piece.assetId}" has invalid ground anchor: ${piece.groundAnchor}.`
        );
      }
    }
  }

  return true;
}

export function validateAllPlaceScenery(options?: ValidationOptions): boolean {
  for (const stop of STAR_STOPS) {
    validatePlaceScenery(AUTHORED_PLACE_SCENERY[stop], options);
  }
  return true;
}

