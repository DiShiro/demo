import { useState } from "react";
import { login as apiLogin } from "../services/api";

export default function LoginPage({ onLogin, onBack }) {
  const [login, setLogin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const cleaned = login.trim();
    if (!cleaned) {
      setError("Введите логин.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const user = await apiLogin(cleaned);
      onLogin(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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
          disabled={loading}
        />

        {error && (
          <div className="notice notice-error" style={{ marginTop: 12 }}>
            <div className="notice-body">
              <span className="notice-icon">✕</span>
              <span>{error}</span>
            </div>
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: "100%", marginTop: 12 }}
          disabled={loading}
        >
          {loading ? "Вход..." : "Войти"}
        </button>
      </form>

      <div className="field-hint">
        Доступные логины: client1, manager1, admin1
      </div>
    </div>
  );
}