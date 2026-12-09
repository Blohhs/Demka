import React from "react";

export default function OrdersPage({ 
  orders, 
  setOrders, 
  products, 
  setProducts, 
  user, 
  onBack, 
  navigateTo,
  setNotice 
}) {

  const handleDeleteOrder = (orderId) => {
    const orderToDelete = orders.find((o) => o.id === orderId);
    if (!orderToDelete) {
      return;
    }

    setProducts((prevProducts) =>
      prevProducts.map((product) => {
        const orderItemsForProduct = orderToDelete.items.filter(
          (item) => item.product_id === product.id
        );
        if (orderItemsForProduct.length === 0) {
          return product;
        }

        return {
          ...product,
          variants: product.variants.map((variant) => {
            const orderItemsForVariant = orderItemsForProduct.filter(
              (item) => item.variant_id === variant.id
            );
            if (orderItemsForVariant.length === 0) {
              return variant;
            }
            
            const returnQty = orderItemsForVariant.reduce(
              (sum, item) => sum + item.quantity, 
              0
            );
            return { ...variant, quantity: variant.quantity + returnQty };
          }),
        };
      })
    );

    setOrders((prevOrders) => prevOrders.filter((o) => o.id !== orderId));
    setNotice({
      type: "info",
      title: "Заказ удален",
      message: `Заказ №${orderId} полностью удален, остатки возвращены.`,
    });
  };

  const handleDeleteItem = (orderId, itemId) => {
    if (user.role_code !== "admin") {
      return;
    }

    const isConfirmed = window.confirm(
      "Вы уверены, что хотите удалить позицию? Это необратимая операция, остатки вернутся на склад."
    );
    if (!isConfirmed) {
      return;
    }

    const order = orders.find((o) => o.id === orderId);
    const itemToDelete = order.items.find((i) => i.id === itemId);
    if (!itemToDelete) {
      return;
    }

    setProducts((prevProducts) =>
      prevProducts.map((product) => {
        if (product.id !== itemToDelete.product_id) {
          return product;
        }
        return {
          ...product,
          variants: product.variants.map((variant) => {
            if (variant.id !== itemToDelete.variant_id) {
              return variant;
            }
            return { ...variant, quantity: variant.quantity + itemToDelete.quantity };
          }),
        };
      })
    );

    setOrders((prevOrders) =>
      prevOrders.map((o) => {
        if (o.id !== orderId) {
          return o;
        }
        return {
          ...o,
          items: o.items.filter((i) => i.id !== itemId),
        };
      })
    );
  };

  const handleDateChange = (orderId, newDate) => {
    if (user.role_code !== "admin") {
      return;
    }

    setOrders((prevOrders) =>
      prevOrders.map((o) => {
        if (o.id === orderId) {
          return { ...o, order_date: newDate };
        }
        return o;
      })
    );
  };

  const calculateTotal = (items) => {
    return items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  };

  return (
    <div className="panel">
      <div className="page-bar">
        <h1>Управление заказами ({user.role_name})</h1>
        <div>
          <button 
            type="button" 
            className="btn btn-primary" 
            onClick={() => navigateTo("catalog")}
            style={{ marginRight: "10px" }}
          >
            Добавить заказ
          </button>
          <button type="button" className="btn" onClick={onBack}>
            ← Назад
          </button>
        </div>
      </div>

      {orders.length === 0 ? (
        <p>Заказов пока нет.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>№ / Дата</th>
                <th>Клиент</th>
                <th>Состав заказа</th>
                <th>Итого</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <strong>№{order.id}</strong>
                    <br />
                    {user.role_code === "admin" ? (
                      <input
                        type="date"
                        className="input"
                        style={{ padding: "4px", marginTop: "4px", width: "130px" }}
                        value={order.order_date}
                        onChange={(e) => handleDateChange(order.id, e.target.value)}
                      />
                    ) : (
                      <span>{order.order_date}</span>
                    )}
                  </td>
                  
                  <td>{order.client_full_name}</td>
                  
                  <td>
                    <ul style={{ paddingLeft: "15px", margin: 0 }}>
                      {order.items.map((item) => (
                        <li key={item.id} style={{ marginBottom: "8px" }}>
                          {item.manufacturer_name} | {item.product_name} 
                          <br />
                          <span style={{ fontSize: "0.85rem", color: "#475569" }}>
                            Вариант: {item.size} | {item.quantity} шт. × {item.unit_price} ₽
                          </span>
                          {user.role_code === "admin" && (
                            <button
                              type="button"
                              className="btn btn-danger"
                              style={{ padding: "2px 6px", fontSize: "0.75rem", marginLeft: "10px" }}
                              onClick={() => handleDeleteItem(order.id, item.id)}
                            >
                              Удалить позицию
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </td>
                  
                  <td>
                    <strong>{calculateTotal(order.items)} ₽</strong>
                  </td>
                  
                  <td>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => handleDeleteOrder(order.id)}
                    >
                      Удалить заказ
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}