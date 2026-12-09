import React, { useState } from "react";
import { enrichProduct } from "../utils/catalogLogic";
import ProductCard from "../components/ProductCard";

export default function CatalogPage({ products, categories, orders, user, onSelectProduct }) {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [sortBy, setSortBy] = useState("");

  const enrichedProducts = products.map((item) =>
    enrichProduct(item, categories, orders)
  );

  const visibleProducts = enrichedProducts
    .filter((item) => {
      if (categoryId !== "all" && String(item.category_id) !== categoryId) {
        return false;
      }
      const query = search.trim().toLowerCase();
      if (!query) {
        return true;
      }
      return (
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      if (sortBy === "price_asc") {
        return a.discountedPrice - b.discountedPrice;
      }
      if (sortBy === "price_desc") {
        return b.discountedPrice - a.discountedPrice;
      }
      return 0;
    });

  return (
    <div>
      <div className="page-bar">
        <h1>Каталог спортинвентаря</h1>
      </div>

      {user && (
        <div className="filters-bar">
          <input
            className="input"
            type="text"
            placeholder="Поиск по названию и описанию..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="all">Все категории</option>
            {categories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="">Без сортировки</option>
            <option value="price_asc">Цена: по возрастанию</option>
            <option value="price_desc">Цена: по убыванию</option>
          </select>
        </div>
      )}

      <div className="catalog-list">
        {visibleProducts.length === 0 ? (
          <p>Товары не найдены.</p>
        ) : (
          visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={onSelectProduct}
            />
          ))
        )}
      </div>
    </div>
  );
}