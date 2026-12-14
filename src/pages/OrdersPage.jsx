import { useEffect, useState } from "react";
import {
  deleteOrder,
  getOrders,
  updateOrderStatus,
} from "../services/api";

const STATUS_LABELS = {
  new: "Новый",
  completed: "Завершён",
  cancelled: "Отменён",
};

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString("ru-RU");
}

export default function OrdersPage({ user, onBack }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadOrders() {
      setLoading(true);
      setError("");

      try {
        const data = await getOrders(user.id);
        if (!cancelled) {
          setOrders(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadOrders();

    return () => {
      cancelled = true;
    };
  }, [user.id]);

  const handleStatus = async (orderId, status) => {
    setActionError("");
    setBusyId(orderId);

    try {
      const updated = await updateOrderStatus(user.id, orderId, status);

      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, ...updated } : order
        )
      );
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (orderId) => {
    const confirmed = window.confirm(`Удалить заказ №${orderId}?`);

    if (!confirmed) {
      return;
    }

    setActionError("");
    setBusyId(orderId);

    try {
      await deleteOrder(user.id, orderId);
      setOrders((prev) => prev.filter((order) => order.id !== orderId));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="page-bar">
        <h1>Управление заказами</h1>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>

      {actionError && (
        <div className="notice notice-error">
          <div className="notice-body">
            <span className="notice-icon">✕</span>
            <span>{actionError}</span>
          </div>
        </div>
      )}

      {loading && <div className="panel">Загрузка...</div>}

      {error && (
        <div className="notice notice-error">
          <div className="notice-body">
            <span className="notice-icon">✕</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {!loading && !error && orders.length === 0 && (
        <div className="panel">Заказы отсутствуют.</div>
      )}

      {!loading &&
        !error &&
        orders.map((order) => {
          const isCancelled = order.status === "cancelled";

          const canCancel =
            !isCancelled &&
            (user.role === "admin" ||
              user.role === "manager" ||
              order.userId === user.id);

          const canComplete =
            user.role === "admin" || user.role === "manager";

          const canDelete = user.role === "admin";
          const isBusy = busyId === order.id;

          return (
            <div className="panel" key={order.id}>
              <div className="page-bar" style={{ marginBottom: 8 }}>
                <h2>Заказ №{order.id}</h2>
              </div>

              <p>
                <strong>Дата:</strong> {formatDate(order.createdAt)}
              </p>
              <p>
                <strong>Клиент:</strong> {order.user?.fullName || "—"}
              </p>

              <table className="table">
                <thead>
                  <tr>
                    <th>Товар</th>
                    <th>Кол-во</th>
                    <th>Сумма</th>
                    <th>Статус</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      {order.product?.name || `Товар #${order.productId}`}
                    </td>
                    <td>{order.quantity}</td>
                    <td>{order.totalPrice} ₽</td>
                    <td>{STATUS_LABELS[order.status] || order.status}</td>
                  </tr>
                </tbody>
              </table>

              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                {canCancel && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={isBusy}
                    onClick={() => handleStatus(order.id, "cancelled")}
                  >
                    Отменить заказ
                  </button>
                )}

                {canComplete && order.status === "new" && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={isBusy}
                    onClick={() => handleStatus(order.id, "completed")}
                  >
                    Завершить
                  </button>
                )}

                {canDelete && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={isBusy}
                    onClick={() => handleDelete(order.id)}
                  >
                    Удалить заказ
                  </button>
                )}
              </div>
            </div>
          );
        })}
    </div>
  );
}