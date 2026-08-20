const { prisma } = require("../models");
const { success, error } = require("../utils/response");
const { getPagination, buildMeta } = require("../utils/pagination");

const ownerSelect = {
    owner: {
        select: { id: true, name: true, email: true },
    },
};

/**
 * GET /api/items
 * Query params: page, limit, search, category, status
 */
async function index(req, res, next) {
    try {
        const { page, limit, skip, take } = getPagination(req.query);
        const { search, category, status } = req.query;

        const where = {};
        if (search) where.name = { contains: search };
        if (category) where.category = category;
        if (status) where.status = status;

        const [items, total] = await Promise.all([
            prisma.item.findMany({
                where,
                include: ownerSelect,
                skip,
                take,
                orderBy: { createdAt: "desc" },
            }),
            prisma.item.count({ where }),
        ]);

        return success(res, {
            message: "Items fetched successfully",
            data: items,
            meta: buildMeta({ page, limit, total }),
        });
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/items/:id
 */
async function show(req, res, next) {
    try {
        const id = Number(req.params.id);
        const item = await prisma.item.findUnique({ where: { id }, include: ownerSelect });

        if (!item) {
            return error(res, { statusCode: 404, message: "Item not found" });
        }
        return success(res, { message: "Item fetched successfully", data: item });
    } catch (err) {
        next(err);
    }
}

/**
 * POST /api/items
 */
async function store(req, res, next) {
    try {
        const { name, description, category, price, stock, status } = req.body;

        if (!name) {
            return error(res, { statusCode: 422, message: "name is required" });
        }

        const item = await prisma.item.create({
            data: {
                name,
                description,
                category,
                price,
                stock,
                status,
                ownerId: req.user.id, // owner selalu diambil dari user yang login
            },
            include: ownerSelect,
        });

        return success(res, { statusCode: 201, message: "Item created successfully", data: item });
    } catch (err) {
        next(err);
    }
}

/**
 * PUT /api/items/:id
 */
async function update(req, res, next) {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.item.findUnique({ where: { id } });

        if (!existing) {
            return error(res, { statusCode: 404, message: "Item not found" });
        }

        // hanya owner atau admin yang boleh update
        if (existing.ownerId !== req.user.id && req.user.role !== "admin") {
            return error(res, { statusCode: 403, message: "Forbidden: not the owner of this item" });
        }

        const { name, description, category, price, stock, status } = req.body;

        const item = await prisma.item.update({
            where: { id },
            data: { name, description, category, price, stock, status },
            include: ownerSelect,
        });

        return success(res, { message: "Item updated successfully", data: item });
    } catch (err) {
        next(err);
    }
}

/**
 * DELETE /api/items/:id
 */
async function destroy(req, res, next) {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.item.findUnique({ where: { id } });

        if (!existing) {
            return error(res, { statusCode: 404, message: "Item not found" });
        }

        if (existing.ownerId !== req.user.id && req.user.role !== "admin") {
            return error(res, { statusCode: 403, message: "Forbidden: not the owner of this item" });
        }

        await prisma.item.delete({ where: { id } });

        return success(res, { message: "Item deleted successfully" });
    } catch (err) {
        next(err);
    }
}

module.exports = { index, show, store, update, destroy };
