import type { LandmarkId, PlayerAvatarId } from "@/lib/mockGame";

/** Isometric 3D House SVG — roof dynamically colored by the current owner */
export function House3DIcon({
  ownerColor = "#059669",
  starter = false,
  className = "h-3.5 w-3.5",
}: {
  ownerColor?: string;
  starter?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={`building-3d shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Ground contact shadow */}
      <ellipse cx="16" cy="27.5" rx="11" ry="3" fill="rgba(15,23,42,0.24)" />
      {/* Left front wall */}
      <polygon points="6,15 16,20.5 16,28 6,22.5" fill="#FFFDF8" />
      {/* Right shaded wall */}
      <polygon points="26,15 16,20.5 16,28 26,22.5" fill="#E2E8F0" />
      {/* Door (owner accent) & warm window */}
      <polygon points="10,20 13,21.6 13,26.3 10,24.7" fill={ownerColor} />
      <polygon points="19.5,20 22.5,18.4 22.5,21.5 19.5,23.1" fill="#FDE047" />
      {/* Isometric pitched roof colored by current owner */}
      <polygon points="16,5 4,14.5 16,20.8" fill={ownerColor} />
      <polygon points="16,5 28,14.5 16,20.8" fill={ownerColor} />
      {/* Light tint on starter roof & 3D dark shading on right roof slope */}
      {starter && (
        <polygon
          points="16,5 4,14.5 16,20.8 28,14.5"
          fill="rgba(255,255,255,0.22)"
        />
      )}
      <polygon points="16,5 28,14.5 16,20.8" fill="rgba(15,23,42,0.28)" />
      {/* Crisp roof highlight ridge */}
      <line
        x1="16"
        y1="5.5"
        x2="16"
        y2="20.4"
        stroke="rgba(255,255,255,0.6)"
        strokeWidth="1.2"
      />
    </svg>
  );
}

/** Isometric 3D Hotel SVG — tower colored by current owner + golden crown roof */
export function Hotel3DIcon({
  ownerColor = "#E11D48",
  className = "h-5 w-5",
}: {
  ownerColor?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 36 36"
      className={`building-3d shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Deeper 3D contact shadow */}
      <ellipse cx="18" cy="31.5" rx="13" ry="3.4" fill="rgba(15,23,42,0.3)" />
      {/* Left tower face (owner color) */}
      <polygon points="6,11 18,17.5 18,32 6,25.5" fill={ownerColor} />
      {/* Right shaded tower face (owner color + 3D shadow overlay) */}
      <polygon points="30,11 18,17.5 18,32 30,25.5" fill={ownerColor} />
      <polygon points="30,11 18,17.5 18,32 30,25.5" fill="rgba(15,23,42,0.32)" />
      {/* Top golden terrace roof */}
      <polygon points="18,4.5 6,11 18,17.5 30,11" fill="#FBBF24" />
      <polygon points="18,6.5 9.5,11 18,15.5 26.5,11" fill="#FEF08A" />
      {/* Golden crown penthouse */}
      <polygon points="18,2 14,5.5 18,7.8 22,5.5" fill="#F59E0B" />
      {/* Glowing windows left */}
      <polygon points="9,15 11.5,16.3 11.5,18.8 9,17.5" fill="#FEF08A" />
      <polygon points="13.2,17.3 15.7,18.6 15.7,21.1 13.2,19.8" fill="#FEF08A" />
      <polygon points="9,20 11.5,21.3 11.5,23.8 9,22.5" fill="#FEF08A" />
      {/* Glowing windows right */}
      <polygon points="20.5,18.6 23,17.3 23,19.8 20.5,21.1" fill="#FDE047" />
      <polygon points="24.5,16.4 27,15.1 27,17.6 24.5,18.9" fill="#FDE047" />
      <polygon points="20.5,23.6 23,22.3 23,24.8 20.5,26.1" fill="#FDE047" />
      {/* Grand gold entrance */}
      <polygon points="13,24.2 16.5,26 16.5,31.1 13,29.3" fill="#F59E0B" />
    </svg>
  );
}

/**
 * Option C (Responsive 3D Buildings colored by current owner):
 * - Board >= 480px: 1 starter house on buy (houses=0), 1-4 owner-colored 3D houses, or 1 Hotel (houses=5).
 * - Board < 480px: compact 1 house + xN badge, or 1 3D Hotel.
 */
export function PropertyBuildings3D({
  houses,
  ownerColor,
}: {
  houses: number;
  ownerColor?: string;
}) {
  if (!ownerColor) return null;

  if (houses >= 5) {
    return (
      <span
        key={`hotel-${ownerColor}`}
        aria-label="1 khách sạn 3D"
        className="animate-build-pop pointer-events-none z-10 inline-flex items-center justify-center"
      >
        <Hotel3DIcon
          ownerColor={ownerColor}
          className="h-4 w-4 @[480px]:h-6 @[480px]:w-6"
        />
      </span>
    );
  }

  const isStarter = houses === 0;
  const displayCount = Math.max(1, Math.min(houses, 4));

  return (
    <span
      key={`h-${houses}-${ownerColor}`}
      aria-label={isStarter ? "Đã mua đất (nhà cơ bản)" : `${houses} ngôi nhà 3D`}
      className="animate-build-pop pointer-events-none z-10 inline-flex items-center justify-center"
    >
      {/* Desktop / Wide Board (>= 480px): render 1-4 individual 3D houses */}
      <span className="buildings-full items-center justify-center -space-x-1">
        {Array.from({ length: displayCount }).map((_, i) => (
          <House3DIcon
            key={i}
            ownerColor={ownerColor}
            starter={isStarter}
            className="h-4 w-4 @[640px]:h-[18px] @[640px]:w-[18px]"
          />
        ))}
      </span>

      {/* Compact Mobile Board (< 480px): 1 house + xN badge */}
      <span className="buildings-compact items-center gap-0.5">
        <House3DIcon
          ownerColor={ownerColor}
          starter={isStarter}
          className="h-3.5 w-3.5"
        />
        {houses > 1 && (
          <span
            style={{ backgroundColor: ownerColor }}
            className="rounded px-0.5 text-[7px] leading-tight font-black text-white"
          >
            ×{houses}
          </span>
        )}
      </span>
    </span>
  );
}

/** 5 Cute Animal Mascot SVGs replacing plain numbers 1-5 */
export function PlayerAvatarIcon({
  avatar,
  className = "h-4 w-4",
}: {
  avatar: PlayerAvatarId;
  className?: string;
}) {
  switch (avatar) {
    case "cat":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 10L6.5 4.5L10.5 7.5H13.5L17.5 4.5L19 10C20 11.3 20.5 13 20 15C19.3 18.2 16.2 20 12 20C7.8 20 4.7 18.2 4 15C3.5 13 4 11.3 5 10Z" fill="#FFFDF7" />
          <path d="M6.8 6.4L7.7 9L9.4 7.8Z" fill="#FDA4AF" />
          <path d="M17.2 6.4L16.3 9L14.6 7.8Z" fill="#FDA4AF" />
          <circle cx="9.2" cy="13" r="1.3" fill="#0F172A" />
          <circle cx="14.8" cy="13" r="1.3" fill="#0F172A" />
          <path d="M11 15L12 16L13 15" stroke="#E11D48" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case "bear":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="7" cy="7.5" r="3" fill="#FFFDF7" />
          <circle cx="17" cy="7.5" r="3" fill="#FFFDF7" />
          <circle cx="7" cy="7.5" r="1.4" fill="#93C5FD" />
          <circle cx="17" cy="7.5" r="1.4" fill="#93C5FD" />
          <circle cx="12" cy="13.5" r="7.2" fill="#FFFDF7" />
          <ellipse cx="12" cy="15.5" rx="3" ry="2.2" fill="#E0F2FE" />
          <circle cx="9.2" cy="12.3" r="1.25" fill="#0F172A" />
          <circle cx="14.8" cy="12.3" r="1.25" fill="#0F172A" />
          <ellipse cx="12" cy="14.6" rx="1.4" ry="1" fill="#0F172A" />
        </svg>
      );
    case "fox":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M4.5 5L10 9H14L19.5 5L19 13.5L12 20L5 13.5Z" fill="#FFFDF7" />
          <path d="M6.2 7.2L8.8 9.2L6.5 11Z" fill="#FCD34D" />
          <path d="M17.8 7.2L15.2 9.2L17.5 11Z" fill="#FCD34D" />
          <circle cx="9.3" cy="13" r="1.25" fill="#0F172A" />
          <circle cx="14.7" cy="13" r="1.25" fill="#0F172A" />
          <circle cx="12" cy="16.4" r="1.3" fill="#0F172A" />
        </svg>
      );
    case "rabbit":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <ellipse cx="9" cy="7.2" rx="2.2" ry="5.2" fill="#FFFDF7" />
          <ellipse cx="15" cy="7.2" rx="2.2" ry="5.2" fill="#FFFDF7" />
          <ellipse cx="9" cy="7.5" rx="1" ry="3.2" fill="#DDD6FE" />
          <ellipse cx="15" cy="7.5" rx="1" ry="3.2" fill="#DDD6FE" />
          <circle cx="12" cy="15.2" r="6" fill="#FFFDF7" />
          <circle cx="9.8" cy="14.6" r="1.2" fill="#0F172A" />
          <circle cx="14.2" cy="14.6" r="1.2" fill="#0F172A" />
          <path d="M11.1 16.8Q12 17.8 12.9 16.8" stroke="#7C3AED" strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </svg>
      );
    case "frog":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="8" cy="8.5" r="3.2" fill="#FFFDF7" />
          <circle cx="16" cy="8.5" r="3.2" fill="#FFFDF7" />
          <ellipse cx="12" cy="14.5" rx="7.6" ry="5.6" fill="#FFFDF7" />
          <circle cx="8" cy="8.5" r="1.4" fill="#0F172A" />
          <circle cx="16" cy="8.5" r="1.4" fill="#0F172A" />
          <path d="M8.5 15.2Q12 18 15.5 15.2" stroke="#059669" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </svg>
      );
  }
}

/** Vietnamese Landmark SVG Emblems for Board Tiles */
export function LandmarkIcon({
  landmark,
  className = "h-3.5 w-3.5",
}: {
  landmark: LandmarkId;
  className?: string;
}) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true as const,
  };

  switch (landmark) {
    case "lantern":
      return (
        <svg {...common}>
          <path d="M12 2v3m0 14v3" />
          <rect x="7" y="5" width="10" height="14" rx="5" />
          <path d="M12 5v14M7.5 10h9M7.5 14h9" />
        </svg>
      );
    case "beach":
      return (
        <svg {...common}>
          <circle cx="17" cy="6" r="2.2" />
          <path d="M6 15c1-4 3-7 5-8m-5 8c2-1 4-1 5 0m-3-7c-2-1-4 0-5 2m5-2c2-1 4 0 5 1" />
          <path d="M3 19c2-1 4-1 6 0s4 1 6 0 4-1 6 0" />
        </svg>
      );
    case "pine":
      return (
        <svg {...common}>
          <path d="M12 3L7 10h3l-4 6h12l-4-6h3L12 3z" />
          <path d="M12 16v5" />
        </svg>
      );
    case "bridge":
      return (
        <svg {...common}>
          <path d="M2 16h20" />
          <path d="M4 16c1.5-6 4.5-9 8-9s6.5 3 8 9" />
          <path d="M8 10v6m4-9v9m4-6v6" />
        </svg>
      );
    case "pagoda":
      return (
        <svg {...common}>
          <path d="M4 11l8-5 8 5M6 15l6-3.5L18 15" />
          <path d="M7 15v5h10v-5M11 20v-3h2v3" />
        </svg>
      );
    case "boat":
      return (
        <svg {...common}>
          <path d="M12 4v10m0-10l6 6h-6" />
          <path d="M4 15h16l-2 4H6l-2-4z" />
          <path d="M3 21c3-1 6 1 9 0s6-1 9 0" />
        </svg>
      );
    case "bay":
      return (
        <svg {...common}>
          <path d="M4 16l4-7 3 4 4-6 5 9" />
          <path d="M2 19c3-1.2 5 1.2 8 0s5 1.2 8 0 2.5-.5 4 0" />
        </svg>
      );
    case "mountain":
      return (
        <svg {...common}>
          <path d="M3 19L10.5 6l4.5 7 2.5-3.5L21 19H3z" />
          <path d="M8.5 9.5L10.5 11l2-1.5" />
        </svg>
      );
    case "market":
      return (
        <svg {...common}>
          <path d="M9 11V5h6v6" />
          <circle cx="12" cy="8" r="1.2" />
          <path d="M3 12h18v8H3z" />
          <path d="M9 20v-4h6v4" />
        </svg>
      );
    case "skyline":
      return (
        <svg {...common}>
          <path d="M4 20V9h6v11M10 20V5h6v15M16 20v-8h4v8M2 20h20" />
        </svg>
      );
    case "turtle-tower":
      return (
        <svg {...common}>
          <path d="M8 8l4-3 4 3M8 12l4-2 4 2" />
          <path d="M9 12v6h6v-6M4 19c4-1 12-1 16 0" />
        </svg>
      );
    case "tower":
      return (
        <svg {...common}>
          <path d="M12 2v4M10 20V6h4v14M7 20v-8h3M14 10h3v10M5 20h14" />
        </svg>
      );
    case "monument":
      return (
        <svg {...common}>
          <path d="M4 9h16M6 9v8m4-8v8m4-8v8m4-8v8" />
          <path d="M3 20h18M5 17h14" />
        </svg>
      );
  }
}
