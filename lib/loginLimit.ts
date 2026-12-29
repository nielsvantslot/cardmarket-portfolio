import { prisma } from './prisma';
import {
  clientIp,
  countAttempt,
} from './rateLimit';

const WINDOW_MS = 15 * 60 * 1000;
/** Per email and address together, so a stranger can't lock the owner out. */
const MAX_PER_ACCOUNT_AND_IP = 5;
/** Per address, to stop one machine from trying many accounts. */
const MAX_PER_IP = 50;

type LoginAttempt =
  | { allowed: false; retryAfterSeconds: number }
  | { allowed: true; succeeded: () => Promise<void> };

/** Call before checking the password, and call succeeded() when it was right. */
export async function startLoginAttempt(request: Request, email: string): Promise<LoginAttempt> {
  const ip = clientIp(request);
  const [perAccount, perIp] = await Promise.all([
    countAttempt(WINDOW_MS, "account", email, ip),
    countAttempt(WINDOW_MS, "ip", ip),
  ]);

  if (perAccount.count > MAX_PER_ACCOUNT_AND_IP || perIp.count > MAX_PER_IP) {
    return { allowed: false, retryAfterSeconds: perIp.retryAfterSeconds };
  }

  return {
    allowed: true,
    async succeeded() {
      await Promise.all([
        prisma.rateLimit.deleteMany({ where: { key: perAccount.key } }),
        prisma.rateLimit.updateMany({ where: { key: perIp.key }, data: { count: { decrement: 1 } } }),
      ]);
    },
  };
}
