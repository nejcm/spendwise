import * as React from 'react';
import { fireEvent, render, screen } from '@/lib/test-utils';
import { SegmentedControl } from './segmented-control';

const options = [{ value: 'a', label: 'One' }, { value: 'b', label: 'Two' }] as const;

it('keeps the selection announced and pressable once the pill is measured', () => {
  const onChange = jest.fn();
  render(<SegmentedControl options={options} value="a" onChange={onChange} />);
  const one = screen.getByRole('radio', { name: 'One' });
  expect(one.props.className).toContain('bg-segment-selected');

  fireEvent(one, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 80, height: 38 } } });
  expect(screen.getByRole('radio', { name: 'One' }).props.className).not.toContain('bg-segment-selected');
  expect(screen.getByRole('radio', { name: 'One' })).toBeChecked();

  fireEvent.press(screen.getByRole('radio', { name: 'Two' }));
  expect(onChange).toHaveBeenCalledWith('b');
});
