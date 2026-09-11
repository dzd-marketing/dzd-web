import React from 'react';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  Sri Lanka flag icons
 *  Artwork vendored from `flag-icons` (MIT) → public/flags/lk.svg
 *
 *  Rendered as an <img> on purpose:
 *   • the 🇱🇰 emoji does NOT render on Windows (shows "LK" instead)
 *   • the real flag keeps its lion / stripes crisp at every size
 *
 *  The component swallows unknown props (size / strokeWidth) so it can be
 *  dropped straight into the dashboard sidebar, which does
 *  React.cloneElement(item.icon, { size: 24, strokeWidth: 2 }).
 * ─────────────────────────────────────────────────────────────────────────────
 */

type FlagProps = {
  size?: number;
  className?: string;
  rounded?: string;
  ring?: boolean;
  [key: string]: any; // ignored — keeps cloneElement() in the sidebar safe
};

export const SriLankaFlag = ({
  size = 24,
  className = '',
  rounded = 'rounded-[6px]',
  ring = true,
}: FlagProps) => (
  <img
    src="/flags/lk.svg"
    width={size}
    height={size}
    alt="Sri Lanka"
    title="Sri Lanka"
    draggable={false}
    className={`shrink-0 object-cover ${rounded} ${
      ring ? 'ring-1 ring-black/15 shadow-sm' : ''
    } ${className}`}
    style={{ minWidth: size, minHeight: size }}
  />
);

/** Rectangular 4:3 flag — nicer for headers / hero banners. */
export const SriLankaFlagWide = ({
  width = 40,
  height = 30,
  className = '',
}: {
  width?: number;
  height?: number;
  className?: string;
}) => (
  <img
    src="/flags/lk-wide.svg"
    width={width}
    height={height}
    alt="Sri Lanka"
    title="Sri Lanka"
    draggable={false}
    className={`shrink-0 object-cover rounded-[6px] ring-1 ring-black/20 shadow-md ${className}`}
  />
);

/** Sidebar-ready icon (same call signature as the lucide icons). */
export const SriLankaFlagIcon = (props: any) => <SriLankaFlag {...props} size={props.size || 24} />;

export default SriLankaFlag;
