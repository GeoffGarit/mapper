import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  createMapRendererScene,
  MAP_RENDERER_CONTRACT_VERSION,
  mapRendererIds,
  MapRendererDefs,
  MapRendererLayer,
} from "@mapper/map-renderer";

describe("map renderer package boundary", () => {
  it("creates a versioned scene that remains JSON serializable", () => {
    const scene = createMapRendererScene({
      eraserStrokes: [],
      forestAreas: [],
      reliefAreas: [],
      roadSegments: [],
      waterAreas: [],
    });

    expect(scene.schemaVersion).toBe(MAP_RENDERER_CONTRACT_VERSION);
    expect(JSON.parse(JSON.stringify(scene))).toEqual(scene);
  });

  it("namespaces reusable SVG resources and renders through the public facade", () => {
    const scene = createMapRendererScene({
      eraserStrokes: [],
      forestAreas: [],
      reliefAreas: [],
      roadSegments: [],
      waterAreas: [],
    });
    const ids = mapRendererIds("preview 1");
    const markup = renderToStaticMarkup(<svg>
      <defs><MapRendererDefs rendererId="preview 1" roundaboutContext={[]} scale={2} scene={scene} /></defs>
      <MapRendererLayer pedestrianDebug={false} rendererId="preview 1" roadDebug={false} scene={scene} />
    </svg>);

    expect(ids.waterFilter).toBe("preview-1-water-final-outline");
    expect(ids.eraserMask("stroke 1")).toBe("preview-1-eraser-mask-stroke-1");
    expect(markup).toContain('id="preview-1-water-final-outline"');
    expect(markup).toContain('data-map-renderer-contract="1"');
    expect(markup).toContain('data-map-renderer-id="preview 1"');
  });
});
