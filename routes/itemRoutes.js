const express = require("express");
const router = express.Router();

const itemController = require("../controllers/itemController");
const { protect } = require("../middleware/authMiddleware");
const { validateBody } = require("../middleware/validate");

// Semua endpoint item butuh login
router.use(protect);

router.get("/", itemController.index);
router.get("/:id", itemController.show);

router.post("/", validateBody({ name: { required: true, type: "string" } }), itemController.store);

router.put("/:id", itemController.update);
router.delete("/:id", itemController.destroy);

module.exports = router;
