const { error } = require("../utils/response");

/**
 * Validator ringan tanpa dependency tambahan (mis. Joi/Zod).
 * Cukup untuk skeleton; silakan diganti dengan Zod/Joi kalau butuh validasi lebih kompleks.
 *
 * rules contoh:
 * { name: { required: true, type: 'string' }, price: { type: 'number' } }
 */
function validateBody(rules) {
    return (req, res, next) => {
        const errors = [];
        const body = req.body || {};

        for (const [field, rule] of Object.entries(rules)) {
            const value = body[field];

            if (rule.required && (value === undefined || value === null || value === "")) {
                errors.push({ field, message: `${field} is required` });
                continue;
            }

            if (value !== undefined && value !== null && rule.type) {
                const actualType = typeof value;
                if (rule.type === "number" && actualType !== "number") {
                    errors.push({ field, message: `${field} must be a number` });
                } else if (rule.type === "string" && actualType !== "string") {
                    errors.push({ field, message: `${field} must be a string` });
                }
            }

            if (rule.minLength && typeof value === "string" && value.length < rule.minLength) {
                errors.push({ field, message: `${field} must be at least ${rule.minLength} characters` });
            }
        }

        if (errors.length > 0) {
            return error(res, { statusCode: 422, message: "Validation error", errors });
        }

        next();
    };
}

module.exports = { validateBody };
