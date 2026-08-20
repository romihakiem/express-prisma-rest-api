const { error } = require("../utils/response");

/**
 * 404 handler - dipasang setelah semua route terdaftar.
 */
function notFound(req, res, next) {
    error(res, { statusCode: 404, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Central error handler - menangkap semua error yang di-`next(err)`
 * termasuk error dari Prisma Client (PrismaClientKnownRequestError, dll).
 */
function errorHandler(err, req, res, next) {
    // eslint-disable-line no-unused-vars
    console.error(err);

    // Prisma error codes: https://www.prisma.io/docs/orm/reference/error-reference
    if (err.code === "P2002") {
        // Unique constraint violation
        const target = Array.isArray(err.meta?.target) ? err.meta.target.join(", ") : err.meta?.target;
        return error(res, {
            statusCode: 409,
            message: `Duplicate value for unique field${target ? `: ${target}` : ""}`,
        });
    }

    if (err.code === "P2025") {
        // Record not found (mis. update/delete data yang tidak ada)
        return error(res, { statusCode: 404, message: "Record not found" });
    }

    if (err.code === "P2003") {
        // Foreign key constraint failed
        return error(res, { statusCode: 400, message: "Invalid reference (foreign key constraint)" });
    }

    if (err.name === "PrismaClientValidationError") {
        return error(res, { statusCode: 422, message: "Validation error: invalid input data" });
    }

    const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    return error(res, {
        statusCode,
        message: err.message || "Internal Server Error",
        errors: process.env.NODE_ENV === "development" ? err.stack : undefined,
    });
}

module.exports = { notFound, errorHandler };
