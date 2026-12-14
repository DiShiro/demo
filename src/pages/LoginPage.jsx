import { useState } from "react";

export default function LoginPage({ users, onLogin, onBack }) {
  const [login, setLogin] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    onLogin(login);
  };

  return (
    <div className="panel login-box">
      <div className="page-bar">
        <h1>Вход в систему</h1>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <label htmlFor="login-input">
          <strong>Логин пользователя:</strong>
        </label>
        <input
          id="login-input"
          className="input"
          value={login}
          onChange={(e) => setLogin(e.target.value)}
          placeholder="Например: client1, manager1, admin1"
        />
        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: "100%", marginTop: 12 }}
        >
          Войти
        </button>
      </form>

      <div className="field-hint">
        Доступные логины: {users.map((u) => u.login).join(", ")}
      </div>
    </div>
  );
}