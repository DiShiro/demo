import { useEffect, useState } from "react";
import rawMockData from "./data/mockData.json";
import { loadFromStorage, saveToStorage, STORAGE_KEY } from "./services/storage";
import Header from "./components/Header";
import NoticeBanner from "./components/NoticeBanner";
import CatalogPage from "./pages/CatalogPage";
import LoginPage from "./pages/LoginPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import OrdersPage from "./pages/OrdersPage";

const ACTIVE_VARIANT = "variantA";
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
  if (saved && Array.isArray(saved.products) && Array.isArray(saved.orders)) {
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

  const navigateTo = (next) => {
    setPrevScreen(screen);
    setScreen(next);
  };

  const handleBack = () => {
    if (prevScreen && prevScreen !== screen) {
      setScreen(prevScreen);
    } else {
      setScreen("catalog");
    }
  };

  const handleLogin = (loginValue) => {
    const cleanedLogin = loginValue.trim();
    const foundUser = users.find((item) => item.login === cleanedLogin);
    if (!foundUser) {
      setNotice({
        type: "error",
        title: "Ошибка авторизации",
        message: "Пользователь с таким логином не найден.",
      });
      return;
    }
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

  const handleSelectProduct = (productId) => {
    setSelectedProductId(productId);
    setPrevScreen(screen);
    setScreen("detail");
  };

  const handleAddToDraft = (item) => {
    setDraftItems((prev) => {
      const existingIndex = prev.findIndex(
        (i) => i.variant_id === item.variant_id
      );
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + item.quantity,
        };
        return updated;
      }
      return [...prev, item];
    });
  };

  const handleClearDraft = () => {
    setDraftItems([]);
  };

  const handleConfirmOrder = () => {
    const orderOwner = targetClient || user;
    if (!orderOwner || draftItems.length === 0) return;

    for (const draftItem of draftItems) {
      const product = products.find((p) => p.id === draftItem.product_id);
      if (!product) return;
      const variant = product.variants.find(
        (v) => v.id === draftItem.variant_id
      );
      if (!variant || variant.quantity < draftItem.quantity) {
        setNotice({
          type: "error",
          title: "Недостаточно товара",
          message: `Товар "${draftItem.product_name}" (${draftItem.size}) — осталось ${
            variant ? variant.quantity : 0
          } шт.`,
        });
        return;
      }
    }

    const nextOrderId =
      orders.length > 0 ? Math.max(...orders.map((o) => o.id)) + 1 : 1;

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
        const newVariants = product.variants.map((variant) => {
          const ordered = draftItems.find(
            (item) => item.variant_id === variant.id
          );
          if (ordered) {
            return {
              ...variant,
              quantity: variant.quantity - ordered.quantity,
            };
          }
          return variant;
        });
        return { ...product, variants: newVariants };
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

  const handleDeleteOrder = (orderId) => {
    const orderToDelete = orders.find((o) => o.id === orderId);
    if (!orderToDelete) return;

    setProducts((prevProducts) =>
      prevProducts.map((product) => {
        const newVariants = product.variants.map((variant) => {
          const item = orderToDelete.items.find(
            (i) => i.variant_id === variant.id
          );
          if (item) {
            return { ...variant, quantity: variant.quantity + item.quantity };
          }
          return variant;
        });
        return { ...product, variants: newVariants };
      })
    );

    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    setNotice({
      type: "info",
      title: "Заказ удалён",
      message: `Заказ №${orderId} удалён. Остатки возвращены.`,
    });
  };

  const handleDeleteOrderItem = (orderId, itemId) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    const itemToDelete = order.items.find((i) => i.id === itemId);
    if (!itemToDelete) return;

    setProducts((prevProducts) =>
      prevProducts.map((product) => {
        const newVariants = product.variants.map((variant) => {
          if (variant.id === itemToDelete.variant_id) {
            return {
              ...variant,
              quantity: variant.quantity + itemToDelete.quantity,
            };
          }
          return variant;
        });
        return { ...product, variants: newVariants };
      })
    );

    const newItems = order.items.filter((i) => i.id !== itemId);
    if (newItems.length === 0) {
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      setNotice({
        type: "info",
        title: "Заказ пуст",
        message: "Последняя позиция удалена — заказ удалён целиком.",
      });
    } else {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, items: newItems } : o))
      );
      setNotice({
        type: "info",
        title: "Позиция удалена",
        message: "Количество возвращено в остаток.",
      });
    }
  };

  const handleChangeOrderDate = (orderId, newDate) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, order_date: newDate } : o))
    );
  };

  const handleAddOrder = (orderData) => {
    const nextOrderId =
      orders.length > 0 ? Math.max(...orders.map((o) => o.id)) + 1 : 1;

    const newOrder = {
      id: nextOrderId,
      user_id: user?.id || 0,
      client_full_name: orderData.client_full_name,
      order_date: orderData.order_date,
      items: orderData.items.map((item, idx) => ({
        id: Date.now() + idx,
        ...item,
      })),
    };

    setProducts((prevProducts) =>
      prevProducts.map((product) => {
        const newVariants = product.variants.map((variant) => {
          const item = orderData.items.find(
            (i) => i.variant_id === variant.id
          );
          if (item) {
            return { ...variant, quantity: variant.quantity - item.quantity };
          }
          return variant;
        });
        return { ...product, variants: newVariants };
      })
    );

    setOrders((prev) => [newOrder, ...prev]);
    setNotice({
      type: "info",
      title: "Заказ создан",
      message: `Новый заказ №${newOrder.id} добавлен.`,
    });
  };

  const canManageOrders =
    user && (user.role_code === "manager" || user.role_code === "admin");
  const selectedProduct = products.find((p) => p.id === selectedProductId);

  return (
    <div>
      <Header
        companyName={COMPANY_NAME}
        user={user}
        onNavigate={navigateTo}
        onLogout={handleLogout}
        canManageOrders={canManageOrders}
        draftCount={draftItems.length}
      />

      <main className="container">
        {notice && (
          <NoticeBanner notice={notice} onClose={() => setNotice(null)} />
        )}

        {screen === "catalog" && (
          <CatalogPage
            products={products}
            categories={categories}
            orders={orders}
            user={user}
            catalogTitle={initialDataset.catalogTitle}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {screen === "login" && (
          <LoginPage users={users} onLogin={handleLogin} onBack={handleBack} />
        )}

        {screen === "detail" && selectedProduct && (
          <ProductDetailPage
            product={selectedProduct}
            categories={categories}
            orders={orders}
            user={user}
            draftItems={draftItems}
            onBack={handleBack}
            onAddToDraft={handleAddToDraft}
            onConfirmOrder={handleConfirmOrder}
            onClearDraft={handleClearDraft}
          />
        )}

        {screen === "orders" && canManageOrders && (
          <OrdersPage
            orders={orders}
            products={products}
            categories={categories}
            user={user}
            onBack={handleBack}
            onDeleteOrder={handleDeleteOrder}
            onDeleteOrderItem={handleDeleteOrderItem}
            onChangeOrderDate={handleChangeOrderDate}
            onAddOrder={handleAddOrder}
          />
        )}
      </main>
    </div>
  );
}