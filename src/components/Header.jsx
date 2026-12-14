const ROLE_LABELS = {
  client: "Клиент",
  manager: "Менеджер",
  admin: "Администратор",
};

export default function Header({
  companyName,
  user,
  onNavigate,
  onLogout,
  canViewOrders,
}) {
  return (
    <header className="app-header">
      <div className="brand" onClick={() => onNavigate("catalog")}>
        <img src="/logo.png" alt="Логотип" />
        <div>
          <div className="brand-title">{companyName}</div>
          <div className="brand-subtitle">Система оформления заказов</div>
        </div>
      </div>

      <div className="header-actions">
        {canViewOrders && (
          <button
            type="button"
            className="btn"
            onClick={() => onNavigate("orders")}
          >
            Заказы
          </button>
        )}

        {user ? (
          <>
            <div className="user-badge">
              <div className="user-fio">{user.fullName}</div>
              <div className="user-role">
                {ROLE_LABELS[user.role] || user.role}
              </div>
            </div>
            <button type="button" className="btn" onClick={onLogout}>
              Выйти
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate("login")}
          >
            Войти
          </button>
        )}
      </div>
    </header>
  );
}