import { fireEvent, render, screen } from '@testing-library/react-native';
import { Processing } from '../src/components/looks';

test('shows the error and retries', async () => {
  const retry = jest.fn();
  await render(<Processing status="" error="Server is offline" onRetry={retry} onBack={() => {}} />);
  expect(screen.getByText('Server is offline')).toBeTruthy();
  await fireEvent.press(screen.getByText('Retry'));
  expect(retry).toHaveBeenCalled();
});
