import { ImageResponse } from "next/og";

export const alt = "RetrofitIE, an Irish home retrofit planner";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Thermal ramp, cold to hot, used as the one graphic element. */
const RAMP = ["#63c6de", "#4f9fae", "#6f7d7a", "#c07a44", "#ff6a1a"];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0b0e10",
          padding: "60px 68px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ width: 18, height: 18, backgroundColor: "#ff6a1a" }} />
          <div
            style={{
              marginLeft: 18,
              fontSize: 22,
              letterSpacing: 4,
              color: "#9aa5a9",
            }}
          >
            IRELAND / HOME RETROFIT PLANNER
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 124,
              lineHeight: 1,
              letterSpacing: -5,
              color: "#f4f1ea",
            }}
          >
            RetrofitIE
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: 30,
              fontSize: 40,
              lineHeight: 1.25,
              color: "#9aa5a9",
            }}
          >
            <span>The grants, the cost,</span>
            <span>and the order to do the work in.</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", width: "100%", height: 8 }}>
            {RAMP.map((color) => (
              <div
                key={color}
                style={{ display: "flex", flex: 1, backgroundColor: color }}
              />
            ))}
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 22,
              fontSize: 21,
              letterSpacing: 2,
              color: "#9aa5a9",
            }}
          >
            <span>FREE. ANONYMOUS. NO ACCOUNT.</span>
            <span>SEAI GRANTS, COSTS, BER</span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
