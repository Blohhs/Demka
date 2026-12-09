const { sequelize, Category, User, Product, Order } = require("./models");
const mockData = require("./mockData.json");

async function seedDatabase() {
	try {
		await sequelize.authenticate();
		console.log("Подключение к базе установлено.");

		await sequelize.sync({ force: true });
		console.log("Таблицы пересозданы.");

		const data = mockData.variantB;

		for (const cat of data.categories) {
			await Category.create({ id: cat.id, name: cat.name });
		}

		for (const u of data.users) {
			await User.create({
				id: u.id,
				login: u.login,
				fullName: u.full_name,
				role: u.role_code,
			});
		}

		for (const p of data.products) {
			const totalStock = p.variants.reduce(
				(sum, v) => sum + v.quantity,
				0,
			);
			await Product.create({
				id: p.id,
				name: p.name,
				description: p.description,
				price: p.base_price,
				stock: totalStock,
				image: p.image || null,
				manufacturer: p.manufacturer_name,
				composition: p.composition,
				categoryId: p.category_id,
			});
		}

		for (const o of data.orders) {
			for (const item of o.items) {
				await Order.create({
					userId: o.user_id,
					productId: item.product_id,
					quantity: item.quantity,
					totalPrice: item.quantity * item.unit_price,
					status: "new",
					createdAt: o.order_date,
				});
			}
		}

		console.log("База данных успешно заполнена!");
		process.exit(0);
	} catch (error) {
		console.error("Ошибка при заполнении базы:", error);
		process.exit(1);
	}
}

seedDatabase();
