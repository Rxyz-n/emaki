/** The drawing of `src/app/icon.svg`, inline so that the hair and the lines follow the accent. Decorative: the link around it has the name. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden className={className}>
      <g className="fill-logo stroke-logo-line" strokeWidth="22">
        <circle cx="84" cy="92" r="66" />
        <circle cx="428" cy="92" r="66" />
        <path d="M256 46C120 46 40 140 40 276V440C40 470 60 486 90 486H422C452 486 472 470 472 440V276C472 140 392 46 256 46Z" />
      </g>
      <path
        d="M104 262L190 226L222 170L262 232L318 170L340 226L408 262V400H104Z"
        fill="#FFE8DF"
      />
      <g className="fill-logo-line">
        <ellipse cx="180" cy="312" rx="34" ry="50" />
        <ellipse cx="332" cy="312" rx="34" ry="50" />
      </g>
      <circle cx="171" cy="294" r="15" fill="#FFFFFF" />
      <circle cx="323" cy="294" r="15" fill="#FFFFFF" />
      <rect
        x="40"
        y="384"
        width="432"
        height="90"
        rx="26"
        fill="#FFFFFF"
        className="stroke-logo-line"
        strokeWidth="22"
      />
      <path d="M216 384H296V474H216Z" fill="#E0508A" />
    </svg>
  );
}
