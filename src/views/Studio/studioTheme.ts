/**
 * @file Naive UI 的 Studio 主题覆盖，统一按钮、表单和弹窗视觉变量。
 */
import type { GlobalThemeOverrides } from 'naive-ui';

export const studioTheme: GlobalThemeOverrides = {
  common: {
    primaryColor: '#3264ff',
    primaryColorHover: '#507bff',
    primaryColorPressed: '#244bd6',
    primaryColorSuppl: '#3264ff',
    borderRadius: '8px',
    fontFamily: '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
    textColorBase: '#252830',
  },
  Button: { fontWeight: '500', heightMedium: '38px' },
  Input: { heightMedium: '40px' },
  Popover: { borderRadius: '16px' },
};
