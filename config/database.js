const { PrismaClient } = require("@prisma/client");

/**
 * Prisma client singleton.
 * Di development, nodemon sering reload module -> tanpa singleton ini bisa
 * membuka banyak koneksi DB baru setiap reload. Pola global ini mencegah itu.
 */
const globalForPrisma = globalThis;

const prisma =
    globalForPrisma.prisma ||
    new PrismaClient({
        log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });

if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = prisma;
}

module.exports = prisma;
