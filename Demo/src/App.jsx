import React, { useEffect, useState } from "react";
import rawMockData from "./data/mockData.json";
import { loadFromStorage, saveToStorage } from "./services/storage";
import CatalogPage from "./pages/CatalogPage";
import LoginPage from "./pages/LoginPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import { enrichProduct } from "./utils/catalogLogic";
import OrdersPage from "./pages/OrdersPage";

const ACTIVE_VARIANT = "variantB";
const STORAGE_KEY = `pr_de_state_${ACTIVE_VARIANT}`;

const initialDataset = rawMockData[ACTIVE_VARIANT];
const COMPANY_NAME = initialDataset.companyName;

const PAGE_TITLES = {
  catalog: `${COMPANY_NAME} — ${initialDataset.catalogTitle}`,
  detail: `${COMPANY_NAME} — Карточка товара`,
  login: `${COMPANY_NAME} — Авторизация`,
  orders: `${COMPANY_NAME} — Управление заказами`,
};

function loadInitialState() {
  const saved = loadFromStorage(STORAGE_KEY, null);
  if (saved) {
    return saved;
  }

  return {
    products: initialDataset.products,
    orders: initialDataset.orders,
  };
}

export default function App() {
  const [initialState] = useState(loadInitialState);

  const [products, setProducts] = useState(initialState.products);
  const [orders, setOrders] = useState(initialState.orders);
  const users = initialDataset.users;
  const categories = initialDataset.categories;

  const [user, setUser] = useState(null);
  const [screen, setScreen] = useState("catalog");
  const [prevScreen, setPrevScreen] = useState("catalog");
  const [selectedProductId, setSelectedProductId] = useState(null);

  const [draftItems, setDraftItems] = useState([]);
  const [targetClient, setTargetClient] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    document.title = PAGE_TITLES[screen] || COMPANY_NAME;
  }, [screen]);

  useEffect(() => {
    saveToStorage(STORAGE_KEY, { products, orders });
  }, [products, orders]);

  const navigateTo = (nextScreen) => {
    setPrevScreen(screen);
    setScreen(nextScreen);
  };

  const handleBack = () => {
    if (prevScreen && prevScreen !== screen) {
      setScreen(prevScreen);
    } else {
      setScreen("catalog");
    }
  };

  const handleLogin = (foundUser) => {
    setUser(foundUser);
    setTargetClient(foundUser);
    setScreen("catalog");
    setNotice({
      type: "info",
      title: "Вход выполнен",
      message: `Добро пожаловать, ${foundUser.full_name} (${foundUser.role_name}).`,
    });
  };

  const handleLogout = () => {
    setUser(null);
    setTargetClient(null);
    setDraftItems([]);
    setScreen("catalog");
    setNotice(null);
  };

  const handleSelectProduct = (id) => {
    setSelectedProductId(id);
    navigateTo("detail");
  };

  const handleConfirmOrder = () => {
    const orderOwner = targetClient || user;
    if (!orderOwner || draftItems.length === 0) {
      return;
    }

    const nextOrderId = orders.length > 0 ? Math.max(...orders.map((o) => o.id)) + 1 : 1;

    const newOrder = {
      id: nextOrderId,
      user_id: orderOwner.id,
      client_full_name: orderOwner.full_name,
      order_date: new Date().toISOString().slice(0, 10),
      items: draftItems.map((item, index) => ({
        id: Date.now() + index,
        variant_id: item.variant_id,
        product_id: item.product_id,
        product_name: item.product_name,
        manufacturer_name: item.manufacturer_name,
        size: item.size,
        quantity: item.quantity,
        unit_price: item.unit_price,
      })),
    };

    setProducts((prevProducts) =>
      prevProducts.map((product) => {
        const productDraftItems = draftItems.filter((d) => d.product_id === product.id);
        if (productDraftItems.length === 0) {
          return product;
        }

        return {
          ...product,
          variants: product.variants.map((variant) => {
            const draftItem = productDraftItems.find((d) => d.variant_id === variant.id);
            if (draftItem) {
              return { ...variant, quantity: variant.quantity - draftItem.quantity };
            }
            return variant;
          }),
        };
      })
    );

    setOrders((prev) => [newOrder, ...prev]);
    setDraftItems([]);
    setTargetClient(user);
    setScreen("catalog");
    setNotice({
      type: "info",
      title: "Заказ оформлен",
      message: `Заказ №${newOrder.id} успешно сохранён.`,
    });
  };

  const canManageOrders = user && (user.role_code === "manager" || user.role_code === "admin");

  return (
    <div>
      <header className="app-header">
        <div className="brand" onClick={() => navigateTo("catalog")}>
          <img src="/logo.png" alt="Логотип" />
          <div>
            <div className="brand-title">{COMPANY_NAME}</div>
            <div className="brand-subtitle">Система оформления заказов</div>
          </div>
        </div>

        <div className="header-actions">
          {canManageOrders && (
            <button type="button" className="btn" onClick={() => navigateTo("orders")}>
              Заказы
            </button>
          )}

          {user ? (
            <>
              <div className="user-badge">
                <div className="user-fio">{user.full_name}</div>
                <div className="user-role">{user.role_name}</div>
              </div>
              <button type="button" className="btn" onClick={handleLogout}>
                Выйти
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => navigateTo("login")}>
              Войти
            </button>
          )}
        </div>
      </header>

      <main className="container">
        {notice && (
          <div className={`notice notice-${notice.type}`}>
            <div className="notice-body">
              <strong>{notice.title}: </strong>
              <span>{notice.message}</span>
            </div>
            <button type="button" className="btn" onClick={() => setNotice(null)}>
              Закрыть
            </button>
          </div>
        )}

        {screen === "login" && (
          <LoginPage 
            users={users} 
            onLogin={handleLogin} 
            onBack={handleBack} 
            setNotice={setNotice} 
          />
        )}

        {screen === "catalog" && (
          <CatalogPage 
            products={products} 
            categories={categories} 
            orders={orders} 
            user={user} 
            onSelectProduct={handleSelectProduct} 
          />
        )}

        {screen === "detail" && (
          <ProductDetailPage
            product={
              products.find(p => p.id === selectedProductId) 
                ? enrichProduct(products.find(p => p.id === selectedProductId), categories, orders)
                : null
            }
            onBack={handleBack}
            draftItems={draftItems}
            setDraftItems={setDraftItems}
            onConfirmOrder={handleConfirmOrder}
            user={user}
          />
        )}

        {screen === "orders" && canManageOrders && (
          <OrdersPage
            orders={orders}
            setOrders={setOrders}
            products={products}
            setProducts={setProducts}
            user={user}
            onBack={handleBack}
            navigateTo={navigateTo}
            setNotice={setNotice}
          />
        )}
      </main>
    </div>
  );
}