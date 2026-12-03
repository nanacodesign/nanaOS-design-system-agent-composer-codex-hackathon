export type MotionTiming = { duration: number; easing: string };
export declare function resolveMotionTiming(target: Element, intent: string): MotionTiming;
export declare function observeMotionTiming(target: Element, intent: string, listener: (timing: MotionTiming) => void): { release(): void };
