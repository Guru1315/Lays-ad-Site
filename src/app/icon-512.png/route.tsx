import { ImageResponse } from "next/og";

export const runtime = "edge";
export const contentType = "image/png";

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg, #e9213b 0%, #c8102e 58%, #680817 100%)",
        }}
      >
        <div
          style={{
            width: "72%",
            height: "72%",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#ffd400",
            boxShadow: "0 22px 60px rgba(0,0,0,.24)",
          }}
        >
          <div
            style={{
              width: "72%",
              height: "52%",
              borderRadius: "34px",
              border: "13px solid white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#c8102e",
              background: "#fff7dc",
              fontSize: 144,
              fontWeight: 900,
              letterSpacing: "-14px",
            }}
          >
            CL
          </div>
        </div>
      </div>
    ),
    { width: 512, height: 512 },
  );
}
