import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { cellFills } from "@/lib/bar";

export default async function handler(req, res) {
    const progress = parseFloat(req.query.progress || "50");

    const fontData = await readFile(
        join(process.cwd(), "public/fonts/PTMono-Regular.ttf")
    );

    const image = new ImageResponse(
        (
            <div
                style={{
                    background: "black",
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "20px",
                }}
            >
                <div
                    style={{
                        // 20 whole 40px cells, 19 gaps of 2px and 2px of padding on each side
                        width: "842px",
                        background: "#4B5563",
                        borderRadius: "4px",
                        padding: "2px",
                        display: "flex",
                    }}
                >
                    {cellFills(progress).map((fill, i) => (
                        <div
                            key={i}
                            style={{
                                flex: 1,
                                height: "40px",
                                marginLeft: i > 0 ? "2px" : "0",
                                borderRadius: "1px",
                                overflow: "hidden",
                                display: "flex",
                            }}
                        >
                            <div
                                style={{
                                    width: `${fill * 100}%`,
                                    height: "100%",
                                    backgroundColor: "#22C55E",
                                    opacity: 0.9,
                                }}
                            />
                        </div>
                    ))}
                </div>
                <div
                    style={{
                        fontSize: 48,
                        color: "white",
                        fontFamily: "PT Mono",
                        display: "flex",
                    }}
                >
                    {progress.toFixed(1)}% of the way to{" "}
                    {new Date().getFullYear() + 1}!
                </div>
            </div>
        ),
        {
            width: 1200,
            height: 630,
            fonts: [
                {
                    name: "PT Mono",
                    data: fontData,
                    weight: 400,
                    style: "normal",
                },
            ],
        }
    );

    res.setHeader("content-type", "image/png");
    res.setHeader(
        "cache-control",
        "public, immutable, no-transform, max-age=31536000"
    );
    res.send(Buffer.from(await image.arrayBuffer()));
}
