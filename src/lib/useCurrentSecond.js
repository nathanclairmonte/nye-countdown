import { useSyncExternalStore } from "react";

const readSecond = () => Math.floor(Date.now() / 1000);

function subscribe(onChange) {
    let timer;
    // aim at the next second boundary every time, because setInterval drifts away from it
    const tick = () => {
        clearTimeout(timer);
        timer = setTimeout(tick, 1000 - (Date.now() % 1000));
        onChange();
    };
    tick();
    // browsers slow timers down in hidden tabs, so catch up at once when the tab returns
    document.addEventListener("visibilitychange", tick);
    return () => {
        clearTimeout(timer);
        document.removeEventListener("visibilitychange", tick);
    };
}

/** The current epoch second, or null on the server, which does not know the visitor's clock. */
export function useCurrentSecond() {
    return useSyncExternalStore(subscribe, readSecond, () => null);
}
