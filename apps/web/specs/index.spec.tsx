import React from 'react';
import { render } from '@testing-library/react';
import { Providers } from '../src/components/providers';

describe('Providers', () => {
  it('should render successfully', () => {
    const { baseElement } = render(
      <Providers>
        <div>test</div>
      </Providers>,
    );
    expect(baseElement).toBeTruthy();
  });
});
