import { useId } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

const BULBS = [
  { x: 55, y: 24, color: '#F6E29D', delay: '0s' },
  { x: 145, y: 37, color: '#E11D48', delay: '0.6s' },
  { x: 240, y: 41, color: '#D4AF37', delay: '1.2s' },
  { x: 338, y: 35, color: '#FFFDF7', delay: '0.3s' },
  { x: 432, y: 23, color: '#10B981', delay: '1.5s' },
  { x: 528, y: 35, color: '#F6E29D', delay: '0.9s' },
  { x: 625, y: 42, color: '#D4AF37', delay: '0.4s' },
  { x: 720, y: 35, color: '#E11D48', delay: '1.7s' },
  { x: 816, y: 23, color: '#FFFDF7', delay: '0.8s' },
  { x: 912, y: 35, color: '#D4AF37', delay: '1.1s' },
  { x: 1008, y: 42, color: '#10B981', delay: '0.2s' },
  { x: 1102, y: 34, color: '#F6E29D', delay: '1.4s' },
  { x: 1165, y: 24, color: '#E11D48', delay: '0.5s' },
];

interface SnowGarlandDividerProps {
  showLights?: boolean;
}

/**
 * Architectural snow-accumulation ledge with twinkling European fairy lights.
 */
export function SnowGarlandDivider({ showLights = true }: SnowGarlandDividerProps) {
  const reducedMotion = useReducedMotion();
  const ridgeGradId = useId();

  return (
    <div aria-hidden="true" className="relative z-10 w-full select-none overflow-hidden py-2">
      {/* Subtle golden seam */}
      <div className="mx-auto h-px max-w-6xl bg-gradient-to-r from-transparent via-[#D4AF37]/45 to-transparent" />

      {/* Delicate snow accumulation ridge */}
      <svg
        viewBox="0 0 1200 48"
        preserveAspectRatio="none"
        className="mx-auto block h-8 w-full max-w-7xl opacity-85"
      >
        <defs>
          <linearGradient id={ridgeGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFDF7" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FFFDF7" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0,12 C120,26 240,2 380,18 C520,34 650,4 800,19 C950,33 1080,6 1200,16 L1200,48 L0,48 Z"
          fill={`url(#${ridgeGradId})`}
        />
      </svg>

      {showLights && (
        <svg
          viewBox="0 0 1200 60"
          preserveAspectRatio="xMidYMid slice"
          className="mx-auto -mt-8 block h-14 w-full max-w-6xl"
        >
          <path
            d="M0,14 Q195,52 400,20 T800,20 T1200,16"
            fill="none"
            stroke="rgba(212, 175, 55, 0.38)"
            strokeWidth="1.6"
          />
          {BULBS.map((bulb, index) => (
            <g key={index}>
              <line
                x1={bulb.x}
                y1={bulb.y - 7}
                x2={bulb.x}
                y2={bulb.y}
                stroke="rgba(212,175,55,0.5)"
                strokeWidth="1"
              />
              <circle
                cx={bulb.x}
                cy={bulb.y + 4}
                r="10"
                fill={bulb.color}
                opacity={reducedMotion ? 0.18 : 0.22}
              >
                {!reducedMotion && (
                  <animate
                    attributeName="opacity"
                    values="0.12;0.34;0.12"
                    dur="2.8s"
                    begin={bulb.delay}
                    repeatCount="indefinite"
                  />
                )}
              </circle>
              <ellipse
                cx={bulb.x}
                cy={bulb.y + 4}
                rx="3.4"
                ry="5"
                fill={bulb.color}
              >
                {!reducedMotion && (
                  <animate
                    attributeName="opacity"
                    values="0.55;1;0.55"
                    dur="2.8s"
                    begin={bulb.delay}
                    repeatCount="indefinite"
                  />
                )}
              </ellipse>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
