/*
 * How fast do you normally type? So your animal only smashes its keyboard when it's fast for you.
 * It's one number, it stays on your computer, and it doesn't know what you typed.
 */

const WINDOW = 2000, PAUSE = 700, FAST = 1.6;
export interface Habit { /** keys in 2 seconds */ normal: number; /** how often it was measured */ n: number; }
export const newHabit = (): Habit => ({ normal: 14, n: 0 });

export class Pace {
    private taps: number[] = [];
    private since = 0;   // when you started this stretch without a pause
    private last = 0;
    constructor(public habit: Habit) { }

    /** how many keys in 2 seconds is a lot for you. (Slow typers don't get angry from typing a bit less slowly, and mashing always works) */
    get limit() { return Math.min(34, Math.max(16, this.habit.normal * FAST)); }

    /** you hit a key. True: that's a lot faster than you normally type */
    tap(now: number) {
        if (now - this.last > PAUSE) this.since = now;
        this.last = now;
        this.taps.push(now);
        while (this.taps[0] <= now - WINDOW) this.taps.shift();
        const count = this.taps.length, fast = count >= this.limit;
        if (now - this.since >= WINDOW) {
            this.since = now;
            // a small step up or down each time, so it ends up in the middle, and a bit of mashing hardly changes it. The first few steps are bigger
            const { normal, n } = this.habit, step = Math.max(.2, 2 / (1 + n / 5));
            this.habit = { normal: normal + Math.max(-step, Math.min(step, count - normal)), n: n + 1 };
        }
        return fast;
    }
    /** sent: the next message starts from nothing */
    clear() { this.taps = []; this.since = this.last = 0; }
}
