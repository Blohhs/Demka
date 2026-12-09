import React, { useState } from "react";

export default function ProductDetailPage({ 
  product, 
  onBack, 
  draftItems, 
  setDraftItems, 
  onConfirmOrder, 
  user 
}) {
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState("");
  const [fieldError, setFieldError] = useState("");

  if (!product) {
    return (
      <div className="panel">
        <p>Товар не найден.</p>
        <button className="btn" onClick={onBack}>← Назад</button>
      </div>
    );
  }

  const selectedVariant = product.variants.find((v) => v.id === selectedVariantId);

  const handleQuantityChange = (event) => {
    const raw = event.target.value;
    
    if (!/^\d*$/.test(raw)) {
      setFieldError("Введите целое положительное число.");
      return;
    }

    if (selectedVariant && Number(raw) > selectedVariant.quantity) {
      setFieldError(`Доступно не более ${selectedVariant.quantity} шт.`);
      return;
    }

    setFieldError("");
    setQuantity(raw);
  };

  const handleAddToDraft = () => {
    if (!user) {
      alert("Для оформления заказа нужно авторизоваться.");
      return;
    }

    if (!selectedVariant) {
      setFieldError("Выберите размер/вариант.");
      return;
    }

    const qty = Number(quantity);
    if (qty < 1) {
      setFieldError("Количество должно быть больше нуля.");
      return;
    }

    const existingItem = draftItems.find((item) => item.variant_id === selectedVariant.id);

    if (existingItem) {
      setDraftItems(draftItems.map((item) => 
        item.variant_id === selectedVariant.id 
          ? { ...item, quantity: item.quantity + qty } 
          : item
      ));
    } else {
      setDraftItems([
        ...draftItems,
        {
          product_id: product.id,
          product_name: product.name,
          manufacturer_name: product.manufacturer_name,
          variant_id: selectedVariant.id,
          size: selectedVariant.size,
          quantity: qty,
          unit_price: product.discountedPrice,
        }
      ]);
    }

    setQuantity("");
    setFieldError("");
  };

  const draftTotal = draftItems.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);

  return (
    <div className="panel">
      <div className="page-bar">
        <h1>{product.manufacturer_name} | {product.name}</h1>
        <button type="button" className="btn" onClick={onBack}>← Назад</button>
      </div>

      <div className="detail-grid">
        <img 
          className="detail-image" 
          src={product.image || "/picture.png"} 
          alt={product.name} 
          onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = "/picture.png"; }}
        />
        
        <div>
          <p className="product-meta">Категория: {product.categoryName}</p>
          <p className="product-meta">Состав: {product.composition}</p>
          <p className="product-meta">Описание: {product.description}</p>
          <p className="product-meta">На складе: {product.totalStock} шт. ({product.stockLabel})</p>
          
          <div style={{ marginTop: "20px" }}>
            <h3 className="product-title">{product.discountedPrice} ₽</h3>
            {product.discountPercent > 0 && (
              <span className="price-old">{product.base_price} ₽ (Скидка –{product.discountPercent}%)</span>
            )}
          </div>

          <hr style={{ margin: "20px 0", borderColor: "#cbd5e1" }} />

          {user ? (
            <div>
              <h3>Оформление заказа</h3>
              <p><strong>Выберите вариант:</strong></p>
              <div className="size-buttons">
                {product.variants.map((variant) => (
                  <button
                    key={variant.id}
                    type="button"
                    className={`size-btn ${selectedVariantId === variant.id ? "active" : ""}`}
                    disabled={variant.quantity === 0}
                    onClick={() => {
                      setSelectedVariantId(variant.id);
                      setQuantity("");
                      setFieldError("");
                    }}
                  >
                    {variant.size} ({variant.quantity} шт.)
                  </button>
                ))}
              </div>

              <div style={{ marginTop: "10px" }}>
                <label>Количество:</label>
                <input
                  className="input"
                  type="text"
                  value={quantity}
                  onChange={handleQuantityChange}
                  placeholder={selectedVariant ? `До ${selectedVariant.quantity} шт.` : "Сначала выберите вариант"}
                  disabled={!selectedVariant}
                />
                {fieldError && <div className="field-hint" style={{ color: "red" }}>{fieldError}</div>}
              </div>

              <button 
                type="button" 
                className="btn" 
                style={{ marginTop: "10px" }}
                onClick={handleAddToDraft}
              >
                Добавить в черновик
              </button>
            </div>
          ) : (
            <p style={{ color: "red" }}>Войдите в систему, чтобы оформить заказ.</p>
          )}
        </div>
      </div>

      {draftItems.length > 0 && (
        <div style={{ marginTop: "30px", padding: "15px", border: "1px solid #cbd5e1", borderRadius: "8px", backgroundColor: "#f8fafc" }}>
          <h3>Ваш черновик заказа:</h3>
          <table className="table">
            <thead>
              <tr>
                <th>Товар</th>
                <th>Вариант</th>
                <th>Кол-во</th>
                <th>Цена</th>
                <th>Сумма</th>
              </tr>
            </thead>
            <tbody>
              {draftItems.map((item, index) => (
                <tr key={index}>
                  <td>{item.manufacturer_name} | {item.product_name}</td>
                  <td>{item.size}</td>
                  <td>{item.quantity}</td>
                  <td>{item.unit_price} ₽</td>
                  <td>{item.unit_price * item.quantity} ₽</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: "15px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3>Итого: {draftTotal} ₽</h3>
            <div>
              <button className="btn" onClick={() => setDraftItems([])} style={{ marginRight: "10px" }}>
                Отказаться (Очистить)
              </button>
              <button className="btn btn-primary" onClick={onConfirmOrder}>
                Подтвердить заказ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}