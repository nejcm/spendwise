import { StyleSheet, View } from 'react-native';

import { cleanup, render } from '@/lib/test-utils';

import { SkeletonGrid, SkeletonRows } from './skeleton';

afterEach(cleanup);

function widthsAndHeights(ui: React.ReactElement) {
  const styles = render(ui).UNSAFE_getAllByType(View).map((view) => StyleSheet.flatten(view.props.style) ?? {});
  return {
    widths: styles.filter((style) => Object.keys(style).join() === 'width').map((style) => style.width),
    heights: styles.filter((style) => 'minHeight' in style).map((style) => style.height),
  };
}

describe('skeleton', () => {
  it('cycles rows through the given sizes', () => {
    expect(widthsAndHeights(<SkeletonRows count={3} dimensions={[['100%', 48], ['50%', 32]]} />))
      .toEqual({ widths: ['100%', '50%', '100%'], heights: [48, 32, 48] });
  });

  it('fills a grid with cols times rows boxes', () => {
    expect(widthsAndHeights(<SkeletonGrid cols={2} rows={2} heights={[100, 60]} />))
      .toEqual({ widths: ['49%', '49%', '49%', '49%'], heights: [100, 60, 100, 60] });
  });
});
