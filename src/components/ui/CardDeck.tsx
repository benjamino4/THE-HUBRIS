import * as React from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
  type Transition,
} from 'motion/react';
import { cn } from '../../utils/cn';

/** Draw flick directions: up, down, left, right */
export type DrawDirection = 'up' | 'down' | 'left' | 'right';

/** Imperative ref handle exposed by CardDeck */
export interface CardDeckHandle {
  /** Programmatically flick/draw the top card in the specified direction (defaults to 'up') */
  draw: (direction?: DrawDirection) => void;
  /** Reset the deck stack back to index 0 (uncontrolled mode) */
  reset: () => void;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Shared spring for underlying cards stepping forward & snap-back bounce */
const slotSpring: Transition = { type: 'spring', stiffness: 320, damping: 32 };
/** Spring for flicked card exit inertia */
const flySpring: Transition = { type: 'spring', stiffness: 200, damping: 30 };

/** Deterministic slight tilt per index/depth so stacked cards read naturally */
function tiltForIndex(index: number, depth: number): number {
  if (depth === 0) return 0;
  let hash = 0;
  const key = `${index}`;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % 997;
  }
  const signed = (hash % 100) / 100 - 0.5;
  return Number((signed * 2 * (2 + depth)).toFixed(2));
}

function keyOf(node: React.ReactNode, fallback: number): React.Key {
  return React.isValidElement(node) && node.key != null ? node.key : fallback;
}

export interface CardDeckProps {
  /** Each direct child is rendered as one card in the stack (first item starts on top) */
  children: React.ReactNode;
  /** Controlled top-card index */
  index?: number;
  /** Uncontrolled initial top-card index */
  defaultIndex?: number;
  /** Fired whenever top card index advances or resets */
  onIndexChange?: (index: number) => void;
  /** Fired when a card is flicked out, with drawn index and direction */
  onDraw?: (index: number, direction: DrawDirection) => void;
  /** Whether drawn cards cycle back to the bottom (false shows remaining deck size & empty state) */
  loop?: boolean;
  /** Number of stacked layers rendered simultaneously */
  visibleCount?: number;
  /** Drag distance threshold (px) to trigger draw */
  drawThreshold?: number;
  /** Drag flick velocity threshold (px/s) to trigger draw */
  velocityThreshold?: number;
  /** Custom empty state shown when loop={false} and all cards are drawn */
  emptyState?: React.ReactNode;
  /** Dark fantasy or custom surface styles applied to each stacked card frame */
  cardClassName?: string;
  className?: string;
  ref?: React.Ref<CardDeckHandle>;
}

export function CardDeck({
  children,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  onDraw,
  loop = true,
  visibleCount = 3,
  drawThreshold = 96,
  velocityThreshold = 500,
  emptyState,
  cardClassName,
  className,
  ref,
}: CardDeckProps) {
  const reducedMotion = useReducedMotion();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const reduce = mounted && !!reducedMotion;

  const items = React.useMemo(() => React.Children.toArray(children), [children]);
  const count = items.length;
  const layers = Math.max(1, Math.round(visibleCount));

  const [internalTop, setInternalTop] = React.useState(defaultIndex);
  const isControlled = indexProp != null;
  const top = isControlled ? indexProp : internalTop;

  React.useEffect(() => {
    if (isControlled || count === 0) return;
    setInternalTop((t) => {
      if (loop) return ((t % count) + count) % count;
      return Math.min(Math.max(0, t), count);
    });
  }, [count, loop, isControlled]);

  const topCardRef = React.useRef<DeckCardHandle>(null);

  const handleExited = React.useCallback(
    (drawnIndex: number, direction: DrawDirection) => {
      onDraw?.(drawnIndex, direction);
      const next = loop ? (drawnIndex + 1) % Math.max(1, count) : drawnIndex + 1;
      if (!isControlled) setInternalTop(next);
      onIndexChange?.(next);
    },
    [onDraw, onIndexChange, loop, count, isControlled]
  );

  React.useImperativeHandle(
    ref,
    () => ({
      draw: (direction: DrawDirection = 'up') =>
        topCardRef.current?.flyOut(direction),
      reset: () => {
        if (!isControlled) setInternalTop(0);
        onIndexChange?.(0);
      },
    }),
    [isControlled, onIndexChange]
  );

  const depleted = !loop && top >= count;
  const visibleLayers = depleted
    ? 0
    : Math.min(layers, loop ? count : count - top);

  const stack: Array<{ itemIndex: number; depth: number }> = [];
  for (let d = 0; d < visibleLayers; d += 1) {
    const itemIndex = loop ? (((top + d) % count) + count) % count : top + d;
    stack.push({ itemIndex, depth: d });
  }

  const announce = depleted
    ? 'Deck depleted'
    : loop
      ? `Card ${count === 0 ? 0 : (((top % count) + count) % count) + 1} of ${count}`
      : `${Math.max(0, count - top)} remaining of ${count}`;

  return (
    <div
      role="group"
      aria-roledescription="card deck"
      aria-label="Draggable stacked card deck"
      data-testid="webber-card-deck"
      data-deck-remaining={Math.max(0, count - top)}
      data-deck-total={count}
      className={cn('relative isolate select-none', className)}
    >
      {stack.map(({ itemIndex, depth }) => {
        const isTop = depth === 0;
        return (
          <DeckCard
            key={keyOf(items[itemIndex], itemIndex)}
            ref={isTop ? topCardRef : undefined}
            itemIndex={itemIndex}
            depth={depth}
            zIndex={layers - depth}
            isTop={isTop}
            reduce={reduce}
            drawThreshold={drawThreshold}
            velocityThreshold={velocityThreshold}
            cardClassName={cardClassName}
            onExited={handleExited}
          >
            {items[itemIndex]}
          </DeckCard>
        );
      })}

      {depleted &&
        (emptyState ?? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-amber-400/35 bg-[#090612]/90 text-center text-sm text-amber-200/80">
            <p>Deck depleted</p>
          </div>
        ))}

      <span aria-live="polite" className="sr-only">
        {announce}
      </span>
    </div>
  );
}

interface DeckCardHandle {
  flyOut: (direction: DrawDirection) => void;
}

interface DeckCardProps {
  children: React.ReactNode;
  itemIndex: number;
  depth: number;
  zIndex: number;
  isTop: boolean;
  reduce: boolean;
  drawThreshold: number;
  velocityThreshold: number;
  cardClassName?: string;
  onExited: (itemIndex: number, direction: DrawDirection) => void;
  ref?: React.Ref<DeckCardHandle>;
}

function DeckCard({
  children,
  itemIndex,
  depth,
  zIndex,
  isTop,
  reduce,
  drawThreshold,
  velocityThreshold,
  cardClassName,
  onExited,
  ref,
}: DeckCardProps) {
  const cardEl = React.useRef<HTMLDivElement>(null);
  const dx = useMotionValue(0);
  const dy = useMotionValue(0);
  const opacity = useMotionValue(1);
  const dragTilt = useTransform(dx, [-160, 160], [-12, 12]);
  const leavingRef = React.useRef(false);
  const didDragRef = React.useRef(false);

  const restY = depth * 12;
  const restScale = 1 - depth * 0.048;
  const restRotate = reduce ? 0 : tiltForIndex(itemIndex, depth);

  const flyOut = React.useCallback(
    (direction: DrawDirection) => {
      if (leavingRef.current) return;
      leavingRef.current = true;

      const finish = () => {
        dx.set(0);
        dy.set(0);
        opacity.set(0);
        onExited(itemIndex, direction);
        animate(opacity, 1, { duration: 0.32, ease: EASE_OUT });
      };

      if (reduce) {
        animate(opacity, 0, { duration: 0.2, ease: EASE_OUT }).then(finish);
        return;
      }

      const w = cardEl.current?.offsetWidth ?? 260;
      const h = cardEl.current?.offsetHeight ?? 350;
      const targetX =
        direction === 'right'
          ? w * 1.4 + 120
          : direction === 'left'
            ? -(w * 1.4 + 120)
            : 0;
      const targetY =
        direction === 'down'
          ? h * 1.4 + 120
          : direction === 'up'
            ? -(h * 1.4 + 120)
            : 0;

      const ax = animate(dx, targetX, flySpring);
      const ay = animate(dy, targetY, flySpring);
      const primary = Math.abs(targetX) >= Math.abs(targetY) ? ax : ay;
      primary.then(finish);
    },
    [dx, dy, opacity, reduce, itemIndex, onExited]
  );

  React.useImperativeHandle(ref, () => ({ flyOut }), [flyOut]);

  function handleDragStart() {
    didDragRef.current = true;
  }

  function handleDragEnd(
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) {
    const { offset, velocity } = info;
    const distance = Math.hypot(offset.x, offset.y);
    const speed = Math.hypot(velocity.x, velocity.y);
    if (distance < 6) {
      didDragRef.current = false;
    } else {
      window.setTimeout(() => {
        didDragRef.current = false;
      }, 80);
    }
    const pastDistance = distance > drawThreshold;

    if (pastDistance || speed > velocityThreshold) {
      const reference = pastDistance ? offset : velocity;
      const direction: DrawDirection =
        Math.abs(reference.x) >= Math.abs(reference.y)
          ? reference.x > 0
            ? 'right'
            : 'left'
          : reference.y > 0
            ? 'down'
            : 'up';
      flyOut(direction);
    } else {
      animate(dx, 0, slotSpring);
      animate(dy, 0, slotSpring);
    }
  }

  function handleClickCapture(event: React.MouseEvent<HTMLDivElement>) {
    if (didDragRef.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!isTop) return;
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    const map: Record<string, DrawDirection> = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right',
    };
    const direction = map[event.key];
    if (direction) {
      event.preventDefault();
      flyOut(direction);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      flyOut('up');
    }
  }

  return (
    <motion.div
      className={cn(
        'absolute inset-0',
        depth === 0 ? '' : 'will-change-transform'
      )}
      style={{ zIndex, pointerEvents: isTop ? 'auto' : 'none' }}
      initial={
        reduce ? false : { opacity: 0, y: restY + 14, scale: restScale - 0.06 }
      }
      animate={{ opacity: 1, y: restY, scale: restScale, rotate: restRotate }}
      transition={slotSpring}
    >
      <motion.div
        ref={cardEl}
        data-testid={isTop ? 'deck-top-draggable-card' : undefined}
        className={cn(
          'h-full w-full outline-none',
          isTop && !reduce
            ? 'cursor-grab active:cursor-grabbing'
            : 'cursor-default'
        )}
        style={{
          x: dx,
          y: dy,
          rotate: reduce ? 0 : dragTilt,
          opacity,
          touchAction: isTop && !reduce ? 'none' : 'auto',
        }}
        drag={isTop && !reduce ? true : false}
        dragElastic={0.55}
        dragMomentum={false}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onClickCapture={handleClickCapture}
        role={isTop ? 'group' : undefined}
        aria-roledescription={isTop ? 'top deck card' : undefined}
        aria-label={
          isTop
            ? 'Drag or press arrow keys to flick card from stack'
            : undefined
        }
        tabIndex={isTop ? 0 : -1}
        aria-hidden={isTop ? undefined : true}
        onKeyDown={handleKeyDown}
      >
        <div
          className={cn(
            'h-full w-full overflow-hidden rounded-2xl border shadow-lg',
            cardClassName
          )}
        >
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
}
