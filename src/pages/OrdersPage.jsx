import { useMemo, useState } from "react";
import { enrichProduct } from "../utils/catalogLogic";

export default function OrdersPage({
  orders,
  products,
  categories,
  user,
  onBack,
  onDeleteOrder,
  onDeleteOrderItem,
  onChangeOrderDate,
  onAddOrder,
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [clientName, setClientName] = useState("");
  const [orderDate, setOrderDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [search, setSearch] = useState("");
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState("1");
  const [newItems, setNewItems] = useState([]);
  const [formError, setFormError] = useState("");

  const isAdmin = user?.role_code === "admin";

  const enrichedProducts = useMemo(
    () => products.map((p) => enrichProduct(p, categories, orders)),
    [products, categories, orders]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return enrichedProducts;
    }
    return enrichedProducts.filter((p) => {
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.manufacturer_name.toLowerCase().includes(q)
      );
    });
  }, [enrichedProducts, search]);

  const selectedProduct =
    enrichedProducts.find((p) => p.id === selectedProductId) || null;

  const selectedVariant =
    selectedProduct?.variants.find((v) => v.id === selectedVariantId) || null;

  const getNewItemsQty = (variantId) => {
    return newItems
      .filter((item) => item.variant_id === variantId)
      .reduce((sum, item) => sum + item.quantity, 0);
  };

  const getAvailable = (variant) => {
    return variant.quantity - getNewItemsQty(variant.id);
  };

  const resetAddForm = () => {
    setClientName("");
    setOrderDate(new Date().toISOString().slice(0, 10));
    setSearch("");
    setSelectedProductId(null);
    setSelectedVariantId(null);
    setQuantity("1");
    setNewItems([]);
    setFormError("");
  };

  const handleOpenAdd = () => {
    resetAddForm();
    setShowAddForm(true);
  };

  const handleCancelAdd = () => {
    setShowAddForm(false);
    resetAddForm();
  };

  const handleSelectProduct = (product) => {
    setSelectedProductId(product.id);
    const firstAvailable = product.variants.find((v) => getAvailable(v) > 0);
    setSelectedVariantId(firstAvailable ? firstAvailable.id : null);
    setQuantity("1");
    setFormError("");
  };

  const handleQuantityChange = (event) => {
    const raw = event.target.value;

    if (!/^\d*$/.test(raw)) {
      setFormError("Введите целое положительное число.");
      return;
    }

    if (raw === "") {
      setQuantity("");
      setFormError("");
      return;
    }

    const qty = Number(raw);
    if (qty < 1) {
      setFormError("Количество должно быть больше нуля.");
      return;
    }

    if (selectedVariant && qty > getAvailable(selectedVariant)) {
      setFormError(`Доступно не более ${getAvailable(selectedVariant)} шт.`);
      return;
    }

    setFormError("");
    setQuantity(raw);
  };

  const handleAddItem = () => {
    if (!selectedProduct) {
      setFormError("Выберите товар.");
      return;
    }
    if (!selectedVariant) {
      setFormError("Выберите вариант.");
      return;
    }

    const qty = Number(quantity);
    if (!qty || qty < 1) {
      setFormError("Введите корректное количество.");
      return;
    }

    const available = getAvailable(selectedVariant);
    if (qty > available) {
      setFormError(`Доступно не более ${available} шт.`);
      return;
    }

    const newItem = {
      variant_id: selectedVariant.id,
      product_id: selectedProduct.id,
      product_name: selectedProduct.name,
      manufacturer_name: selectedProduct.manufacturer_name,
      size: selectedVariant.size,
      quantity: qty,
      unit_price: selectedProduct.discountedPrice,
    };

    setNewItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.variant_id === newItem.variant_id
      );

      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + qty,
        };
        return updated;
      }

      return [...prev, newItem];
    });

    setQuantity("1");
    setFormError("");
  };

  const handleRemoveNewItem = (index) => {
    setNewItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveOrder = () => {
    if (!clientName.trim()) {
      setFormError("Укажите ФИО клиента.");
      return;
    }

    if (newItems.length === 0) {
      setFormError("Добавьте хотя бы одну позицию.");
      return;
    }

    for (const item of newItems) {
      const product = products.find((p) => p.id === item.product_id);
      const variant = product?.variants.find((v) => v.id === item.variant_id);

      if (!variant || variant.quantity < item.quantity) {
        setFormError(
          `Недостаточно товара: ${item.product_name} (${item.size}).`
        );
        return;
      }
    }

    onAddOrder({
      client_full_name: clientName.trim(),
      order_date: orderDate,
      items: newItems,
    });

    setShowAddForm(false);
    resetAddForm();
  };

  const newTotal = newItems.reduce(
    (sum, item) => sum + item.quantity * item.unit_price,
    0
  );

  return (
    <div>
      <div className="page-bar">
        <h1>Управление заказами</h1>
        <div style={{ display: "flex", gap: 8 }}>
          {!showAddForm && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleOpenAdd}
            >
              Добавить заказ
            </button>
          )}
          <button type="button" className="btn" onClick={onBack}>
            ← Назад
          </button>
        </div>
      </div>

      {showAddForm && (
        <div className="panel">
          <h2>Новый заказ</h2>

          <div style={{ display: "grid", gap: 12, marginBottom: 16 }}>
            <label>
              <strong>ФИО клиента:</strong>
              <input
                className="input"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Например: Иванов Иван Иванович"
              />
            </label>

            <label>
              <strong>Дата заказа:</strong>
              <input
                type="date"
                className="input"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
              />
            </label>
          </div>

          <h3>Поиск товара</h3>
          <input
            className="input"
            placeholder="Поиск по наименованию, описанию, производителю..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="panel"
                style={{
                  cursor: "pointer",
                  marginBottom: 0,
                  borderColor:
                    selectedProductId === product.id ? "#1e40af" : undefined,
                }}
                onClick={() => handleSelectProduct(product)}
              >
                <strong>
                  {product.manufacturer_name} | {product.name}
                </strong>
                <div>
                  Остаток: {product.totalStock} шт. ({product.stockLabel})
                </div>
                <div>Цена: {product.discountedPrice} ₽</div>
              </div>
            ))}

            {filteredProducts.length === 0 && <div>Товары не найдены.</div>}
          </div>

          {selectedProduct && (
            <div style={{ marginTop: 16 }}>
              <h3>Выбор варианта: {selectedProduct.name}</h3>

              <div className="size-buttons">
                {selectedProduct.variants.map((variant) => {
                  const available = getAvailable(variant);

                  return (
                    <button
                      key={variant.id}
                      type="button"
                      className={
                        "size-btn" +
                        (selectedVariantId === variant.id ? " active" : "")
                      }
                      disabled={available <= 0}
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setQuantity("1");
                        setFormError("");
                      }}
                    >
                      {variant.size} (доступно {available})
                    </button>
                  );
                })}
              </div>

              <label>
                <strong>Количество:</strong>
                <input
                  className="input"
                  value={quantity}
                  onChange={handleQuantityChange}
                  disabled={!selectedVariant}
                />
              </label>

              <div style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleAddItem}
                  disabled={!selectedVariant}
                >
                  Добавить позицию
                </button>
              </div>
            </div>
          )}

          {newItems.length > 0 && (
            <div style={{ marginTop: 18 }}>
              <h3>Состав нового заказа</h3>

              <table className="table">
                <thead>
                  <tr>
                    <th>Модель</th>
                    <th>Параметр</th>
                    <th>Кол-во</th>
                    <th>Цена</th>
                    <th>Сумма</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {newItems.map((item, index) => (
                    <tr key={item.variant_id}>
                      <td>
                        {item.manufacturer_name} | {item.product_name}
                      </td>
                      <td>{item.size}</td>
                      <td>{item.quantity}</td>
                      <td>{item.unit_price} ₽</td>
                      <td>{item.unit_price * item.quantity} ₽</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => handleRemoveNewItem(index)}
                        >
                          Удалить
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <p>
                <strong>Итого: {newTotal} ₽</strong>
              </p>
            </div>
          )}

          {formError && (
            <div style={{ color: "#b91c1c", marginTop: 12 }}>{formError}</div>
          )}

          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSaveOrder}
            >
              Сохранить заказ
            </button>
            <button type="button" className="btn" onClick={handleCancelAdd}>
              Отмена
            </button>
          </div>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="panel">Заказы отсутствуют.</div>
      ) : (
        orders.map((order) => {
          const total = order.items.reduce(
            (sum, item) => sum + item.quantity * item.unit_price,
            0
          );

          return (
            <div className="panel" key={order.id}>
              <div className="page-bar" style={{ marginBottom: 8 }}>
                <h2>Заказ №{order.id}</h2>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Удалить заказ №${order.id}? Остатки будут возвращены.`
                      )
                    ) {
                      onDeleteOrder(order.id);
                    }
                  }}
                >
                  Удалить заказ
                </button>
              </div>

              <p>
                <strong>Клиент:</strong> {order.client_full_name}
              </p>

              <p>
                <strong>Дата:</strong>{" "}
                {isAdmin ? (
                  <input
                    type="date"
                    className="input"
                    style={{ maxWidth: 180, display: "inline-block" }}
                    value={order.order_date}
                    onChange={(e) =>
                      onChangeOrderDate(order.id, e.target.value)
                    }
                  />
                ) : (
                  order.order_date
                )}
              </p>

              <table className="table">
                <thead>
                  <tr>
                    <th>Модель</th>
                    <th>Параметр</th>
                    <th>Кол-во</th>
                    <th>Цена за ед.</th>
                    <th>Сумма</th>
                    {isAdmin && <th>Действие</th>}
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        {item.manufacturer_name} | {item.product_name}
                      </td>
                      <td>{item.size}</td>
                      <td>{item.quantity}</td>
                      <td>{item.unit_price} ₽</td>
                      <td>{item.unit_price * item.quantity} ₽</td>

                      {isAdmin && (
                        <td>
                          <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => {
                              if (
                                window.confirm(
                                  "Удалить позицию из заказа? Операция необратима, количество вернётся в остаток."
                                )
                              ) {
                                onDeleteOrderItem(order.id, item.id);
                              }
                            }}
                          >
                            Удалить позицию
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>

              <p style={{ marginTop: 10 }}>
                <strong>Итого: {total} ₽</strong>
              </p>
            </div>
          );
        })
      )}
    </div>
  );
}