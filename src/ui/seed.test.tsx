import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SeedScreen } from './index';

describe('seed status screen', () => {
  it('does not imply a functioning simulator', () => {
    const markup = renderToStaticMarkup(<SeedScreen />);
    expect(markup).toContain('The laboratory is not implemented yet.');
  });
});
