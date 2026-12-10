export interface NavItem {
  to: string;
  /** English display label (GNB). */
  label: string;
  /** Korean sub-label (mobile menu, footer). */
  labelKo: string;
  /** Featured link: gold at rest, light on hover (the reverse of the others). */
  highlight?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/champions', label: 'Champions', labelKo: '챔피언' },
  { to: '/skins', label: 'Skins', labelKo: '스킨' },
  { to: '/discover', label: 'Discover', labelKo: '세계관' },
  { to: '/draft-lab', label: 'AI Draft Lab', labelKo: 'AI 밴픽', highlight: true },
];
