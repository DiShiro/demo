import { useEffect, useState } from "react";
import Header from "./components/Header";
import NoticeBanner from "./components/NoticeBanner";
import CatalogPage from "./pages/CatalogPage";
import LoginPage from "./pages/LoginPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import OrdersPage from "./pages/OrdersPage";
import { loadUser, saveUser } from "./services/storage";

const COMPANY_NAME = "ООО «СтепМаркет»";

const PAGE_TITLES = {
  catalog: `${COMPANY_NAME} — Каталог обуви`,
  detail: `${COMPANY_NAME} — Карточка товара`,
  login: `${COMPANY_NAME} — Вход в систему`,
  orders: `${COMPANY_NAME} — Управление заказами`,
};

export default function App() {
  const [user, setUser] = useState(() => loadUser());
  const [screen, setScreen] = useState("catalog");
  const [prevScreen, setPrevScreen] = useState("catalog");
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    document.title = PAGE_TITLES[screen] || COMPANY_NAME;
  }, [screen]);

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

  const handleLoginSuccess = (foundUser) => {
    setUser(foundUser);
    saveUser(foundUser);
    setScreen("catalog");
    setNotice({
      type: "info",
      title: "Вход выполнен",
      message: `Добро пожаловать, ${foundUser.fullName}.`,
    });
  };

  const handleLogout = () => {
    setUser(null);
    saveUser(null);
    setScreen("catalog");
    setNotice({
      type: "info",
      title: "Вы вышли",
      message: "Гостевой режим.",
    });
  };

  const handleSelectProduct = (productId) => {
    setSelectedProductId(productId);
    setPrevScreen(screen);
    setScreen("detail");
  };

  return (
    <div>
      <Header
        companyName={COMPANY_NAME}
        user={user}
        onNavigate={navigateTo}
        onLogout={handleLogout}
        canViewOrders={Boolean(user)}
      />

      <main className="container">
        {notice && (
          <NoticeBanner notice={notice} onClose={() => setNotice(null)} />
        )}

        {screen === "catalog" && (
          <CatalogPage
            user={user}
            catalogTitle="Каталог обуви"
            onSelectProduct={handleSelectProduct}
          />
        )}

        {screen === "login" && (
          <LoginPage
            onLogin={handleLoginSuccess}
            onBack={handleBack}
          />
        )}

        {screen === "detail" && selectedProductId && (
          <ProductDetailPage
            productId={selectedProductId}
            user={user}
            onBack={handleBack}
          />
        )}

        {screen === "orders" && user && (
          <OrdersPage user={user} onBack={handleBack} />
        )}
      </main>
    </div>
  );
}