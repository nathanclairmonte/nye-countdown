import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { cellFills } from "@/lib/bar";

const row = { display: "flex", width: "100%" };

// the glass bar of the page at 7/6 of its size, in the CSS that satori supports
function GlassBar({ fills }) {
    return (
        <div
            style={{
                ...row,
                position: "relative",
                padding: "6px",
                gap: "4px",
                borderRadius: "14px",
                backgroundImage:
                    "linear-gradient(to bottom, rgba(255,255,255,0.11), rgba(255,255,255,0.03) 45%, rgba(255,255,255,0.07))",
                border: "1px solid rgba(255,255,255,0.14)",
                boxShadow: "0 0 80px -6px rgba(34,197,94,0.42)",
            }}
        >
            {fills.map((fill, i) => (
                <div
                    key={i}
                    style={{
                        display: "flex",
                        position: "relative",
                        width: "38px",
                        height: "46px",
                        borderRadius: "5px",
                        borderTopLeftRadius: i === 0 ? "9px" : "5px",
                        borderBottomLeftRadius: i === 0 ? "9px" : "5px",
                        borderTopRightRadius:
                            i === fills.length - 1 ? "9px" : "5px",
                        borderBottomRightRadius:
                            i === fills.length - 1 ? "9px" : "5px",
                        backgroundColor: "rgba(255,255,255,0.06)",
                        overflow: "hidden",
                    }}
                >
                    <div
                        style={{
                            width: `${fill * 100}%`,
                            height: "100%",
                            backgroundImage:
                                "linear-gradient(to bottom, #d3ffe0, #4ade80 16%, #22c55e 52%, #12813c 92%, #2fbf62)",
                        }}
                    />
                    {fill > 0 && fill < 1 && (
                        <div
                            style={{
                                position: "absolute",
                                top: 0,
                                left: `${fill * 38 - 2}px`,
                                width: "2px",
                                height: "46px",
                                backgroundColor: "#f4fff7",
                                boxShadow: "0 0 10px 2px #86efac",
                            }}
                        />
                    )}
                </div>
            ))}
            <div
                style={{
                    position: "absolute",
                    left: "7px",
                    top: "5px",
                    width: "834px",
                    height: "24px",
                    borderRadius: "9px",
                    backgroundImage:
                        "linear-gradient(to bottom, rgba(255,255,255,0.3), rgba(255,255,255,0.03))",
                }}
            />
        </div>
    );
}

// drawn as fading cells, because satori has no blur and does not mask a whole subtree
function Reflection({ fills }) {
    return (
        <div style={{ ...row, marginTop: "9px", padding: "0 7px", gap: "4px" }}>
            {fills.map((fill, i) => (
                <div
                    key={i}
                    style={{ display: "flex", width: "38px", height: "26px" }}
                >
                    <div
                        style={{
                            width: `${fill * 100}%`,
                            height: "100%",
                            borderRadius: "5px",
                            backgroundImage:
                                "linear-gradient(to bottom, rgba(34,197,94,0.2), rgba(34,197,94,0))",
                        }}
                    />
                </div>
            ))}
        </div>
    );
}

export default async function handler(req, res) {
    const progress = parseFloat(req.query.progress || "50");
    const fills = cellFills(progress);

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
                }}
            >
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        width: "850px",
                    }}
                >
                    <GlassBar fills={fills} />
                    <Reflection fills={fills} />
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
