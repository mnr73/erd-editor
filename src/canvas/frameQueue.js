/**
 * Collects camera moves and applies them together, once per animation frame. A touchpad sends several
 * wheel events per frame; drawing after each one is wasted work and makes the canvas lag behind.
 *
 * `push(step)` takes a function `view => view`; `apply(steps)` gets every step since the last frame, in
 * order, so no movement is lost. `raf` / `caf` are injectable for tests.
 */
export function createFrameQueue(
    apply,
    raf = (fn) => requestAnimationFrame(fn),
    caf = (id) => cancelAnimationFrame(id),
) {
    let steps = [];
    let frame = null;

    function run() {
        const batch = steps;
        steps = [];
        frame = null;
        apply(batch);
    }

    return {
        push(step) {
            steps.push(step);
            if (frame === null) frame = raf(run);
        },
        /** Drop what is waiting (another document is shown, the canvas goes away). */
        clear() {
            if (frame !== null) caf(frame);
            steps = [];
            frame = null;
        },
    };
}
