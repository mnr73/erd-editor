import { describe, expect, it, vi } from "vitest";

import { createFrameQueue } from "@/canvas/frameQueue";
import { panBy, zoomAt } from "@/canvas/viewport";

function setup() {
    let pending = null;
    let view = { x: 0, y: 0, zoom: 1 };
    const apply = vi.fn((steps) => {
        view = steps.reduce((v, step) => step(v), view);
    });
    const raf = vi.fn((fn) => ((pending = fn), 7));
    const caf = vi.fn(() => (pending = null));
    const queue = createFrameQueue(apply, raf, caf);
    const tick = () => {
        const fn = pending;
        pending = null;
        fn?.();
    };
    return { queue, apply, raf, caf, tick, view: () => view };
}

describe("frame queue", () => {
    it("applies many events once per frame without losing movement", () => {
        const s = setup();
        for (let i = 0; i < 5; i++) s.queue.push((v) => panBy(v, 2, -1));
        expect(s.apply).not.toHaveBeenCalled();
        s.tick();
        expect(s.raf).toHaveBeenCalledTimes(1);
        expect(s.apply).toHaveBeenCalledTimes(1);
        expect(s.view()).toEqual({ x: 10, y: -5, zoom: 1 });
    });

    it("keeps the order of mixed pan and zoom steps", () => {
        const s = setup();
        const pan = (v) => panBy(v, 10, 0);
        const zoom = (v) => zoomAt(v, v.zoom * 2, { x: 100, y: 100 });
        s.queue.push(pan);
        s.queue.push(zoom);
        s.tick();
        expect(s.view()).toEqual(zoom(pan({ x: 0, y: 0, zoom: 1 })));
    });

    it("schedules again after a frame, and clear() drops what is waiting", () => {
        const s = setup();
        s.queue.push((v) => panBy(v, 1, 0));
        s.tick();
        s.queue.push((v) => panBy(v, 1, 0));
        expect(s.raf).toHaveBeenCalledTimes(2);
        s.queue.clear();
        expect(s.caf).toHaveBeenCalledWith(7);
        s.tick();
        expect(s.view().x).toBe(1);
    });
});
