import React from 'react';
import { ImamOutfit } from '../game/types';

interface OutfitPixelAvatarProps {
  outfit: ImamOutfit;
  className?: string;
}

/**
 * Unified 28x28 crisp retro pixel-art avatars for all 3 Imam outfits:
 * - normal: Blue-and-white checkered shirt, sunglasses on head, dark beard
 * - motorcycle: Neon-yellow & black motorcycle jacket, black gloves, dark beard
 * - cubbe: Traditional white & emerald-gold imam cübbe & sarık
 */
export const OutfitPixelAvatar: React.FC<OutfitPixelAvatarProps> = ({
  outfit,
  className = 'w-11 h-11',
}) => {
  if (outfit === 'normal') {
    return (
      <svg
        viewBox="0 0 28 28"
        shapeRendering="crispEdges"
        className={`${className} pixelated`}
        role="img"
        aria-label="Normal Sokak Kıyafeti"
      >
        {/* Sunglasses perched on head */}
        <rect x="9" y="2" width="10" height="3" fill="#0f172a" />
        <rect x="10" y="3" width="3" height="2" fill="#38bdf8" />
        <rect x="15" y="3" width="3" height="2" fill="#38bdf8" />
        {/* Hair */}
        <rect x="8" y="5" width="12" height="3" fill="#1c1917" />
        <rect x="8" y="8" width="2" height="4" fill="#1c1917" />
        <rect x="18" y="8" width="2" height="4" fill="#1c1917" />
        {/* Face */}
        <rect x="10" y="8" width="8" height="7" fill="#f1c29b" />
        {/* Eyes */}
        <rect x="11" y="10" width="2" height="2" fill="#111827" />
        <rect x="15" y="10" width="2" height="2" fill="#111827" />
        {/* Full dark beard & warm smile */}
        <rect x="9" y="12" width="10" height="4" fill="#1c1917" />
        <rect x="12" y="13" width="4" height="1" fill="#fde8d7" />
        {/* Blue-and-white checkered shirt */}
        <rect x="5" y="16" width="18" height="11" fill="#2563eb" />
        <rect x="5" y="16" width="3" height="3" fill="#dbeafe" />
        <rect x="11" y="16" width="3" height="3" fill="#dbeafe" />
        <rect x="17" y="16" width="3" height="3" fill="#dbeafe" />
        <rect x="8" y="19" width="3" height="3" fill="#dbeafe" />
        <rect x="14" y="19" width="3" height="3" fill="#dbeafe" />
        <rect x="20" y="19" width="3" height="3" fill="#dbeafe" />
        <rect x="5" y="22" width="3" height="3" fill="#dbeafe" />
        <rect x="11" y="22" width="3" height="3" fill="#dbeafe" />
        <rect x="17" y="22" width="3" height="3" fill="#dbeafe" />
        <rect x="8" y="25" width="3" height="2" fill="#dbeafe" />
        <rect x="14" y="25" width="3" height="2" fill="#dbeafe" />
        <rect x="20" y="25" width="3" height="2" fill="#dbeafe" />
        {/* Center shirt placket & white buttons */}
        <rect x="13" y="16" width="2" height="11" fill="#1d4ed8" />
        <rect x="13" y="18" width="1" height="1" fill="#ffffff" />
        <rect x="13" y="21" width="1" height="1" fill="#ffffff" />
        <rect x="13" y="24" width="1" height="1" fill="#ffffff" />
      </svg>
    );
  }

  if (outfit === 'motorcycle') {
    return (
      <svg
        viewBox="0 0 28 28"
        shapeRendering="crispEdges"
        className={`${className} pixelated`}
        role="img"
        aria-label="Motorcu Kıyafeti"
      >
        {/* Hair */}
        <rect x="9" y="3" width="10" height="4" fill="#1c1917" />
        <rect x="8" y="6" width="2" height="5" fill="#1c1917" />
        <rect x="18" y="6" width="2" height="5" fill="#1c1917" />
        {/* Face */}
        <rect x="10" y="7" width="8" height="7" fill="#f1c29b" />
        {/* Determined eyes */}
        <rect x="11" y="9" width="2" height="2" fill="#111827" />
        <rect x="15" y="9" width="2" height="2" fill="#111827" />
        {/* Beard */}
        <rect x="9" y="11" width="10" height="4" fill="#1c1917" />
        {/* High-collar neon-yellow & black motorcycle riding jacket */}
        <rect x="9" y="14" width="10" height="3" fill="#111827" />
        <rect x="13" y="14" width="2" height="3" fill="#d9f91b" />
        {/* Black shoulders & sleeves */}
        <rect x="5" y="16" width="18" height="5" fill="#111827" />
        <rect x="5" y="16" width="3" height="11" fill="#111827" />
        <rect x="20" y="16" width="3" height="11" fill="#111827" />
        {/* Neon-yellow torso + central zipper placket */}
        <rect x="8" y="19" width="12" height="8" fill="#d9f91b" />
        <rect x="13" y="16" width="2" height="11" fill="#e5ff2b" />
        {/* Reflective silver V-stripes */}
        <rect x="9" y="21" width="3" height="1" fill="#e2e8f0" />
        <rect x="16" y="21" width="3" height="1" fill="#e2e8f0" />
        {/* Black riding gloves at bottom */}
        <rect x="8" y="24" width="4" height="3" fill="#09090b" />
        <rect x="16" y="24" width="4" height="3" fill="#09090b" />
      </svg>
    );
  }

  // cubbe
  return (
    <svg
      viewBox="0 0 28 28"
      shapeRendering="crispEdges"
      className={`${className} pixelated`}
      role="img"
      aria-label="Cami Cübbesi"
    >
      <rect x="8" y="2" width="12" height="5" fill="#ffffff" />
      <rect x="8" y="6" width="12" height="2" fill="#f59e0b" />
      <rect x="9" y="8" width="10" height="7" fill="#f1c29b" />
      <rect x="10" y="12" width="8" height="4" fill="#1c1917" />
      <rect x="11" y="10" width="2" height="2" fill="#111827" />
      <rect x="15" y="10" width="2" height="2" fill="#111827" />
      <rect x="5" y="16" width="18" height="11" fill="#f8f5ec" />
      <rect x="11" y="16" width="6" height="11" fill="#059669" />
      <rect x="10" y="16" width="1" height="11" fill="#f59e0b" />
      <rect x="17" y="16" width="1" height="11" fill="#f59e0b" />
    </svg>
  );
};
