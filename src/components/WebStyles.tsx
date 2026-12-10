import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useTheme } from '@/theme';

// Browser-only polish that React Native styles cannot express:
// - one focus ring in the app's color for keyboard users (instead of the browser's default orange one),
//   and none when clicking with the mouse
// - a soft ring around the text field being typed in
// - hover feedback and a hand cursor on everything clickable
export default function WebStyles() {
  const { colors, dark } = useTheme();

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const id = 'saildues-web-styles';
    let tag = document.getElementById(id) as HTMLStyleElement | null;
    if (!tag) {
      tag = document.createElement('style');
      tag.id = id;
      document.head.appendChild(tag);
    }
    const clickable = '[role="button"], [role="radio"], [role="tab"], a';
    tag.textContent = `
      :focus:not(:focus-visible) { outline: none !important; }
      ${clickable.split(', ').map((s) => `${s}:focus-visible`).join(', ')} {
        outline: 2px solid ${colors.primary} !important;
        outline-offset: 2px;
      }
      input:focus, textarea:focus {
        outline: none !important;
        box-shadow: 0 0 0 3px ${colors.primary}40;
      }
      ${clickable} { cursor: pointer; transition: filter 120ms ease, opacity 120ms ease; }
      [aria-disabled="true"] { cursor: default; }
      @media (hover: hover) {
        ${clickable.split(', ').map((s) => `${s}:not([aria-disabled="true"]):hover`).join(', ')} {
          filter: brightness(${dark ? 1.15 : 0.95});
        }
      }
    `;
  }, [colors, dark]);

  return null;
}
