import type { ColorValue } from "react-native";
import { useColorScheme } from "react-native";
import Svg, { Defs, G, LinearGradient, Path, Stop } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);

// Path data and gradients copied from cookie-brand/svg/cookie-wordmark-{light,dark}.svg; do not redraw or recolor.
const WORDMARK_PATHS = [
  "M5815 6495 c-5 -2 -22 -6 -37 -9 -37 -8 -98 -63 -114 -103 -18 -42 -21 -1844 -3 -1890 13 -35 45 -70 84 -91 23 -13 61 -16 170 -17 163 0 199 12 243 78 26 39 27 46 32 227 l5 186 150 -174 c294 -342 251 -317 540 -317 227 0 254 7 281 71 18 44 10 74 -35 128 -35 42 -471 536 -518 587 -23 25 -23 25 242 315 280 307 295 328 264 383 -33 58 -66 66 -274 66 -257 0 -233 13 -468 -254 l-187 -212 0 428 c0 268 -4 442 -11 466 -16 57 -63 104 -122 122 -44 13 -212 20 -242 10z",
  "M7479 6477 c-148 -56 -220 -194 -177 -341 19 -65 110 -150 183 -172 275 -79 498 216 319 424 -59 69 -113 95 -208 99 -51 2 -94 -2 -117 -10z",
  "M4460 6004 c-217 -46 -420 -158 -601 -331 -53 -51 -101 -93 -105 -93 -5 0 -45 36 -89 80 -211 213 -434 306 -730 304 -411 -3 -729 -219 -827 -560 -32 -112 -32 -305 0 -417 83 -289 313 -512 609 -588 95 -24 316 -26 421 -4 199 41 378 144 540 308 l73 74 62 -65 c246 -256 536 -368 861 -332 529 59 875 477 781 941 -18 93 -77 228 -127 292 -17 23 -32 43 -33 44 -1 2 -19 -6 -39 -17 -115 -58 -247 -17 -290 90 -16 39 -17 40 -66 40 -28 0 -65 6 -83 14 -69 30 -127 122 -127 202 0 34 0 34 -82 33 -46 0 -112 -7 -148 -15z m-1348 -521 c287 -135 295 -475 14 -613 -161 -80 -347 -54 -474 64 -192 179 -105 485 161 572 77 25 220 14 299 -23z m1609 10 c253 -93 324 -394 132 -562 -252 -223 -673 -73 -673 239 0 250 283 419 541 323z",
  "M1075 5994 c-388 -82 -666 -416 -666 -799 0 -390 281 -721 680 -801 103 -20 323 -15 416 11 158 43 401 199 452 290 87 156 -26 345 -207 345 -73 0 -124 -25 -183 -89 -31 -35 -70 -63 -115 -84 -63 -30 -73 -32 -182 -32 -108 0 -119 2 -181 31 -139 66 -209 168 -209 304 0 136 70 238 209 304 62 29 73 31 181 31 133 0 188 -20 312 -112 104 -78 185 -90 276 -44 118 61 160 197 99 322 -63 134 -291 281 -499 323 -97 20 -288 20 -383 0z",
  "M8630 5935 c-365 -82 -611 -397 -612 -785 -1 -364 202 -642 547 -747 87 -26 351 -26 450 1 142 38 256 103 357 202 74 73 96 126 75 177 -19 45 -38 57 -177 113 -131 53 -155 53 -222 -3 -79 -66 -140 -88 -248 -88 -107 0 -167 23 -233 89 -37 37 -83 123 -72 134 4 4 222 9 485 12 460 5 479 6 500 25 54 48 65 166 30 311 -62 261 -243 458 -495 541 -100 32 -282 41 -385 18z m295 -394 c27 -12 64 -33 82 -47 34 -26 90 -111 79 -121 -8 -9 -574 -9 -582 0 -4 4 6 28 22 54 76 123 259 176 399 114z",
  "M7436 5885 c-50 -18 -94 -60 -107 -105 -6 -23 -9 -252 -7 -661 3 -626 3 -626 31 -662 39 -51 74 -67 165 -74 171 -13 254 13 299 92 23 40 23 40 23 658 0 533 -2 623 -15 654 -37 89 -89 113 -240 112 -67 0 -125 -5 -149 -14z",
];

const WORDMARK_TRANSFORM = "translate(0,1024) scale(0.1,-0.1)";
const WORDMARK_ASPECT_RATIO = 952 / 252;
const GRADIENT_ID = "cookie-wordmark-gradient";

const LIGHT_STOPS = [
  ["0", "#E9782C"],
  ["0.38", "#F07A33"],
  ["0.52", "#EE4F55"],
  ["0.75", "#D8436A"],
  ["1", "#B93A6E"],
] as const;

const DARK_STOPS = [
  ["0", "#FFFFFF"],
  ["0.1", "#FFFFFF"],
  ["0.22", "#FCD9BF"],
  ["0.38", "#F8873F"],
  ["0.52", "#F05D5E"],
  ["0.66", "#F5A3A6"],
  ["0.82", "#FBE3E3"],
  ["0.94", "#FFFFFF"],
] as const;

// Without a tint the brand gradient for the current scheme renders; a tint gives a single-color
// silhouette for icon slots and highlighted states.
export function CookieWordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  const scheme = useColorScheme();
  const tinted = props.color !== undefined || props.colorClassName !== undefined;
  const stops = scheme === "dark" ? DARK_STOPS : LIGHT_STOPS;
  return (
    <Svg
      accessibilityLabel="Cookie"
      height={props.height}
      width={props.height * WORDMARK_ASPECT_RATIO}
      viewBox="20 354 952 252"
    >
      {tinted ? null : (
        <Defs>
          <LinearGradient
            id={GRADIENT_ID}
            gradientUnits="userSpaceOnUse"
            x1="400"
            y1="0"
            x2="9520"
            y2="0"
          >
            {stops.map(([offset, color]) => (
              <Stop key={offset} offset={offset} stopColor={color} />
            ))}
          </LinearGradient>
        </Defs>
      )}
      <G transform={WORDMARK_TRANSFORM}>
        {WORDMARK_PATHS.map((d) => (
          <ThemedPath
            key={d}
            d={d}
            color={props.color}
            colorClassName={props.colorClassName}
            fill={tinted ? "currentColor" : `url(#${GRADIENT_ID})`}
          />
        ))}
      </G>
    </Svg>
  );
}
