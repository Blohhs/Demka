const express = require("express");
const router = express.Router();
const { Op } = require("sequelize");
const { Order, Product, User, sequelize } = require("../models");

const authMiddleware = async (req, res, next) => {
	const userId = req.headers["x-user-id"];
	if (!userId)
		return res.status(401).json({ error: "Нет заголовка авторизации" });

	const user = await User.findByPk(userId);
	if (!user) return res.status(401).json({ error: "Пользователь не найден" });

	req.user = user;
	next();
};

router.use(authMiddleware);

router.get("/", async (req, res) => {
	try {
		let whereClause = {};
		if (req.user.role === "client") {
			whereClause.userId = req.user.id;
		}

		const orders = await Order.findAll({
			where: whereClause,
			include: [
				{ model: Product, attributes: ["name", "price"] },
				{ model: User, attributes: ["fullName"] },
			],
			order: [["createdAt", "DESC"]],
		});
		res.json(orders);
	} catch (error) {
		res.status(500).json({ error: "Ошибка при получении заказов" });
	}
});

router.post("/", async (req, res) => {
	const t = await sequelize.transaction();
	try {
		const { productId, quantity } = req.body;

		if (!quantity || quantity < 1) {
			await t.rollback();
			return res
				.status(400)
				.json({ error: "Количество должно быть больше 0" });
		}

		const product = await Product.findByPk(productId, {
			transaction: t,
			lock: true,
		});
		if (!product) {
			await t.rollback();
			return res.status(404).json({ error: "Товар не найден" });
		}

		if (product.stock < quantity) {
			await t.rollback();
			return res
				.status(400)
				.json({ error: "Недостаточно товара на складе" });
		}

		const lastMonth = new Date();
		lastMonth.setMonth(lastMonth.getMonth() - 1);
		const recentOrders = await Order.findOne({
			where: {
				productId,
				status: { [Op.ne]: "cancelled" },
				createdAt: { [Op.gte]: lastMonth },
			},
			transaction: t,
		});
		const discountPercent = recentOrders ? 0 : 25;
		const finalPrice = Math.round(
			product.price * (1 - discountPercent / 100),
		);
		const totalPrice = finalPrice * quantity;

		product.stock -= quantity;
		await product.save({ transaction: t });

		const order = await Order.create(
			{
				userId: req.user.id,
				productId,
				quantity,
				totalPrice,
				status: "new",
			},
			{ transaction: t },
		);

		await t.commit();
		res.status(201).json(order);
	} catch (error) {
		await t.rollback();
		res.status(500).json({ error: "Ошибка при создании заказа" });
	}
});

router.patch("/:id", async (req, res) => {
	const t = await sequelize.transaction();
	try {
		const { status } = req.body;
		const order = await Order.findByPk(req.params.id, {
			transaction: t,
			lock: true,
		});

		if (!order) {
			await t.rollback();
			return res.status(404).json({ error: "Заказ не найден" });
		}

		if (order.status === "cancelled" && status === "cancelled") {
			await t.rollback();
			return res.status(400).json({ error: "Заказ уже отменен" });
		}

		if (status === "cancelled" && order.status !== "cancelled") {
			const product = await Product.findByPk(order.productId, {
				transaction: t,
				lock: true,
			});
			product.stock += order.quantity;
			await product.save({ transaction: t });
		}

		order.status = status;
		await order.save({ transaction: t });

		await t.commit();
		res.json(order);
	} catch (error) {
		await t.rollback();
		res.status(500).json({ error: "Ошибка при обновлении заказа" });
	}
});

router.delete("/:id", async (req, res) => {
	try {
		if (req.user.role !== "admin") {
			return res
				.status(403)
				.json({ error: "Доступ запрещен. Только для администратора" });
		}

		const order = await Order.findByPk(req.params.id);
		if (!order) return res.status(404).json({ error: "Заказ не найден" });

		await order.destroy();
		res.json({ message: "Заказ удален" });
	} catch (error) {
		res.status(500).json({ error: "Ошибка при удалении заказа" });
	}
});

module.exports = router;
