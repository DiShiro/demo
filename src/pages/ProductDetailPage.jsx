import { useEffect, useState } from "react";
import { createOrder, getProduct } from "../services/api";
import {
  getImageSrc,
  getProductTitle,
  prepareProduct,
} from "../utils/catalogLogic";

export default function ProductDetailPage({ productId, user, onBack }) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [fieldError, setFieldError] = useState("");
  const [orderError, setOrderError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      setLoading(true);
      setError("");
      setProduct(null);
      setQuantity("1");
      setFieldError("");
      setOrderError("");
      setSuccessMessage("");

      try {
        const data = await getProduct(productId);
        if (!cancelled) {
          setProduct(data);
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

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [productId]);

  const view = product ? prepareProduct(product) : null;

  const handleQuantityChange = (event) => {
    const raw = event.target.value;

    if (!/^\d*$/.test(raw)) {
      setFieldError("Введите целое положительное число.");
      return;
    }

    if (raw === "") {
      setQuantity("");
      setFieldError("");
      return;
    }

    const qty = Number(raw);

    if (qty < 1) {
      setFieldError("Количество должно быть больше нуля.");
      return;
    }

    if (view && qty > view.totalStock) {
      setFieldError(`Доступно не более ${view.totalStock} шт.`);
      return;
    }

    setFieldError("");
    setQuantity(raw);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!user || !product || !view) {
      return;
    }

    const qty = Number(quantity);

    if (!Number.isInteger(qty) || qty < 1) {
      setFieldError("Введите корректное количество.");
      return;
    }

    if (qty > view.totalStock) {
      setFieldError(`Доступно не более ${view.totalStock} шт.`);
      return;
    }

    setSubmitting(true);
    setOrderError("");
    setSuccessMessage("");

    try {
      await createOrder(user.id, product.id, qty);

      setProduct((prev) =>
        prev
          ? {
              ...prev,
              stock: Math.max(0, Number(prev.stock ?? 0) - qty),
            }
          : prev
      );

      setSuccessMessage("Заказ успешно оформлен. Остаток обновлён.");
      setQuantity("1");
    } catch (err) {
      setOrderError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/picture.png";
  };

  return (
    <div>
      <div className="page-bar">
        <h1>{product ? getProductTitle(product) : "Карточка товара"}</h1>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>

      {loading && <div className="panel">Загрузка...</div>}

      {error && (
        <div className="notice notice-error">
          <div className="notice-body">
            <span className="notice-icon">✕</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {!loading && !error && view && (
        <div className="panel">
          <div className="detail-grid">
            <img
              className="detail-image"
              src={getImageSrc(product)}
              alt={product.name}
              onError={handleImageError}
            />

            <div>
              <p>
                <strong>Категория:</strong> {view.categoryName}
              </p>
              <p>
                <strong>Состав:</strong>{" "}
                {product.composition || product.description || "—"}
              </p>
              <p>
                <strong>Описание:</strong> {product.description || "—"}
              </p>
              <p>
                <strong>Остаток:</strong> {view.totalStock} шт. (
                {view.stockLabel})
              </p>
              <p>
                <strong>Цена:</strong>{" "}
                {view.discountPercent > 0 ? (
                  <>
                    <span className="price-old">{view.price} ₽</span>{" "}
                    <span className="price-current">
                      {view.finalPrice} ₽
                    </span>{" "}
                    <span className="discount-badge">
                      Скидка −{view.discountPercent}%
                    </span>
                  </>
                ) : (
                  <span className="price-current">{view.finalPrice} ₽</span>
                )}
              </p>
            </div>
          </div>

          {user ? (
            <form onSubmit={handleSubmit} style={{ marginTop: 20 }}>
              <h3>Оформление заказа</h3>

              <label htmlFor="quantity-input">
                <strong>Количество:</strong>
              </label>
              <input
                id="quantity-input"
                type="text"
                className="input"
                value={quantity}
                onChange={handleQuantityChange}
                disabled={submitting || view.totalStock <= 0}
              />

              {fieldError && (
                <div
                  style={{
                    color: "#b91c1c",
                    fontSize: "0.85rem",
                    marginTop: 4,
                  }}
                >
                  {fieldError}
                </div>
              )}

              {view.totalStock <= 0 && (
                <div className="notice notice-warning" style={{ marginTop: 12 }}>
                  <div className="notice-body">
                    <span className="notice-icon">⚠</span>
                    <span>Товара нет в наличии.</span>
                  </div>
                </div>
              )}

              {orderError && (
                <div className="notice notice-error" style={{ marginTop: 12 }}>
                  <div className="notice-body">
                    <span className="notice-icon">✕</span>
                    <span>{orderError}</span>
                  </div>
                </div>
              )}

              {successMessage && (
                <div className="notice notice-info" style={{ marginTop: 12 }}>
                  <div className="notice-body">
                    <span className="notice-icon">ℹ</span>
                    <span>{successMessage}</span>
                  </div>
                </div>
              )}

              <div style={{ marginTop: 12 }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting || view.totalStock <= 0}
                >
                  {submitting ? "Оформление..." : "Оформить заказ"}
                </button>
              </div>
            </form>
          ) : (
            <div className="notice notice-info" style={{ marginTop: 20 }}>
              <div className="notice-body">
                <span className="notice-icon">ℹ</span>
                <span>Войдите, чтобы оформить заказ.</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}