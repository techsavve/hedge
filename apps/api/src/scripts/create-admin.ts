/**
 * Creates (or resets the password of) an admin, so the first person can sign in
 * and invite everyone else.
 *
 *   ADMIN_EMAIL=you@firm.com ADMIN_NAME="Your Name" ADMIN_PASSWORD='…' npm run create-admin
 */
import { createPool, usersRepo } from "@hedge/db";
import { hashPassword } from "../lib/crypto.ts";

const { DATABASE_URL, ADMIN_EMAIL, ADMIN_NAME = "Admin", ADMIN_PASSWORD } = process.env;
if (!DATABASE_URL || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("set DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD (and optionally ADMIN_NAME)");
  process.exit(2);
}
if (ADMIN_PASSWORD.length < 8) {
  console.error("ADMIN_PASSWORD must be at least 8 characters");
  process.exit(2);
}

const pool = createPool(DATABASE_URL, 1);
try {
  const passwordHash = await hashPassword(ADMIN_PASSWORD);
  const existing = await usersRepo.findByEmail(pool, ADMIN_EMAIL);
  if (existing) {
    await usersRepo.update(pool, existing.id, { role: "admin", status: "active", passwordHash });
    console.log(`updated ${ADMIN_EMAIL}: admin, active, new password`);
  } else {
    await usersRepo.create(pool, {
      email: ADMIN_EMAIL.toLowerCase(),
      name: ADMIN_NAME,
      role: "admin",
      accountCode: null,
      status: "active",
      passwordHash,
    });
    console.log(`created admin ${ADMIN_EMAIL}`);
  }
} finally {
  await pool.end();
}
