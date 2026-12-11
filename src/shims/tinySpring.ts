export interface TinySpringConfig {
  stiffness?: number;
  damping?: number;
  precision?: number;
}

/**
 * Native ESM wrapper for tiny-spring so Vite 8 / Rolldown pre-bundling of
 * @aufe/card-animation-react receives a callable default export directly.
 */
export default function Spring(
  initialPosition = 0,
  { stiffness = 200, damping = 10, precision = 100 }: TinySpringConfig = {}
) {
  let position = initialPosition;
  let endPosition = initialPosition;
  const secPerFrame = 1 / 60;
  let velocity = 0;
  let onUpdate: (v: number) => void = () => {};
  let onRest: (v: number) => void = () => {};
  let raf = 0;

  const interpolate = () => {
    const distance = endPosition - position;
    const acceleration = stiffness * distance - damping * velocity;
    const newVelocity = velocity + acceleration * secPerFrame;
    const newPosition = position + newVelocity * secPerFrame;
    const isComplete =
      Math.abs(newVelocity) < 1 / precision &&
      Math.abs(newPosition - endPosition) < 1 / precision;

    position = isComplete ? endPosition : newPosition;
    velocity = isComplete ? 0 : newVelocity;
    onUpdate(position);

    if (!isComplete) {
      raf = requestAnimationFrame(interpolate);
    } else {
      raf = 0;
      onRest(position);
    }
  };

  return {
    setValue(v = 0) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      velocity = 0;
      position = endPosition = v;
      onUpdate(position);
    },
    transitionTo(v = 0) {
      if (v === endPosition && position === v && velocity === 0) {
        return;
      }
      if (raf) cancelAnimationFrame(raf);
      endPosition = v;
      raf = requestAnimationFrame(interpolate);
    },
    onUpdate(fn: (v: number) => void = () => {}) {
      onUpdate = fn;
      fn(position);
    },
    onRest(fn: (v: number) => void = () => {}) {
      onRest = fn;
    },
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      onUpdate = () => {};
      onRest = () => {};
    },
  };
}
