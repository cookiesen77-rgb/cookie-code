import type { SVGProps } from "react";
import { useId } from "react";

// Copied from cookie-brand/svg/cookie-mark.svg; do not redraw or recolor.
const MARK_PATH =
  "M512 250a262 262 0 1 1 0 524a262 262 0 1 1 0-524zM512 370a142 142 0 1 0 0 284a142 142 0 1 0 0-284z";

// The mark is square; use it wherever the wordmark would be illegible at icon size.
export function CookieMark(props: SVGProps<SVGSVGElement>) {
  const id = useId();
  const gradientId = `${id}-gradient`;
  const maskId = `${id}-bite`;
  return (
    <svg {...props} viewBox="240 240 544 544" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient
          id={gradientId}
          gradientUnits="userSpaceOnUse"
          x1="300"
          y1="724"
          x2="724"
          y2="300"
        >
          {/* oxlint-disable-next-line shadcn/no-raw-colors -- brand gradient, do not recolor */}
          <stop offset="0" stopColor="#F8873F" />
          {/* oxlint-disable-next-line shadcn/no-raw-colors -- brand gradient, do not recolor */}
          <stop offset="1" stopColor="#F05D5E" />
        </linearGradient>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
          {/* oxlint-disable-next-line shadcn/no-raw-colors -- SVG mask luminance, not a theme color */}
          <rect width="1024" height="1024" fill="#fff" />
          {/* oxlint-disable-next-line shadcn/no-raw-colors -- SVG mask luminance, not a theme color */}
          <circle cx="726" cy="330" r="50" fill="#000" />
          {/* oxlint-disable-next-line shadcn/no-raw-colors -- SVG mask luminance, not a theme color */}
          <circle cx="645" cy="268" r="44" fill="#000" />
        </mask>
      </defs>
      <path
        mask={`url(#${maskId})`}
        fill={`url(#${gradientId})`}
        fillRule="evenodd"
        d={MARK_PATH}
      />
    </svg>
  );
}
