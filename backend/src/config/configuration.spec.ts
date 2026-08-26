import { validateEnvironment } from './configuration';

describe('validateEnvironment', () => {
  const valid = {
    DATABASE_URL: 'postgresql://assembly:assembly@localhost:5432/assembly_lines?schema=public',
    JWT_SECRET: 'a-secret-that-is-long-enough',
    JWT_EXPIRES_IN: '1d',
    PORT: '3000',
    CORS_ORIGIN: 'http://localhost:4200',
  };

  it('accepts a complete configuration and coerces PORT to a number', () => {
    const config = validateEnvironment(valid);

    expect(config.PORT).toBe(3000);
    expect(config.JWT_SECRET).toBe(valid.JWT_SECRET);
  });

  it('falls back to the documented defaults for optional variables', () => {
    const { JWT_EXPIRES_IN, PORT, CORS_ORIGIN, ...required } = valid;
    void JWT_EXPIRES_IN;
    void PORT;
    void CORS_ORIGIN;

    const config = validateEnvironment(required);

    expect(config.JWT_EXPIRES_IN).toBe('1d');
    expect(config.PORT).toBe(3000);
    expect(config.CORS_ORIGIN).toBe('http://localhost:4200');
  });

  it('refuses to boot without DATABASE_URL', () => {
    const { DATABASE_URL, ...rest } = valid;
    void DATABASE_URL;

    expect(() => validateEnvironment(rest)).toThrow(/DATABASE_URL/);
  });

  it('refuses a JWT secret that is too short to be worth signing with', () => {
    expect(() => validateEnvironment({ ...valid, JWT_SECRET: 'short' })).toThrow(
      /at least 16 characters/,
    );
  });

  it('refuses a port outside the valid range', () => {
    expect(() => validateEnvironment({ ...valid, PORT: '70000' })).toThrow(/PORT/i);
  });
});
