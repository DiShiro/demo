import { useEffect, useState } from "react";
import { enrichProduct, getImageSrc } from "../utils/catalogLogic";

export default function ProductDetailPage({
  product,
  categories,
  orders,
  user,
  draftItems,
  onBack,
  onAddToDraft,
  onConfirmOrder,
  onClearDraft,
}) {
  const enriched = enrichProduct(product, categories, orders);
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState("1");
  const [fieldError, setFieldError] = useState("");

  const selectedVariant = product.variants.find(
    (v) => v.id === selectedVariantId
  );

  useEffect(() => {
    if (!selectedVariantId) {
      const firstAvailable = product.variants.find((v) => v.quantity > 0);
      if (firstAvailable) {
        setSelectedVariantId(firstAvailable.id);
      }
    }
  }, [product, selectedVariantId]);

  const getDraftQty = (variantId) =>
    draftItems
      .filter((i) => i.variant_id === variantId)
      .reduce((sum, i) => sum + i.quantity, 0);

  const getAvailable = (variantId) => {
    const variant = product.variants.find((v) => v.id === variantId);
    if (!variant) return 0;
    return variant.quantity - getDraftQty(variantId);
  };

  const handleQuantityChange = (event) => {
    const raw = event.target.value;
    if (!/^\d*$/.test(raw)) {
      setFieldError("Введите целое положительное число.");
      return;
    }
    if (raw === "0") {
      setFieldError("Количество должно быть больше нуля.");
      return;
    }
    if (selectedVariant && Number(raw) > getAvailable(selectedVariant.id)) {
      setFieldError(
        `Доступно не более ${getAvailable(selectedVariant.id)} шт. (с учётом черновика)`
      );
      return;
    }
    setFieldError("");
    setQuantity(raw);
  };

  const handleVariantSelect = (variant) => {
    if (variant.quantity <= 0) return;
    setSelectedVariantId(variant.id);
    setFieldError("");
    if (Number(quantity) > getAvailable(variant.id)) {
      setQuantity(String(Math.max(getAvailable(variant.id), 1)));
    }
  };

  const handleAddToDraft = () => {
    if (!selectedVariant) {
      setFieldError("Выберите вариант.");
      return;
    }
    const qty = Number(quantity);
    if (!qty || qty < 1) {
      setFieldError("Введите корректное количество.");
      return;
    }
    const available = getAvailable(selectedVariant.id);
    if (qty > available) {
      setFieldError(`Доступно не более ${available} шт. (с учётом черновика)`);
      return;
    }

    onAddToDraft({
      variant_id: selectedVariant.id,
      product_id: product.id,
      product_name: product.name,
      manufacturer_name: product.manufacturer_name,
      size: selectedVariant.size,
      quantity: qty,
      unit_price: enriched.discountedPrice,
    });

    setQuantity("1");
    setFieldError("");
  };

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/picture.png";
  };

  const draftTotal = draftItems.reduce(
    (sum, item) => sum + item.unit_price * item.quantity,
    0
  );

  return (
    <div>
      <div className="page-bar">
        <h1>
          {product.manufacturer_name} | {product.name}
        </h1>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>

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
              <strong>Категория:</strong> {enriched.categoryName}
            </p>
            <p>
              <strong>Производитель:</strong> {product.manufacturer_name}
            </p>
            <p>
              <strong>Состав:</strong> {product.composition}
            </p>
            <p>
              <strong>Описание:</strong> {product.description}
            </p>
            <p>
              <strong>Остаток:</strong> {enriched.totalStock} шт. (
              {enriched.stockLabel})
            </p>
            <p>
              <strong>Цена:</strong>{" "}
              {enriched.discountPercent > 0 ? (
                <>
                  <span className="price-old">{enriched.price} ₽</span>{" "}
                  <span className="price-current">
                    {enriched.discountedPrice} ₽
                  </span>{" "}
                  <span className="discount-badge">
                    Скидка −{enriched.discountPercent}%
                  </span>
                </>
              ) : (
                <span className="price-current">{enriched.price} ₽</span>
              )}
            </p>
          </div>
        </div>

        {user ? (
          <div style={{ marginTop: 20 }}>
            <h3>Выбор варианта</h3>
            <div className="size-buttons">
              {product.variants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  className={
                    "size-btn" +
                    (selectedVariantId === variant.id ? " active" : "")
                  }
                  disabled={variant.quantity <= 0}
                  onClick={() => handleVariantSelect(variant)}
                >
                  {variant.size} (ост. {variant.quantity})
                </button>
              ))}
            </div>

            <label>
              <strong>Количество:</strong>
            </label>
            <input
              type="text"
              className="input"
              value={quantity}
              onChange={handleQuantityChange}
              disabled={!selectedVariant}
            />
            {fieldError && (
              <div style={{ color: "#b91c1c", fontSize: "0.85rem", marginTop: 4 }}>
                {fieldError}
              </div>
            )}

            <div style={{ marginTop: 12 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAddToDraft}
                disabled={!selectedVariant}
              >
                Добавить в черновик
              </button>
            </div>

            {draftItems.length > 0 && (
              <div style={{ marginTop: 24 }}>
                <h3>Черновик заказа</h3>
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
                    {draftItems.map((item, idx) => (
                      <tr key={idx}>
                        <td>
                          {item.manufacturer_name} | {item.product_name}
                        </td>
                        <td>{item.size}</td>
                        <td>{item.quantity}</td>
                        <td>{item.unit_price} ₽</td>
                        <td>{item.unit_price * item.quantity} ₽</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p>
                  <strong>Итого:</strong> {draftTotal} ₽
                </p>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={onConfirmOrder}
                  >
                    Подтвердить заказ
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={onClearDraft}
                  >
                    Отменить заказ
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="notice notice-info" style={{ marginTop: 20 }}>
            <div className="notice-body">
              <span className="notice-icon">ℹ</span>
              <span>Войдите, чтобы оформить заказ.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}