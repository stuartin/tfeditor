// Generates assets/tfeditor.ico from the repo's .static/icon.svg.
//
//   bun run icon
//
// Rasterizes the SVG onto a <canvas> at each icon size inside Bun.WebView (a
// headless browser built into Bun: WebKit on macOS, an installed Chrome/Edge
// elsewhere), then packs the PNGs into the .ico format. No npm dependencies.
// The .ico is committed, so builds don't run this; rerun it after changing the SVG.
//
// Only Windows executables can embed an icon (Bun's `compile.windows.icon`).
// macOS and Linux CLI binaries have nowhere to store one.
import { join } from "node:path";

const svg = join(import.meta.dir, "../../../.static/icon.svg");
const out = join(import.meta.dir, "../assets/tfeditor.ico");
const sizes = [16, 24, 32, 48, 64, 128, 256];

const pngs = await rasterize(await Bun.file(svg).text(), sizes);
await Bun.write(out, ico(sizes, pngs));
console.log(`Wrote ${out} (${sizes.join(", ")} px)`);

/** Draws `svg` onto a canvas at each size in a headless browser; returns PNG bytes per size. */
async function rasterize(svg: string, sizes: number[]): Promise<Uint8Array[]> {
    await using view = new Bun.WebView();
    await view.navigate("data:text/html,<!doctype html>");

    const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
    const dataUrls: string[] = await view.evaluate(`(async () => {
        const img = new Image();
        img.src = ${JSON.stringify(src)};
        await img.decode();
        return ${JSON.stringify(sizes)}.map((size) => {
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = size;
            const ctx = canvas.getContext("2d");
            ctx.imageSmoothingQuality = "high";
            ctx.drawImage(img, 0, 0, size, size);
            return canvas.toDataURL("image/png");
        });
    })()`);

    return dataUrls.map((url) => Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
}

/** Packs PNG images into an .ico (PNG entries, supported since Windows Vista). */
function ico(sizes: number[], pngs: Uint8Array[]): Uint8Array {
    const headerSize = 6 + 16 * pngs.length;
    const total = headerSize + pngs.reduce((n, png) => n + png.length, 0);
    const bytes = new Uint8Array(total);
    const view = new DataView(bytes.buffer);

    view.setUint16(2, 1, true); // type: icon
    view.setUint16(4, pngs.length, true);

    let offset = headerSize;
    pngs.forEach((png, i) => {
        const entry = 6 + 16 * i;
        const size = sizes[i]!;
        view.setUint8(entry, size >= 256 ? 0 : size); // width (0 = 256)
        view.setUint8(entry + 1, size >= 256 ? 0 : size); // height
        view.setUint16(entry + 4, 1, true); // colour planes
        view.setUint16(entry + 6, 32, true); // bits per pixel
        view.setUint32(entry + 8, png.length, true);
        view.setUint32(entry + 12, offset, true);
        bytes.set(png, offset);
        offset += png.length;
    });
    return bytes;
}
