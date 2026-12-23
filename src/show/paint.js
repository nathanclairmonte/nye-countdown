const glows = new Map();

/** A soft round glow as an image, because shadowBlur is too slow for hundreds of dots. */
export function glow(hue, saturation) {
    const key = `${hue}|${saturation}`;
    if (!glows.has(key)) {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 64;
        const ctx = canvas.getContext("2d");
        const fill = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        fill.addColorStop(0, `hsla(${hue},${saturation}%,62%,.55)`);
        fill.addColorStop(0.35, `hsla(${hue},${saturation}%,52%,.16)`);
        fill.addColorStop(1, `hsla(${hue},${saturation}%,50%,0)`);
        ctx.fillStyle = fill;
        ctx.fillRect(0, 0, 64, 64);
        glows.set(key, canvas);
    }
    return glows.get(key);
}

export const clearGlows = () => glows.clear();

export function drawGlow(ctx, image, x, y, radius) {
    ctx.drawImage(image, x - radius, y - radius, radius * 2, radius * 2);
}

export function drawPixel(ctx, x, y, size) {
    ctx.beginPath();
    // Firefox 111 can run the site but has no roundRect
    if (ctx.roundRect)
        ctx.roundRect(x - size / 2, y - size / 2, size, size, size * 0.24);
    else ctx.rect(x - size / 2, y - size / 2, size, size);
    ctx.fill();
}
