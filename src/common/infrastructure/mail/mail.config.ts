import { isIP } from 'node:net';
import { isEmail } from 'class-validator';

export function readMailConfig(environment: NodeJS.ProcessEnv = process.env) {
  const host = environment.SMTP_HOST?.trim() ?? '';
  const port = environment.SMTP_PORT?.trim() ?? '';
  const secure = environment.SMTP_SECURE;
  const user = environment.SMTP_USER?.trim() ?? '';
  const password = environment.SMTP_PASSWORD ?? '';
  const fromAddress = environment.MAIL_FROM_EMAIL?.trim() ?? '';
  const fromName = environment.MAIL_FROM_NAME?.trim() ?? '';

  const hostname = host.replace(/\.$/, '');
  const validHost =
    isIP(host) !== 0 ||
    (hostname.length <= 253 &&
      hostname
        .split('.')
        .every((label) => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label)));
  const valid = {
    SMTP_HOST: validHost,
    SMTP_PORT:
      /^\d+$/.test(port) && Number(port) >= 1 && Number(port) <= 65_535,
    SMTP_SECURE: secure === 'true' || secure === 'false',
    SMTP_USER: user.length > 0,
    SMTP_PASSWORD: password.trim().length > 0,
    MAIL_FROM_EMAIL: isEmail(fromAddress),
    MAIL_FROM_NAME: fromName.length > 0,
  };
  const invalid = Object.entries(valid)
    .filter(([, isValid]) => !isValid)
    .map(([name]) => name);
  if (invalid.length > 0) {
    throw new Error(`Invalid mail configuration: ${invalid.join(', ')}`);
  }

  return {
    host,
    port: Number(port),
    secure: secure === 'true',
    user,
    password,
    from: { address: fromAddress, name: fromName },
  };
}
