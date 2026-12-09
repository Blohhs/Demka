const express = require("express");
const router = express.Router();
const { Op } = require("sequelize");
const { Product, Category, Order } = require("../models");

async function getProductWithDiscount(product) {
	const productData = product.toJSON();

	const lastMonth = new Date();
	lastMonth.setMonth(lastMonth.getMonth() - 1);

	const recentOrders = await Order.findOne({
		where: {
			productId: product.id,
			status: { [Op.ne]: "cancelled" },
			createdAt: { [Op.gte]: lastMonth },
		},
	});

	const discountPercent = recentOrders ? 0 : 25;
	const finalPrice = Math.round(product.price * (1 - discountPercent / 100));

	return { ...productData, discountPercent, finalPrice };
}

router.get("/", async (req, res) => {
	try {
		const { search, categoryId, sort } = req.query;
		let whereClause = {};

		if (search) {
			whereClause[Op.or] = [
				{ name: { [Op.iLike]: `%${search}%` } },
				{ description: { [Op.iLike]: `%${search}%` } },
			];
		}
		if (categoryId) {
			whereClause.categoryId = categoryId;
		}

		let orderClause = [];
		if (sort === "price_asc") orderClause = [["price", "ASC"]];
		if (sort === "price_desc") orderClause = [["price", "DESC"]];

		const products = await Product.findAll({
			where: whereClause,
			include: [{ model: Category, attributes: ["name"] }],
			order: orderClause,
		});

		const result = await Promise.all(products.map(getProductWithDiscount));
		res.json(result);
	} catch (error) {
		res.status(500).json({ error: "Ошибка при получении товаров" });
	}
});

router.get("/:id", async (req, res) => {
	try {
		const product = await Product.findByPk(req.params.id, {
			include: [{ model: Category, attributes: ["name"] }],
		});
		if (!product) return res.status(404).json({ error: "Товар не найден" });

		const result = await getProductWithDiscount(product);
		res.json(result);
	} catch (error) {
		res.status(500).json({ error: "Ошибка при получении товара" });
	}
});

module.exports = router;
