import "server-only";

import { cache } from "react";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";

// For dynamic pages and API requests
export const getDb = cache(() => {
  const { env } = getCloudflareContext();

  const adapter = new PrismaPg({
    connectionString: env.HYPERDRIVE.connectionString,
    maxUses: 1,
  });

  return new PrismaClient({ adapter });
});

// For static generation / ISR contexts
export const getDbAsync = async () => {
  const { env } = await getCloudflareContext({ async: true });

  const adapter = new PrismaPg({
    connectionString: env.HYPERDRIVE.connectionString,
    maxUses: 1,
  });

  return new PrismaClient({ adapter });
};
