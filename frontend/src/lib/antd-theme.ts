import type { ThemeConfig } from 'antd';

/**
 * RentMate design tokens for antd — mirrors index.css (golden-ratio scale, one accent, no resting shadows).
 * Type 12 · 14 · 18 · 22 · 26 (φ / √φ steps), controls 24 · 32 · 40 (sm · default · lg).
 */
export const RentMateTheme: ThemeConfig = {
  token: {
    colorPrimary: '#7A5197',
    colorSuccess: '#247B50',
    colorWarning: '#B45309',
    colorError: '#C4242A',
    colorInfo: '#7A5197',
    colorLink: '#7A5197',
    colorBgContainer: '#FFFFFF',
    colorBgLayout: '#F7F7F8',
    colorBorder: '#D4D4D8',
    colorBorderSecondary: '#E7E7EA',
    colorSplit: '#EFEFF1',
    colorText: '#17171C',
    colorTextSecondary: '#5C5C66',
    colorTextTertiary: '#6B6B75',
    colorTextPlaceholder: '#6B6B75',
    borderRadius: 6,
    borderRadiusLG: 8,
    borderRadiusSM: 4,
    borderRadiusXS: 2,
    fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif",
    fontSize: 14,
    fontSizeSM: 12,
    // size="large" stays at body size so large controls never look oversized
    fontSizeLG: 14,
    fontSizeXL: 18,
    fontSizeHeading1: 26,
    fontSizeHeading2: 22,
    fontSizeHeading3: 18,
    fontSizeHeading4: 16,
    fontSizeHeading5: 14,
    fontWeightStrong: 600,
    lineHeight: 1.5714,
    controlHeight: 32,
    controlHeightLG: 40,
    controlHeightSM: 24,
    boxShadow: '0 12px 32px -8px rgb(0 0 0 / 0.18)',
    boxShadowSecondary: '0 12px 32px -8px rgb(0 0 0 / 0.18)',
    boxShadowTertiary: 'none',
    motionDurationSlow: '0.2s',
    motionDurationMid: '0.15s',
    motionDurationFast: '0.1s',
  },
  components: {
    Button: {
      fontWeight: 500,
      contentFontSizeLG: 14,
      paddingInline: 16,
      paddingInlineLG: 20,
      paddingInlineSM: 10,
      primaryShadow: 'none',
      defaultShadow: 'none',
      dangerShadow: 'none',
    },
    Input: {
      activeBorderColor: '#7A5197',
      hoverBorderColor: '#7A5197',
      activeShadow: '0 0 0 2px rgb(122 81 151 / 0.12)',
    },
    Select: {
      optionSelectedBg: '#F3EEF6',
      optionSelectedFontWeight: 500,
    },
    Card: {
      headerFontSize: 16,
      headerFontSizeSM: 14,
      paddingLG: 20,
      boxShadowTertiary: 'none',
    },
    Table: {
      headerBg: '#FFFFFF',
      headerColor: '#5C5C66',
      headerSplitColor: 'transparent',
      rowHoverBg: '#F7F7F8',
      cellPaddingBlock: 12,
      cellPaddingInline: 16,
      cellFontSize: 14,
      headerBorderRadius: 0,
    },
    Tabs: {
      titleFontSize: 14,
      titleFontSizeLG: 14,
      horizontalItemPadding: '10px 0',
    },
    Menu: {
      itemSelectedBg: '#F3EEF6',
      itemSelectedColor: '#17171C',
      itemHeight: 36,
      itemBorderRadius: 6,
      itemMarginInline: 6,
      subMenuItemBg: 'transparent',
    },
    Statistic: {
      titleFontSize: 13,
      contentFontSize: 22,
    },
    Tag: {
      defaultBg: '#F1F1F3',
      fontSizeSM: 12,
    },
    Modal: {
      titleFontSize: 18,
    },
    Drawer: {
      padding: 20,
    },
    Badge: {
      colorBgContainer: '#FFFFFF',
    },
  },
};
