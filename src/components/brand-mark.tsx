/**
 * SANDI symbol — flat redraw of the owner-approved mark:
 * an S ribbon with a document fold (top corner) and a verification
 * check forming the lower terminal. Navy #0a2a52 / teal #0e9b8e.
 * `tone="light"` renders the white-on-navy variant for the sidebar.
 */
export function BrandMark({
  size = 40,
  tone = "dark",
}: {
  size?: number;
  tone?: "dark" | "light";
}) {
  const main = tone === "light" ? "#ffffff" : "#0a2a52";
  const teal = "#0e9b8e";
  const ribbon =
    "M47 15 H29 C20.5 15 16 19.2 16 25.2 C16 31.2 21 34.2 29 36.2 L38 38.4 C45.6 40.3 49 43.4 49 48 C49 53.6 44.2 57 36.5 57 H17";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="SANDI"
      focusable="false"
    >
      {/* top arc + lower terminal (navy / white) */}
      <path
        d={ribbon}
        fill="none"
        stroke={main}
        strokeWidth="10.5"
        strokeLinecap="butt"
        strokeDasharray="43 55 60"
      />
      {/* middle diagonal ribbon (teal) */}
      <path
        d={ribbon}
        fill="none"
        stroke={teal}
        strokeWidth="10.5"
        strokeLinecap="butt"
        strokeDasharray="0 45 50 70"
      />
      {/* document fold, top corner */}
      <path d="M47 4.5 L59 16.5 H47 Z" fill={main} />
      <path d="M52.5 21.5 L59 16.5 V27 Z" fill={main} opacity="0.92" />
      {/* verification check as lower terminal */}
      <path
        d="M31 47.5 L39.5 55.5 L55 37.5"
        fill="none"
        stroke={teal}
        strokeWidth="6.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}
