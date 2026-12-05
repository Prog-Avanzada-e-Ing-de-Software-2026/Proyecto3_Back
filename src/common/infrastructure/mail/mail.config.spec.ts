import { describe, expect, it } from 'vitest';
import { readMailConfig } from './mail.config.js';

const environment = {
  SMTP_HOST: 'smtp.example.test',
  SMTP_PORT: '587',
  SMTP_SECURE: 'false',
  SMTP_USER: 'smtp-test-user',
  SMTP_PASSWORD: 'fixture-password',
  MAIL_FROM_EMAIL: 'gym@example.test',
  MAIL_FROM_NAME: 'Gym',
};

describe('mail configuration', () => {
  it('loads explicit SMTP settings, preserving false and the password verbatim', () => {
    expect(
      readMailConfig({ ...environment, SMTP_PASSWORD: ' padded fixture ' }),
    ).toEqual({
      host: 'smtp.example.test',
      port: 587,
      secure: false,
      user: 'smtp-test-user',
      password: ' padded fixture ',
      from: { address: 'gym@example.test', name: 'Gym' },
    });
  });

  it.each(Object.keys(environment))(
    'reports a missing %s without values',
    (key) => {
      expect(() =>
        readMailConfig({ ...environment, [key]: undefined }),
      ).toThrow(new Error(`Invalid mail configuration: ${key}`));
    },
  );

  it.each([
    ['SMTP_HOST', ' '],
    ['SMTP_HOST', 'https://smtp.example.test'],
    ['SMTP_PORT', '0'],
    ['SMTP_PORT', '65536'],
    ['SMTP_PORT', '588.5'],
    ['SMTP_SECURE', 'yes'],
    ['SMTP_SECURE', ''],
    ['SMTP_USER', ' '],
    ['SMTP_PASSWORD', ' '],
    ['MAIL_FROM_EMAIL', 'not-an-email'],
    ['MAIL_FROM_NAME', ' '],
  ])('rejects invalid %s (%j) without values', (key, value) => {
    expect(() => readMailConfig({ ...environment, [key]: value })).toThrow(
      new Error(`Invalid mail configuration: ${key}`),
    );
  });
});
