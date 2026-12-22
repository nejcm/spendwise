import { act, render, screen } from '@testing-library/react-native';
import * as React from 'react';
import { Collapse } from './collapse';
import { Text } from './text';

const tree = (open: boolean) => <Collapse open={open}><Text>options</Text></Collapse>;

describe('collapse', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('renders nothing while closed and mounts on open', () => {
    render(tree(false));
    expect(screen.queryByText('options')).toBeNull();
    screen.rerender(tree(true));
    expect(screen.getByText('options')).toBeTruthy();
  });

  it('keeps the children until the closing animation ends', () => {
    render(tree(true));
    screen.rerender(tree(false));
    expect(screen.getByText('options')).toBeTruthy();
    act(() => jest.advanceTimersByTime(200));
    expect(screen.queryByText('options')).toBeNull();
  });

  it('stays mounted when reopened mid-close', () => {
    render(tree(true));
    screen.rerender(tree(false));
    act(() => jest.advanceTimersByTime(100));
    screen.rerender(tree(true));
    act(() => jest.advanceTimersByTime(500));
    expect(screen.getByText('options')).toBeTruthy();
  });
});
