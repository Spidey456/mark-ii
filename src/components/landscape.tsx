// El paisaje que se ve a través del cristal: cielo, astro y cordilleras de olas. Sin él, el
// cristal no tendría nada que dejar ver. Es un dibujo quieto y decorativo; todos sus colores
// salen de los tokens --sky/--orb/--ridge de globals.css.

const RIDGES = [
  {
    fill: "var(--ridge-1)",
    d: "M0 420C120 300 230 210 350 262C480 318 560 470 720 420C880 370 960 210 1120 250C1260 286 1340 380 1440 340V900H0Z",
    lines: [
      "M0 470C130 350 240 262 356 312C486 366 570 510 724 464C884 416 968 262 1122 300C1260 334 1342 424 1440 388",
      "M0 520C140 402 250 316 362 362C492 414 580 552 728 508C888 462 976 314 1124 350C1260 382 1344 468 1440 436",
    ],
  },
  {
    fill: "var(--ridge-2)",
    d: "M0 560C160 480 260 400 420 452C580 504 660 600 840 540C1010 484 1100 400 1250 440C1340 464 1400 510 1440 520V900H0Z",
    lines: [
      "M0 604C160 526 264 450 424 500C584 550 666 640 844 584C1012 530 1104 448 1252 486C1342 508 1400 552 1440 562",
      "M0 648C160 572 268 500 428 548C588 596 672 680 848 628C1014 576 1108 496 1254 532C1344 552 1400 594 1440 604",
    ],
  },
  {
    fill: "var(--ridge-3)",
    d: "M0 640C120 600 210 640 340 680C520 736 640 620 800 610C980 598 1080 700 1220 690C1320 682 1390 640 1440 620V900H0Z",
    lines: [
      "M0 684C120 644 212 684 342 722C522 776 642 664 802 652C982 640 1082 740 1222 730C1322 722 1392 682 1440 662",
    ],
  },
  {
    fill: "var(--ridge-4)",
    d: "M0 790C140 720 250 700 400 744C560 792 680 820 850 776C1020 732 1160 730 1280 770C1350 794 1410 800 1440 796V900H0Z",
    lines: [
      "M0 830C142 762 252 742 402 784C562 830 682 856 852 814C1022 772 1162 770 1282 808C1352 830 1410 836 1440 832",
    ],
  },
];

function Ridges() {
  return RIDGES.map((r) => (
    <g key={r.fill}>
      <path d={r.d} fill={r.fill} />
      {r.lines.map((line) => (
        <path
          key={line}
          d={line}
          fill="none"
          stroke="var(--ridge-line)"
          strokeWidth={1.25}
        />
      ))}
    </g>
  ));
}

/** Fondo de toda la app: fijo, detrás de todo. */
export function Landscape() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 bg-linear-to-b from-(--sky-top) to-(--sky-low)"
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        className="size-full"
      >
        <circle cx="300" cy="190" r="120" fill="var(--orb)" />
        <Ridges />
      </svg>
    </div>
  );
}

/** El mismo paisaje como ilustración dentro de una tarjeta. */
export function LandscapeArt({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 150 1440 640"
      preserveAspectRatio="xMidYMin slice"
      className={className}
    >
      <circle cx="690" cy="330" r="80" fill="var(--orb)" />
      <Ridges />
    </svg>
  );
}
