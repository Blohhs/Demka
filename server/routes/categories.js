const express = require("express");
const router = express.Router();
const { Category } = require("../models");

router.get("/", async (req, res) => {
	try {
		const categories = await Category.findAll();
		res.json(categories);
	} catch (error) {
		res.status(500).json({ error: "Ошибка при получении категорий" });
	}
});

module.exports = router;
