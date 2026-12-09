const express = require("express");
const cors = require("cors");
const { sequelize } = require("./models");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", require("./routes/auth"));
app.use("/api/categories", require("./routes/categories"));
app.use("/api/products", require("./routes/products"));
app.use("/api/orders", require("./routes/orders"));

const PORT = process.env.PORT || 5000;

sequelize
	.authenticate()
	.then(() => {
		console.log("Подключение к PostgreSQL успешно.");
		app.listen(PORT, () => {
			console.log(`Сервер запущен на порту ${PORT}`);
		});
	})
	.catch((err) => {
		console.error("Ошибка подключения к БД:", err);
	});
