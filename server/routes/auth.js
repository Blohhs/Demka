const express = require("express");
const router = express.Router();
const { User } = require("../models");

router.post("/login", async (req, res) => {
	try {
		const { login } = req.body;
		const user = await User.findOne({ where: { login } });

		if (!user) {
			return res.status(404).json({ error: "Пользователь не найден" });
		}

		res.json({
			id: user.id,
			login: user.login,
			fullName: user.fullName,
			role: user.role,
		});
	} catch (error) {
		res.status(500).json({ error: "Внутренняя ошибка сервера" });
	}
});

module.exports = router;
