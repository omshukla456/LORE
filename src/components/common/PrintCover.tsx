import { useId } from 'react';

const palettes = [
  ['#211e41', '#e86947', '#ffdc99'],
  ['#071c38', '#497dae', '#a9ffed'],
  ['#260e38', '#ad4897', '#ffc4a6'],
  ['#102b25', '#509684', '#f7de8c'],
  ['#231332', '#7253ba', '#ffb8c6'],
  ['#181821', '#937150', '#f9dfac'],
];

// Stable screen prints keep the same visual identity on slow or offline clients.
export function PrintCover({ title }: { title: string }) {
  const id = useId();
  let seed = 0;
  for (const char of title)
    seed = (Math.imul(seed, 31) + char.charCodeAt(0)) >>> 0;
  const [ink, mid, light] = palettes[seed % palettes.length];
  const disc = (seed % 80) + 110;
  return (
    <svg
      viewBox="0 0 300 400"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={title}
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={ink} />
          <stop offset=".58" stopColor={mid} />
          <stop offset="1" stopColor={ink} />
        </linearGradient>
      </defs>
      <rect width="300" height="400" fill={'url(#' + id + ')'} />
      {Array.from({ length: 68 }, (_, i) => (
        <circle
          key={i}
          cx={(seed + i * 137) % 300}
          cy={(i * i * 17) % 245}
          r={(i % 4) * 0.32}
          fill={light}
        />
      ))}
      <g
        transform={
          'translate(' + disc + ' 158) rotate(' + ((seed % 70) - 35) + ')'
        }
        fill={light}
      >
        <circle r="74" />
        {Array.from({ length: 5 }, (_, i) => (
          <circle
            key={i}
            r={80 + i * 7}
            fill="none"
            stroke={light}
            opacity={0.8 - i * 0.15}
            strokeWidth=".8"
          />
        ))}
        {seed % 2 === 0 ? (
          <circle cx="22" cy="-9" r="61" fill={ink} />
        ) : (
          <path
            fill={ink}
            d="M-150 0h300l-280 5zm0 16h300l-280 7zm0 17h300l-280 10z"
          />
        )}
        <ellipse rx="172" ry="18" fill="none" stroke={light} strokeWidth="2" />
      </g>
      {[0, 1, 2, 3].map((n) => (
        <path
          key={n}
          fill={ink}
          opacity={0.45 + n * 0.18}
          d={
            'M0 400 ' +
            Array.from({ length: 61 }, (_, i) => {
              const h =
                197 +
                n * 29 +
                26 * Math.sin(seed + n + i * 0.15) +
                14 * Math.cos(i * 0.34 + n) +
                4 * Math.sin(i * 41);
              return 'L' + i * 5 + ' ' + h;
            }).join(' ') +
            'V400Z'
          }
        />
      ))}
    </svg>
  );
}
