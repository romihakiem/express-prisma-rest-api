const prisma = require("../config/database");

/**
 * Prisma tidak punya konsep "Model class" seperti Sequelize/Mongoose;
 * schema didefinisikan di prisma/schema.prisma dan diakses lewat prisma.<model>.
 * File ini jadi titik akses terpusat (mirip models/index.js pada skeleton Sequelize)
 * plus helper kecil yang sering dipakai berulang di controller.
 */

/**
 * Buang field password dari objek user sebelum dikirim ke client.
 * @param {object} user - hasil query prisma.user.*
 */
function toSafeUser(user) {
    if (!user) return user;
    const { password, ...safeUser } = user;
    return safeUser;
}

module.exports = { prisma, toSafeUser };
