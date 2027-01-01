import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import AccountIcon from './AccountIcon';
import fallback from './assets/account_icons/0.png?url&no-inline';

afterEach(cleanup);

test('an unknown account uses the bundled default icon', () => {
    render(<AccountIcon accountId="missing-account" />);
    expect(screen.getByRole('img').getAttribute('src')).toBe(fallback);
});
